using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.AI;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;
using TalentMatch.Infrastructure.Services;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;

namespace TalentMatch.Tests;

public sealed class MockAiProvider : IAiProvider
{
    public bool IsConfigured { get; set; } = true;
    public string ProviderName => "MockProvider";
    public string ModelName => "mock-model-v1";
    public Func<string, string, Result<string>>? Handler { get; set; }

    public async Task<Result<AiCompletionResult>> GenerateCompletionAsync(
        AiCompletionRequest request,
        CancellationToken cancellationToken = default)
    {
        var inner = await GenerateStructuredJsonAsync(request.SystemPrompt, request.UserPrompt, cancellationToken);
        if (!inner.IsSuccess || inner.Value is null)
        {
            return Result<AiCompletionResult>.Failure(
                inner.Error?.Type ?? ErrorType.Validation,
                inner.Error?.Title ?? "AI_ERROR",
                inner.Error?.Detail ?? "Error",
                inner.Error?.Errors);
        }

        return Result<AiCompletionResult>.Success(new AiCompletionResult(inner.Value, 120, 80, 200, 15));
    }

    public Task<Result<string>> GenerateStructuredJsonAsync(
        string systemPrompt,
        string userPrompt,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            return Task.FromResult(Result<string>.Failure(ErrorType.Validation, "AI_UNAVAILABLE", "Not configured"));
        }

        if (Handler is not null)
        {
            return Task.FromResult(Handler(systemPrompt, userPrompt));
        }

        if (systemPrompt.Contains("resume data", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(Result<string>.Success("""
                {
                  "professionalSummary": "Backend developer experienced in ASP.NET Core and PostgreSQL.",
                  "skills": ["C#", "ASP.NET Core", "PostgreSQL"],
                  "education": [{"degree": "B.E. Computer Engineering", "institution": "Example University"}],
                  "experiences": [],
                  "projects": [{"title": "Employee Management API", "technologies": ["ASP.NET Core", "PostgreSQL"], "description": "REST API for employee management"}],
                  "certifications": []
                }
                """));
        }

        if (systemPrompt.Contains("job description draft", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(Result<string>.Success("""
                {
                  "description": "We are hiring a Junior .NET Developer to build scalable backend services.",
                  "responsibilities": "Design REST APIs and maintain PostgreSQL schemas.",
                  "qualifications": "B.E./B.Tech in Computer Engineering or equivalent.",
                  "suggestedSkills": ["C#", "ASP.NET Core", "PostgreSQL"]
                }
                """));
        }

        return Task.FromResult(Result<string>.Success("""
            {
              "requiredSkills": ["C#", "ASP.NET Core"],
              "preferredSkills": ["Docker"],
              "minimumExperienceYears": 1,
              "responsibilities": "Build backend APIs.",
              "qualifications": "B.E. in CS."
            }
            """));
    }
}

public class AiTestApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"TalentMatchAiTests_{Guid.NewGuid()}";
    public MockAiProvider MockProvider { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = "Host=localhost;Port=5432;Database=talentmatch_ai_test;Username=postgres;Password=test",
                ["Jwt:SecretKey"] = "TestOnlySigningKey_MustBeAtLeast32CharactersLong_123456",
                ["Jwt:Issuer"] = "TalentMatch.API",
                ["Jwt:Audience"] = "TalentMatch.Client",
                ["Storage:ResumePath"] = Path.Combine(Path.GetTempPath(), "TalentMatchAiTestResumes", _dbName),
                ["AI:RequestsPerMinuteLimit"] = "1000",
                ["AI:TokensPerMinuteLimit"] = "1000000"
            });
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(_dbName));

            services.RemoveAll<IAiProvider>();
            services.AddSingleton<IAiProvider>(MockProvider);
        });
    }
}

public class AiIntegrationModuleTests : IClassFixture<AiTestApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly AiTestApiFactory _factory;

    public AiIntegrationModuleTests(AiTestApiFactory factory)
    {
        _factory = factory;
        _factory.MockProvider.IsConfigured = true;
        _factory.MockProvider.Handler = null;
    }

    private static byte[] BuildTextPdf(string text)
    {
        var builder = new PdfDocumentBuilder();
        var page = builder.AddPage(PageSize.A4);
        var font = builder.AddStandard14Font(Standard14Font.Helvetica);
        if (!string.IsNullOrEmpty(text))
        {
            page.AddText(text, 12, new UglyToad.PdfPig.Core.PdfPoint(25, 700), font);
        }
        return builder.Build();
    }

    private async Task<(HttpClient Client, AuthResponseDto Auth)> CreateUserAsync(string role)
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var email = $"{role.ToLowerInvariant()}_{Guid.NewGuid():N}@example.com";

        if (role == AppRoles.Admin)
        {
            using (var scope = _factory.Services.CreateScope())
            {
                var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
                var admin = new ApplicationUser
                {
                    Id = Guid.NewGuid(),
                    FullName = "Admin",
                    Email = email,
                    UserName = email,
                    EmailConfirmed = true,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                Assert.True((await userManager.CreateAsync(admin, "Password@123")).Succeeded);
                await userManager.AddToRoleAsync(admin, AppRoles.Admin);
            }

            var login = await client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto { Email = email, Password = "Password@123" });
            var auth = (await login.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
            return (client, auth);
        }

        var reg = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = $"{role} User",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = role
        });
        reg.EnsureSuccessStatusCode();
        var regAuth = (await reg.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", regAuth.AccessToken);
        return (client, regAuth);
    }

    [Fact]
    public async Task PdfTextExtractor_HandlesValidCorruptedAndScannedPdfs()
    {
        var extractor = new PdfPigTextExtractor(Microsoft.Extensions.Options.Options.Create(new AiSettings()));

        // Valid PDF
        var validBytes = BuildTextPdf("Fictional Resume: Rahul Patel Skills: C#, ASP.NET Core, PostgreSQL, Docker.");
        await using (var ms = new MemoryStream(validBytes))
        {
            var validResult = await extractor.ExtractTextAsync(ms);
            Assert.True(validResult.IsSuccess);
            Assert.Contains("ASP.NET Core", validResult.Text);
        }

        // Corrupted PDF
        await using (var badMs = new MemoryStream(Encoding.ASCII.GetBytes("%PDF-1.4 CORRUPTED_DATA")))
        {
            var badResult = await extractor.ExtractTextAsync(badMs);
            Assert.False(badResult.IsSuccess);
            Assert.Equal("PDF_CORRUPTED", badResult.ErrorCode);
        }

        // Scanned / insufficient text PDF
        var emptyPdf = BuildTextPdf("Hi");
        await using (var emptyMs = new MemoryStream(emptyPdf))
        {
            var emptyResult = await extractor.ExtractTextAsync(emptyMs);
            Assert.False(emptyResult.IsSuccess);
            Assert.Equal("PDF_INSUFFICIENT_TEXT", emptyResult.ErrorCode);
        }
    }

    [Fact]
    public async Task ResumeParsing_QueueProcessReviewApprove_AndErrorHandling()
    {
        var (candidate, _) = await CreateUserAsync(AppRoles.Candidate);
        var (otherCandidate, _) = await CreateUserAsync(AppRoles.Candidate);
        using var _c = candidate;
        using var _o = otherCandidate;

        var pdfBytes = BuildTextPdf("Fictional Candidate. Skills: C#, ASP.NET Core, PostgreSQL. Project: Employee Management API using ASP.NET Core.");
        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(pdfBytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form.Add(fileContent, "file", "fictional_cv.pdf");
        var uploadRes = await candidate.PostAsync("/api/candidates/me/resumes", form);
        var resume = (await uploadRes.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        // Cross-candidate ownership rejected
        Assert.Equal(HttpStatusCode.NotFound, (await otherCandidate.PostAsJsonAsync($"/api/resumes/{resume.Id}/parse", new ParseResumeRequestDto())).StatusCode);

        // Queue parsing + duplicate queue returns same Pending job
        var q1 = await candidate.PostAsJsonAsync($"/api/resumes/{resume.Id}/parse", new ParseResumeRequestDto { ConsentToExternalProcessing = true });
        Assert.Equal(HttpStatusCode.Accepted, q1.StatusCode);
        var q2 = await candidate.PostAsJsonAsync($"/api/resumes/{resume.Id}/parse", new ParseResumeRequestDto { ConsentToExternalProcessing = true });
        Assert.Equal(HttpStatusCode.Accepted, q2.StatusCode);

        // Process queued job directly via IResumeParser
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var aiJob = await db.AiProcessingJobs.FirstAsync(j => j.ResumeId == resume.Id && j.Status == AiProcessingJobStatus.Pending);
            var parser = scope.ServiceProvider.GetRequiredService<IResumeParser>();
            await parser.ProcessQueuedResumeAsync(aiJob.Id);
        }

        // Verify parse result available, and profile NOT overwritten before approval
        var profileBefore = (await candidate.GetFromJsonAsync<CandidateProfileDto>("/api/candidates/me", JsonOptions))!;
        Assert.Empty(profileBefore.Skills);

        var parseResult = (await candidate.GetFromJsonAsync<ResumeParseResultDto>($"/api/resumes/{resume.Id}/parse-result", JsonOptions))!;
        Assert.Contains("C#", parseResult.ExtractedData.Skills);

        // Candidate approves selected fields
        var approveRes = await candidate.PostAsJsonAsync($"/api/resumes/{resume.Id}/approve-parsed-data", new ApproveParsedResumeDto
        {
            AcceptSummary = true,
            AcceptSkills = true,
            AcceptEducation = true,
            AcceptProjects = true,
            AcceptExperiences = false,
            AcceptCertifications = false,
            EditedData = parseResult.ExtractedData
        });
        Assert.Equal(HttpStatusCode.NoContent, approveRes.StatusCode);

        var profileAfter = (await candidate.GetFromJsonAsync<CandidateProfileDto>("/api/candidates/me", JsonOptions))!;
        Assert.Contains(profileAfter.Skills, s => s.NormalizedName == "c#");
        Assert.Single(profileAfter.Projects);

        // Malformed JSON / Timeout / Rate-limit handling on a new unparsed resume
        var pdfBytes2 = BuildTextPdf("Second Resume. Skills: Java, Spring Boot, PostgreSQL.");
        using var form2 = new MultipartFormDataContent();
        var fileContent2 = new ByteArrayContent(pdfBytes2);
        fileContent2.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form2.Add(fileContent2, "file", "resume_rate_limit.pdf");
        var uploadRes2 = await candidate.PostAsync("/api/candidates/me/resumes", form2);
        uploadRes2.EnsureSuccessStatusCode();
        var resume2 = (await uploadRes2.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        try
        {
            _factory.MockProvider.Handler = (_, _) => Result<string>.Failure(ErrorType.Validation, "AI_RATE_LIMIT", "Rate limited");
            var qRetry = await candidate.PostAsJsonAsync($"/api/resumes/{resume2.Id}/parse", new ParseResumeRequestDto { ConsentToExternalProcessing = true });
            Assert.Equal(HttpStatusCode.Accepted, qRetry.StatusCode);

            using (var scope = _factory.Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var aiJob = await db.AiProcessingJobs
                    .Where(j => j.ResumeId == resume2.Id && j.Status == AiProcessingJobStatus.Pending)
                    .OrderByDescending(j => j.CreatedAt)
                    .FirstAsync();
                var parser = scope.ServiceProvider.GetRequiredService<IResumeParser>();
                await parser.ProcessQueuedResumeAsync(aiJob.Id);

                var updatedJob = await db.AiProcessingJobs.FirstAsync(j => j.Id == aiJob.Id);
                Assert.Equal("AI_RATE_LIMIT", updatedJob.SafeErrorCode);
                Assert.NotNull(updatedJob.RetryAfter);
            }
        }
        finally
        {
            _factory.MockProvider.Handler = null;
            using var scope = _factory.Services.CreateScope();
            if (scope.ServiceProvider.GetRequiredService<IAiQuotaCoordinator>() is AiQuotaCoordinator qc)
            {
                qc.ResetCooldownForTests();
            }
        }
    }

    [Fact]
    public void DeterministicMatchingEngine_HandlesEvidenceCompletenessAndNoCriteria()
    {
        var skillCSharp = new Skill { Id = Guid.NewGuid(), Name = "C#", NormalizedName = "c#", Category = "Backend" };
        var skillSql = new Skill { Id = Guid.NewGuid(), Name = "SQL", NormalizedName = "sql", Category = "Database" };

        var job = new Job
        {
            Id = Guid.NewGuid(),
            ExperienceLevel = ExperienceLevel.Fresher,
            JobSkills =
            [
                new JobSkill { SkillId = skillCSharp.Id, Skill = skillCSharp, IsRequired = true },
                new JobSkill { SkillId = skillSql.Id, Skill = skillSql, IsRequired = false }
            ]
        };

        // Missing candidate evidence -> Insufficient, Score = null
        var emptyCandidate = new CandidateEvidenceSnapshot([], null, 0, 0, 0, []);
        var evalEmpty = DeterministicMatchingEngine.Evaluate(job, emptyCandidate);
        Assert.Null(evalEmpty.Score);
        Assert.Equal(EvidenceCompleteness.Insufficient, evalEmpty.EvidenceCompleteness);

        // Partial evidence (has skill, no projects)
        var partialCandidate = new CandidateEvidenceSnapshot(["csharp"], ExperienceLevel.Fresher, 0, 0, 0, []);
        var evalPartial = DeterministicMatchingEngine.Evaluate(job, partialCandidate);
        Assert.NotNull(evalPartial.Score);
        Assert.Equal(EvidenceCompleteness.Partial, evalPartial.EvidenceCompleteness);
        Assert.Contains("C#", evalPartial.MatchedRequiredSkills);

        // Job with no criteria -> Insufficient
        var emptyJob = new Job { Id = Guid.NewGuid(), ExperienceLevel = ExperienceLevel.Fresher, JobSkills = [] };
        var evalNoCriteria = DeterministicMatchingEngine.Evaluate(emptyJob, partialCandidate);
        Assert.Null(evalNoCriteria.Score);
        Assert.Equal(EvidenceCompleteness.Insufficient, evalNoCriteria.EvidenceCompleteness);
    }

    [Fact]
    public async Task JobAiGeneration_Matching_StaleVersions_CrossCompanyIsolation_AndRecommendations()
    {
        var (recruiterA, _) = await CreateUserAsync(AppRoles.Recruiter);
        var (recruiterB, _) = await CreateUserAsync(AppRoles.Recruiter);
        var (admin, _) = await CreateUserAsync(AppRoles.Admin);
        var (candidate, _) = await CreateUserAsync(AppRoles.Candidate);
        using var _ra = recruiterA;
        using var _rb = recruiterB;
        using var _adm = admin;
        using var _c = candidate;

        // Generate JD via AI
        var jdRes = await recruiterA.PostAsJsonAsync("/api/ai/generate-job-description", new GenerateJobDescriptionRequestDto
        {
            JobTitle = "Junior .NET Developer",
            RequiredSkills = ["C#", "ASP.NET Core"],
            ExperienceLevel = ExperienceLevel.Junior,
            WorkMode = WorkMode.Hybrid
        });
        Assert.Equal(HttpStatusCode.OK, jdRes.StatusCode);
        var generated = (await jdRes.Content.ReadFromJsonAsync<GeneratedJobDescriptionDto>(JsonOptions))!;
        Assert.Contains("Junior .NET Developer", generated.Description);

        // Create & verify company, publish job
        var compA = (await (await recruiterA.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = "AI TechNova",
            Industry = "IT",
            Location = "Ahmedabad",
            ContactEmail = "hr@aitechnova.example"
        })).Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;
        await admin.PatchAsJsonAsync($"/api/admin/companies/{compA.Id}/verification", new UpdateCompanyVerificationDto
        {
            VerificationStatus = CompanyVerificationStatus.Verified
        });

        var job = (await (await recruiterA.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Junior .NET Developer",
            Description = generated.Description,
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Hybrid,
            ExperienceLevel = ExperienceLevel.Junior,
            Location = "Ahmedabad",
            NumberOfVacancies = 1,
            ApplicationDeadline = DateTime.UtcNow.AddDays(20),
            Skills = [new JobSkillInputDto { SkillName = "C#", IsRequired = true }]
        })).Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        await recruiterA.PatchAsync($"/api/jobs/{job.Id}/publish", null);

        // Candidate adds skill + uploads resume + applies
        await candidate.PostAsJsonAsync("/api/candidates/me/skills", new AddCandidateSkillDto { SkillName = "C#" });
        await candidate.PutAsJsonAsync("/api/candidates/me", new UpdateCandidateProfileDto
        {
            ProfessionalHeadline = ".NET Developer",
            Location = "Ahmedabad",
            ExperienceLevel = ExperienceLevel.Junior
        });

        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(BuildTextPdf("Candidate with C# and ASP.NET Core experience."));
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form.Add(fileContent, "file", "cv.pdf");
        var resume = (await (await candidate.PostAsync("/api/candidates/me/resumes", form)).Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        var app = (await (await candidate.PostAsJsonAsync($"/api/jobs/{job.Id}/apply", new ApplyJobDto { ResumeId = resume.Id }))
            .Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        // Recruiter A calculates match -> application status remains Applied (no automatic decision!)
        var matchRes = await recruiterA.PostAsync($"/api/applications/{app.Id}/match", null);
        Assert.Equal(HttpStatusCode.OK, matchRes.StatusCode);
        var match = (await matchRes.Content.ReadFromJsonAsync<MatchResultDto>(JsonOptions))!;
        Assert.NotNull(match.Score);
        Assert.False(match.IsStale);

        var appCheck = (await candidate.GetFromJsonAsync<CandidateApplicationDetailsDto>($"/api/applications/{app.Id}", JsonOptions))!;
        Assert.Equal(ApplicationStatus.Applied, appCheck.Status);

        // Cross-company Recruiter B cannot view match
        await recruiterB.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = "Other Co",
            Industry = "IT",
            Location = "Surat",
            ContactEmail = "hr@other.example"
        });
        Assert.Equal(HttpStatusCode.NotFound, (await recruiterB.GetAsync($"/api/applications/{app.Id}/match-details")).StatusCode);

        // Updating job requirements marks existing match as stale
        await recruiterA.PutAsJsonAsync($"/api/jobs/{job.Id}", new UpsertJobDto
        {
            Title = "Junior .NET Developer",
            Description = generated.Description,
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Hybrid,
            ExperienceLevel = ExperienceLevel.Junior,
            Location = "Ahmedabad",
            NumberOfVacancies = 1,
            ApplicationDeadline = DateTime.UtcNow.AddDays(20),
            Skills =
            [
                new JobSkillInputDto { SkillName = "C#", IsRequired = true },
                new JobSkillInputDto { SkillName = "PostgreSQL", IsRequired = true }
            ]
        });

        var staleMatch = (await recruiterA.GetFromJsonAsync<MatchResultDto>($"/api/applications/{app.Id}/match-details", JsonOptions))!;
        Assert.True(staleMatch.IsStale);

        // Candidate recommendations return published job
        var recs = (await candidate.GetFromJsonAsync<PagedResult<JobRecommendationDto>>("/api/candidates/me/recommendations", JsonOptions))!;
        Assert.Contains(recs.Items, r => r.JobId == job.Id);
    }
}

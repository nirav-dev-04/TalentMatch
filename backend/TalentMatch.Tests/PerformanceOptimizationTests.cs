using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Tests;

public class PerformanceOptimizationTests : IClassFixture<TalentMatchApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TalentMatchApiFactory _factory;

    public PerformanceOptimizationTests(TalentMatchApiFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient() =>
        _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

    [Fact]
    public async Task BulkMatching_And_Search_And_Dashboard_Preserve_Exact_Behavior_After_Optimization()
    {
        using var recClient = CreateClient();
        var recEmail = $"perf_rec_{Guid.NewGuid():N}@example.com";
        var recReg = await recClient.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Perf Recruiter",
            Email = recEmail,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Recruiter
        });
        Assert.Equal(HttpStatusCode.Created, recReg.StatusCode);
        var recAuth = await recReg.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(recAuth);
        recClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", recAuth.AccessToken);

        // Create and verify company
        var compResp = await recClient.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = "PerfCorp",
            Industry = "Tech",
            Location = "Ahmedabad",
            ContactEmail = "hr@perfcorp.local",
            Website = "https://perfcorp.local",
            CompanySize = "50-200",
            Description = "Performance test company"
        });
        Assert.Equal(HttpStatusCode.Created, compResp.StatusCode);
        var company = await compResp.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions);
        Assert.NotNull(company);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var compEntity = await db.Companies.FirstAsync(c => c.Id == company.Id);
            compEntity.VerificationStatus = CompanyVerificationStatus.Verified;
            await db.SaveChangesAsync();
        }

        // Create and publish job with batched skills
        var jobResp = await recClient.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Senior Backend Engineer",
            Department = "Engineering",
            Description = "Build scalable ASP.NET Core services with PostgreSQL.",
            Responsibilities = "Design APIs",
            Qualifications = "3+ years C#",
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Remote,
            ExperienceLevel = ExperienceLevel.Senior,
            MinimumExperienceYears = 3,
            MaximumExperienceYears = 8,
            Location = "Ahmedabad, Gujarat",
            MinimumSalary = 120000,
            MaximumSalary = 180000,
            SalaryCurrency = "INR",
            SalaryPeriod = SalaryPeriod.Monthly,
            NumberOfVacancies = 2,
            ApplicationDeadline = DateTime.UtcNow.AddDays(30),
            Skills =
            [
                new JobSkillInputDto { SkillName = "C#", IsRequired = true },
                new JobSkillInputDto { SkillName = "PostgreSQL", IsRequired = true },
                new JobSkillInputDto { SkillName = "Docker", IsRequired = false }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, jobResp.StatusCode);
        var job = await jobResp.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions);
        Assert.NotNull(job);
        var jobId = job.Id;

        var pubResp = await recClient.PatchAsync($"/api/jobs/{jobId}/publish", null);
        Assert.Equal(HttpStatusCode.OK, pubResp.StatusCode);

        // Register candidate, add skill + resume, apply
        using var candClient = CreateClient();
        var candEmail = $"perf_cand_{Guid.NewGuid():N}@example.com";
        var candReg = await candClient.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Kiran Desai",
            Email = candEmail,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        });
        Assert.Equal(HttpStatusCode.Created, candReg.StatusCode);
        var candAuth = await candReg.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(candAuth);
        candClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", candAuth.AccessToken);

        Guid resumeId;
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var candProfile = await db.CandidateProfiles.FirstAsync(c => c.UserId == candAuth.User.Id);
            var skill = await db.Skills.FirstAsync(s => s.NormalizedName == "c#");
            db.CandidateSkills.Add(new CandidateSkill { CandidateProfileId = candProfile.Id, SkillId = skill.Id });
            var resume = new Resume
            {
                Id = Guid.NewGuid(),
                CandidateProfileId = candProfile.Id,
                OriginalFileName = "kiran.pdf",
                StoredFileName = "kiran.pdf",
                StoragePath = "/tmp/kiran.pdf",
                ContentType = "application/pdf",
                FileSize = 1024,
                ContentHash = Guid.NewGuid().ToString("N"),
                IsActive = true,
                ParsingStatus = ResumeParsingStatus.Completed,
                UploadedAt = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow
            };
            db.Resumes.Add(resume);
            await db.SaveChangesAsync();
            resumeId = resume.Id;
        }

        // Public search with split query finds the published job
        var searchResp = await candClient.GetAsync("/api/jobs?q=Backend&workModes=Remote&page=1&pageSize=10");
        Assert.Equal(HttpStatusCode.OK, searchResp.StatusCode);
        var searchData = await searchResp.Content.ReadFromJsonAsync<PagedResult<PublicJobDto>>(JsonOptions);
        Assert.NotNull(searchData);
        Assert.Contains(searchData.Items, j => j.Id == jobId);

        // Apply
        var applyResp = await candClient.PostAsJsonAsync($"/api/jobs/{jobId}/apply", new ApplyJobDto
        {
            ResumeId = resumeId,
            CoverLetter = "Interested"
        });
        Assert.Equal(HttpStatusCode.Created, applyResp.StatusCode);
        var appDto = await applyResp.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions);
        Assert.NotNull(appDto);
        var applicationId = appDto.Id;

        // Recruiter applicant search using single-query SQL user filter
        var recAppsResp = await recClient.GetAsync($"/api/recruiter/applications?jobId={jobId}&search=Kiran");
        Assert.Equal(HttpStatusCode.OK, recAppsResp.StatusCode);
        var recApps = await recAppsResp.Content.ReadFromJsonAsync<PagedResult<RecruiterApplicantSummaryDto>>(JsonOptions);
        Assert.NotNull(recApps);
        Assert.Single(recApps.Items);
        Assert.Equal("Kiran Desai", recApps.Items[0].CandidateName);

        // Recruiter single-application details (7-collection split query)
        var detailsResp = await recClient.GetAsync($"/api/recruiter/applications/{applicationId}");
        Assert.Equal(HttpStatusCode.OK, detailsResp.StatusCode);

        // Bulk matching job (batched parse lookup + single SaveChanges)
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var aiJob = new AiProcessingJob
            {
                Id = Guid.NewGuid(),
                JobId = jobId,
                JobType = AiProcessingJobType.BulkJobMatching,
                Status = AiProcessingJobStatus.Pending,
                CreatedAt = DateTime.UtcNow
            };
            db.AiProcessingJobs.Add(aiJob);
            await db.SaveChangesAsync();

            var matchingService = scope.ServiceProvider.GetRequiredService<IMatchingService>();
            await matchingService.ProcessBulkMatchingJobAsync(aiJob.Id);
        }

        var matchOverviewResp = await recClient.GetAsync($"/api/jobs/{jobId}/matching/results");
        Assert.Equal(HttpStatusCode.OK, matchOverviewResp.StatusCode);
        var overview = await matchOverviewResp.Content.ReadFromJsonAsync<JobMatchingOverviewDto>(JsonOptions);
        Assert.NotNull(overview);
        Assert.Single(overview.Results);
        Assert.Equal("Kiran Desai", overview.Results[0].CandidateName);
        Assert.True(overview.Results[0].Score > 0);
    }
}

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
using Npgsql;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;

namespace TalentMatch.Tests;

public sealed class PostgresConcurrencyFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _dbName = $"talentmatch_conc_{Guid.NewGuid():N}";
    private string ConnectionString =>
        $"Host=localhost;Port=5432;Database={_dbName};Username=postgres;Password=nirav@2005";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = ConnectionString,
                ["Jwt:SecretKey"] = "TestOnlySigningKey_MustBeAtLeast32CharactersLong_123456",
                ["Jwt:Issuer"] = "TalentMatch.API",
                ["Jwt:Audience"] = "TalentMatch.Client",
                ["Jwt:AccessTokenExpirationMinutes"] = "15",
                ["Jwt:RefreshTokenExpirationDays"] = "7",
                ["Storage:ResumePath"] = Path.Combine(Path.GetTempPath(), "TalentMatchConcResumes", _dbName),
                ["Storage:AvatarPath"] = Path.Combine(Path.GetTempPath(), "TalentMatchConcAvatars", _dbName),
                ["Authentication:Google:ClientId"] = "test-google-client-id.apps.googleusercontent.com"
            });
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.AddDbContext<AppDbContext>(options =>
                options.UseNpgsql(ConnectionString));

            services.RemoveAll<IGoogleTokenValidator>();
            services.AddSingleton<IGoogleTokenValidator, FakeGoogleTokenValidator>();
        });
    }

    public async Task InitializeAsync()
    {
        await using var adminConn = new NpgsqlConnection(
            "Host=localhost;Port=5432;Database=postgres;Username=postgres;Password=nirav@2005");
        await adminConn.OpenAsync();
        await using (var cmd = new NpgsqlCommand($"CREATE DATABASE \"{_dbName}\";", adminConn))
        {
            await cmd.ExecuteNonQueryAsync();
        }

        using (var migrateDb = new AppDbContext(
            new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(ConnectionString).Options))
        {
            await migrateDb.Database.MigrateAsync();
        }

        // Now start the test server so IdentitySeeder sees all migrated tables
        _ = Services;
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        try
        {
            NpgsqlConnection.ClearAllPools();
            await using var adminConn = new NpgsqlConnection(
                "Host=localhost;Port=5432;Database=postgres;Username=postgres;Password=nirav@2005");
            await adminConn.OpenAsync();
            await using var killCmd = new NpgsqlCommand(
                $"SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '{_dbName}' AND pid <> pg_backend_pid();",
                adminConn);
            await killCmd.ExecuteNonQueryAsync();
            await using var dropCmd = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{_dbName}\";", adminConn);
            await dropCmd.ExecuteNonQueryAsync();
        }
        catch
        {
            // Best-effort cleanup
        }
    }
}

public class ConcurrencyAndIdempotencyTests : IClassFixture<PostgresConcurrencyFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly PostgresConcurrencyFactory _factory;

    public ConcurrencyAndIdempotencyTests(PostgresConcurrencyFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient() =>
        _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

    private static byte[] CreateValidPdfBytes(string text)
    {
        var builder = new PdfDocumentBuilder();
        var page = builder.AddPage(PageSize.A4);
        var font = builder.AddStandard14Font(Standard14Font.Helvetica);
        page.AddText(text, 12, new UglyToad.PdfPig.Core.PdfPoint(25, 700), font);
        return builder.Build();
    }

    private async Task<(HttpClient Client, AuthResponseDto Auth)> RegisterUserAsync(string role, string fullName)
    {
        var client = CreateClient();
        var email = $"{role.ToLowerInvariant()}_{Guid.NewGuid():N}@example.com";
        var resp = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = fullName,
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = role
        });
        resp.EnsureSuccessStatusCode();
        var auth = await resp.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions);
        Assert.NotNull(auth);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        return (client, auth);
    }

    private async Task<(HttpClient RecClient, Guid JobId)> CreateVerifiedPublishedJobAsync()
    {
        var (recClient, _) = await RegisterUserAsync(AppRoles.Recruiter, "Conc Recruiter");
        var compResp = await recClient.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = $"ConcCorp-{Guid.NewGuid():N}",
            Industry = "Software",
            Location = "Ahmedabad",
            ContactEmail = "hr@conccorp.local",
            Website = "https://conccorp.local"
        });
        compResp.EnsureSuccessStatusCode();
        var company = await compResp.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions);
        Assert.NotNull(company);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var c = await db.Companies.FirstAsync(x => x.Id == company.Id);
            c.VerificationStatus = CompanyVerificationStatus.Verified;
            await db.SaveChangesAsync();
        }

        var jobResp = await recClient.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Concurrency Test Engineer",
            Description = "Testing atomic concurrency on PostgreSQL.",
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Remote,
            ExperienceLevel = ExperienceLevel.MidLevel,
            Location = "Ahmedabad",
            NumberOfVacancies = 1,
            Skills = [new JobSkillInputDto { SkillName = "C#", IsRequired = true }]
        });
        jobResp.EnsureSuccessStatusCode();
        var job = await jobResp.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions);
        Assert.NotNull(job);

        var pubResp = await recClient.PatchAsync($"/api/jobs/{job.Id}/publish", null);
        pubResp.EnsureSuccessStatusCode();

        return (recClient, job.Id);
    }

    private async Task<Guid> CreateResumeForCandidateAsync(Guid userId)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var prof = await db.CandidateProfiles.FirstAsync(c => c.UserId == userId);
        var resume = new Resume
        {
            Id = Guid.NewGuid(),
            CandidateProfileId = prof.Id,
            OriginalFileName = "conc.pdf",
            StoredFileName = $"conc_{Guid.NewGuid():N}.pdf",
            StoragePath = Path.Combine(Path.GetTempPath(), $"conc_{Guid.NewGuid():N}.pdf"),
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
        return resume.Id;
    }

    [Fact]
    public async Task ConcurrentApplyRequests_CreateSingleApplication_And_EnforceIdempotencyKey()
    {
        var (recClient, jobId) = await CreateVerifiedPublishedJobAsync();
        using var _ = recClient;

        var (cand1, auth1) = await RegisterUserAsync(AppRoles.Candidate, "Cand One");
        using var __ = cand1;
        var resume1 = await CreateResumeForCandidateAsync(auth1.User.Id);

        // 1. Five synchronized concurrent Apply requests without Idempotency-Key -> only 1 succeeds
        var startGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var tasks = Enumerable.Range(0, 5).Select(async _ =>
        {
            await startGate.Task;
            using var c = CreateClient();
            c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth1.AccessToken);
            return await c.PostAsJsonAsync($"/api/jobs/{jobId}/apply", new ApplyJobDto
            {
                ResumeId = resume1,
                CoverLetter = "Parallel apply"
            });
        }).ToArray();

        startGate.SetResult();
        var responses = await Task.WhenAll(tasks);

        Assert.Equal(1, responses.Count(r => r.StatusCode == HttpStatusCode.Created));
        Assert.Equal(4, responses.Count(r => r.StatusCode == HttpStatusCode.Conflict));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var prof = await db.CandidateProfiles.FirstAsync(c => c.UserId == auth1.User.Id);
            Assert.Equal(1, await db.Applications.CountAsync(a => a.CandidateProfileId == prof.Id && a.JobId == jobId));
        }

        // 2. Idempotency-Key replay, mismatch, and cross-user isolation
        var (cand2, auth2) = await RegisterUserAsync(AppRoles.Candidate, "Cand Two");
        using var ___ = cand2;
        var resume2 = await CreateResumeForCandidateAsync(auth2.User.Id);

        var sharedKey = $"apply-key-{Guid.NewGuid():N}";
        var req1 = new HttpRequestMessage(HttpMethod.Post, $"/api/jobs/{jobId}/apply")
        {
            Content = JsonContent.Create(new ApplyJobDto { ResumeId = resume2, CoverLetter = "Idempotent" })
        };
        req1.Headers.Add("Idempotency-Key", sharedKey);
        var resp1 = await cand2.SendAsync(req1);
        Assert.Equal(HttpStatusCode.Created, resp1.StatusCode);
        var dto1 = await resp1.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions);

        // Replay with same key & same payload -> returns exact same 201 + application ID
        var reqReplay = new HttpRequestMessage(HttpMethod.Post, $"/api/jobs/{jobId}/apply")
        {
            Content = JsonContent.Create(new ApplyJobDto { ResumeId = resume2, CoverLetter = "Idempotent" })
        };
        reqReplay.Headers.Add("Idempotency-Key", sharedKey);
        var respReplay = await cand2.SendAsync(reqReplay);
        Assert.Equal(HttpStatusCode.Created, respReplay.StatusCode);
        var dtoReplay = await respReplay.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions);
        Assert.Equal(dto1!.Id, dtoReplay!.Id);

        // Same key, different payload -> 409 Conflict
        var reqMismatch = new HttpRequestMessage(HttpMethod.Post, $"/api/jobs/{jobId}/apply")
        {
            Content = JsonContent.Create(new ApplyJobDto { ResumeId = resume2, CoverLetter = "Changed cover letter" })
        };
        reqMismatch.Headers.Add("Idempotency-Key", sharedKey);
        var respMismatch = await cand2.SendAsync(reqMismatch);
        Assert.Equal(HttpStatusCode.Conflict, respMismatch.StatusCode);

        // Different user with the same Idempotency-Key -> isolated, succeeds independently
        var (cand3, auth3) = await RegisterUserAsync(AppRoles.Candidate, "Cand Three");
        using var ____ = cand3;
        var resume3 = await CreateResumeForCandidateAsync(auth3.User.Id);
        var reqUser3 = new HttpRequestMessage(HttpMethod.Post, $"/api/jobs/{jobId}/apply")
        {
            Content = JsonContent.Create(new ApplyJobDto { ResumeId = resume3, CoverLetter = "Idempotent" })
        };
        reqUser3.Headers.Add("Idempotency-Key", sharedKey);
        var respUser3 = await cand3.SendAsync(reqUser3);
        Assert.Equal(HttpStatusCode.Created, respUser3.StatusCode);
    }

    [Fact]
    public async Task ConcurrentOfferIssue_AcceptVsDecline_And_ConfirmHire_AreAtomic()
    {
        var (recClient, jobId) = await CreateVerifiedPublishedJobAsync();
        using var _ = recClient;
        var (candClient, candAuth) = await RegisterUserAsync(AppRoles.Candidate, "Offer Candidate");
        using var __ = candClient;
        var resumeId = await CreateResumeForCandidateAsync(candAuth.User.Id);

        var applyResp = await candClient.PostAsJsonAsync($"/api/jobs/{jobId}/apply", new ApplyJobDto { ResumeId = resumeId });
        applyResp.EnsureSuccessStatusCode();
        var app = await applyResp.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions);
        Assert.NotNull(app);

        // Move application to InterviewCompleted
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var appEntity = await db.Applications.FirstAsync(a => a.Id == app.Id);
            appEntity.Status = ApplicationStatus.InterviewCompleted;
            await db.SaveChangesAsync();
        }

        // Concurrent IssueOffer -> only 1 succeeds
        var offerGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var offerDto = new IssueOfferDto
        {
            PositionTitle = "Concurrency Engineer",
            SalaryAmount = 100000,
            SalaryCurrency = "INR",
            SalaryPeriod = SalaryPeriod.Monthly,
            ResponseDeadline = DateTime.UtcNow.AddDays(7)
        };
        var recToken = recClient.DefaultRequestHeaders.Authorization!.Parameter!;
        var issueTasks = Enumerable.Range(0, 3).Select(async _ =>
        {
            await offerGate.Task;
            using var c = CreateClient();
            c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", recToken);
            return await c.PostAsJsonAsync($"/api/applications/{app.Id}/offers", offerDto);
        }).ToArray();

        offerGate.SetResult();
        var issueResults = await Task.WhenAll(issueTasks);
        Assert.Equal(1, issueResults.Count(r => r.StatusCode == HttpStatusCode.Created));
        var createdOffer = await issueResults.First(r => r.StatusCode == HttpStatusCode.Created)
            .Content.ReadFromJsonAsync<OfferDto>(JsonOptions);
        Assert.NotNull(createdOffer);

        // Concurrent Accept vs Decline -> exactly 1 succeeds
        var respGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var candToken = candClient.DefaultRequestHeaders.Authorization!.Parameter!;
        var acceptTask = Task.Run(async () =>
        {
            await respGate.Task;
            using var c = CreateClient();
            c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", candToken);
            return await c.PatchAsync($"/api/offers/{createdOffer.Id}/accept", null);
        });
        var declineTask = Task.Run(async () =>
        {
            await respGate.Task;
            using var c = CreateClient();
            c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", candToken);
            return await c.PatchAsync($"/api/offers/{createdOffer.Id}/decline", null);
        });
        respGate.SetResult();
        var respBoth = await Task.WhenAll(acceptTask, declineTask);
        Assert.Equal(1, respBoth.Count(r => r.StatusCode == HttpStatusCode.OK));

        // If accepted, test concurrent ConfirmHire -> only 1 succeeds
        if (respBoth[0].StatusCode == HttpStatusCode.OK)
        {
            var hireGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            var hireTasks = Enumerable.Range(0, 3).Select(async _ =>
            {
                await hireGate.Task;
                using var c = CreateClient();
                c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", recToken);
                return await c.PatchAsync($"/api/applications/{app.Id}/confirm-hire", null);
            }).ToArray();
            hireGate.SetResult();
            var hireResults = await Task.WhenAll(hireTasks);
            Assert.Equal(1, hireResults.Count(r => r.StatusCode == HttpStatusCode.OK));

            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Equal(1, await db.ApplicationStatusHistory.CountAsync(
                h => h.ApplicationId == app.Id && h.NewStatus == ApplicationStatus.Hired));
        }
    }

    [Fact]
    public async Task ConcurrentInterviewScheduling_DetectsConflict_And_CreatesSingleInterview()
    {
        var (recClient, jobId) = await CreateVerifiedPublishedJobAsync();
        using var _ = recClient;
        var (candClient, candAuth) = await RegisterUserAsync(AppRoles.Candidate, "Int Candidate");
        using var __ = candClient;
        var resumeId = await CreateResumeForCandidateAsync(candAuth.User.Id);

        var applyResp = await candClient.PostAsJsonAsync($"/api/jobs/{jobId}/apply", new ApplyJobDto { ResumeId = resumeId });
        applyResp.EnsureSuccessStatusCode();
        var app = await applyResp.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions);
        Assert.NotNull(app);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var appEntity = await db.Applications.FirstAsync(a => a.Id == app.Id);
            appEntity.Status = ApplicationStatus.Shortlisted;
            await db.SaveChangesAsync();
        }

        var start = DateTime.UtcNow.AddDays(2);
        var dto = new ScheduleInterviewDto
        {
            InterviewerName = "Lead Architect",
            InterviewerEmail = "lead@conccorp.local",
            RoundName = "Technical Round",
            RoundNumber = 1,
            InterviewType = InterviewType.Online,
            ScheduledStartAt = start,
            ScheduledEndAt = start.AddHours(1),
            MeetingUrl = "https://meet.example.com/room"
        };

        var gate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var recToken = recClient.DefaultRequestHeaders.Authorization!.Parameter!;
        var tasks = Enumerable.Range(0, 3).Select(async _ =>
        {
            await gate.Task;
            using var c = CreateClient();
            c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", recToken);
            return await c.PostAsJsonAsync($"/api/applications/{app.Id}/interviews", dto);
        }).ToArray();

        gate.SetResult();
        var results = await Task.WhenAll(tasks);

        Assert.Equal(1, results.Count(r => r.StatusCode == HttpStatusCode.Created));
        Assert.Equal(2, results.Count(r => r.StatusCode == HttpStatusCode.Conflict));
    }

    [Fact]
    public async Task ConcurrentIdenticalResumeUploads_And_GoogleRegistration_And_RefreshRotation()
    {
        // 1. Concurrent identical resume uploads -> single Resume record
        var (candClient, candAuth) = await RegisterUserAsync(AppRoles.Candidate, "Resume Candidate");
        using var _ = candClient;
        var pdfBytes = CreateValidPdfBytes("Identical concurrent resume content");
        var candToken = candClient.DefaultRequestHeaders.Authorization!.Parameter!;

        var resGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var uploadTasks = Enumerable.Range(0, 3).Select(async _ =>
        {
            await resGate.Task;
            using var c = CreateClient();
            c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", candToken);
            using var content = new MultipartFormDataContent();
            var fileContent = new ByteArrayContent(pdfBytes);
            fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
            content.Add(fileContent, "file", "resume.pdf");
            return await c.PostAsync("/api/candidates/me/resumes", content);
        }).ToArray();

        resGate.SetResult();
        var uploadResults = await Task.WhenAll(uploadTasks);
        Assert.All(uploadResults, r => Assert.True(r.IsSuccessStatusCode));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var prof = await db.CandidateProfiles.FirstAsync(p => p.UserId == candAuth.User.Id);
            Assert.Equal(1, await db.Resumes.CountAsync(r => r.CandidateProfileId == prof.Id));
        }

        // 2. Concurrent Google registration with same sub -> only 1 user created
        var sub = $"conc-gsub-{Guid.NewGuid():N}";
        var email = $"conc_g_{Guid.NewGuid():N}@example.com";
        var c1 = CreateClient();
        var c2 = CreateClient();
        var n1 = (await (await c1.GetAsync("/api/auth/google/nonce")).Content.ReadFromJsonAsync<GoogleNonceResponseDto>(JsonOptions))!.Nonce;
        var n2 = (await (await c2.GetAsync("/api/auth/google/nonce")).Content.ReadFromJsonAsync<GoogleNonceResponseDto>(JsonOptions))!.Nonce;

        var gGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var gTask1 = Task.Run(async () =>
        {
            await gGate.Task;
            return await c1.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
            {
                IdToken = $"valid|{sub}|{email}|Google Conc||{n1}|jti-{Guid.NewGuid():N}",
                Intent = "register",
                Role = AppRoles.Candidate,
                Nonce = n1
            });
        });
        var gTask2 = Task.Run(async () =>
        {
            await gGate.Task;
            return await c2.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
            {
                IdToken = $"valid|{sub}|{email}|Google Conc||{n2}|jti-{Guid.NewGuid():N}",
                Intent = "register",
                Role = AppRoles.Candidate,
                Nonce = n2
            });
        });

        gGate.SetResult();
        var gResults = await Task.WhenAll(gTask1, gTask2);
        Assert.Equal(1, gResults.Count(r => r.StatusCode == HttpStatusCode.OK));
        Assert.Equal(1, gResults.Count(r => r.StatusCode == HttpStatusCode.Conflict));

        // 3. Concurrent refresh token rotation -> at most 1 succeeds
        var winningClient = gResults[0].StatusCode == HttpStatusCode.OK ? c1 : c2;
        var refreshGate = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var r1 = Task.Run(async () => { await refreshGate.Task; return await winningClient.PostAsync("/api/auth/refresh", null); });
        var r2 = Task.Run(async () => { await refreshGate.Task; return await winningClient.PostAsync("/api/auth/refresh", null); });
        refreshGate.SetResult();
        var rResults = await Task.WhenAll(r1, r2);
        Assert.Equal(1, rResults.Count(r => r.StatusCode == HttpStatusCode.OK));
        Assert.Equal(1, rResults.Count(r => r.StatusCode == HttpStatusCode.Unauthorized));
    }
}

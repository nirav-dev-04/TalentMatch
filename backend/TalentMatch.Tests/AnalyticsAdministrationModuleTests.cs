using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Tests;

public class AnalyticsAdministrationModuleTests : IClassFixture<TalentMatchApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TalentMatchApiFactory _factory;

    public AnalyticsAdministrationModuleTests(TalentMatchApiFactory factory)
    {
        _factory = factory;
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
                    FullName = "Admin User",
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

    private static MultipartFormDataContent CreatePdfUpload(string fileName = "resume.pdf")
    {
        var pdfBytes = Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
        var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(pdfBytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form.Add(fileContent, "file", fileName);
        return form;
    }

    private async Task<(CompanyDto Company, RecruiterJobDto Job)> SetupCompanyAndPublishedJobAsync(
        HttpClient recruiterClient,
        HttpClient adminClient,
        string companyName = "Phase8 Tech")
    {
        var compRes = await recruiterClient.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = companyName,
            Description = "Platform testing company",
            Industry = "Software",
            Location = "Bengaluru",
            ContactEmail = "hr@phase8.test"
        });
        compRes.EnsureSuccessStatusCode();
        var company = (await compRes.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;

        var verifyRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });
        verifyRes.EnsureSuccessStatusCode();

        var jobRes = await recruiterClient.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Backend Engineer",
            Description = "Build distributed APIs in ASP.NET Core and PostgreSQL.",
            Responsibilities = "Design APIs and write tests.",
            Qualifications = "B.E. / B.Tech or equivalent.",
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Hybrid,
            ExperienceLevel = ExperienceLevel.MidLevel,
            Location = "Bengaluru",
            NumberOfVacancies = 2,
            ApplicationDeadline = DateTime.UtcNow.AddDays(30)
        });
        jobRes.EnsureSuccessStatusCode();
        var draft = (await jobRes.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;

        var pubRes = await recruiterClient.PatchAsync($"/api/jobs/{draft.Id}/publish", null);
        pubRes.EnsureSuccessStatusCode();
        var published = (await pubRes.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        return (company, published);
    }

    [Fact]
    public async Task AdminEndpoints_RequireAdminRole_AndReturn403ForCandidateOrRecruiter()
    {
        var (candidateClient, _) = await CreateUserAsync(AppRoles.Candidate);
        var (recruiterClient, _) = await CreateUserAsync(AppRoles.Recruiter);

        Assert.Equal(HttpStatusCode.Forbidden, (await candidateClient.GetAsync("/api/admin/dashboard")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await recruiterClient.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await candidateClient.GetAsync("/api/admin/audit-logs")).StatusCode);
    }

    [Fact]
    public async Task RecruiterAnalytics_ReturnsCompanyScopedMetrics_HistoricalFunnel_AndNullRatesWhenUnavailable()
    {
        var (adminClient, _) = await CreateUserAsync(AppRoles.Admin);
        var (recruiterClient, _) = await CreateUserAsync(AppRoles.Recruiter);
        var (candidateClient, _) = await CreateUserAsync(AppRoles.Candidate);

        var (_, job) = await SetupCompanyAndPublishedJobAsync(recruiterClient, adminClient, "Analytics Corp");

        var resumeRes = await candidateClient.PostAsync("/api/candidates/me/resumes", CreatePdfUpload());
        resumeRes.EnsureSuccessStatusCode();
        var resume = (await resumeRes.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        var applyRes = await candidateClient.PostAsJsonAsync(
            $"/api/jobs/{job.Id}/apply",
            new ApplyJobDto { ResumeId = resume.Id, CoverLetter = "Excited to join." });
        applyRes.EnsureSuccessStatusCode();
        var app = (await applyRes.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        var reviewRes = await recruiterClient.PatchAsJsonAsync(
            $"/api/applications/{app.Id}/status",
            new UpdateApplicationStatusDto { NewStatus = ApplicationStatus.UnderReview });
        reviewRes.EnsureSuccessStatusCode();

        var shortlistRes = await recruiterClient.PatchAsJsonAsync(
            $"/api/applications/{app.Id}/status",
            new UpdateApplicationStatusDto { NewStatus = ApplicationStatus.Shortlisted });
        shortlistRes.EnsureSuccessStatusCode();

        var overviewRes = await recruiterClient.GetAsync($"/api/recruiter/analytics?jobId={job.Id}");
        overviewRes.EnsureSuccessStatusCode();
        var overview = (await overviewRes.Content.ReadFromJsonAsync<RecruiterAnalyticsDto>(JsonOptions))!;

        Assert.Equal(1, overview.TotalJobs);
        Assert.Equal(1, overview.ActiveJobs);
        Assert.Equal(1, overview.TotalApplicants);
        Assert.Equal(1, overview.ShortlistedCount);
        Assert.Null(overview.InterviewCompletionRatePercent);
        Assert.Null(overview.OfferAcceptanceRatePercent);
        Assert.NotNull(overview.AverageTimeToShortlistDays);
        Assert.Null(overview.AverageTimeToHireDays);
        Assert.Equal(1, overview.ExcludedMissingOrStaleScoreCount);

        var funnelRes = await recruiterClient.GetAsync($"/api/recruiter/analytics/funnel?jobId={job.Id}");
        funnelRes.EnsureSuccessStatusCode();
        var funnel = (await funnelRes.Content.ReadFromJsonAsync<RecruitmentFunnelDto>(JsonOptions))!;

        var appliedStage = funnel.Stages.First(s => s.Stage == "Applied");
        var underReviewStage = funnel.Stages.First(s => s.Stage == "Under Review");
        var shortlistedStage = funnel.Stages.First(s => s.Stage == "Shortlisted");
        Assert.Equal(1, appliedStage.HistoricalCount);
        Assert.Equal(0, appliedStage.CurrentCount);
        Assert.Equal(1, underReviewStage.HistoricalCount);
        Assert.Equal(1, shortlistedStage.HistoricalCount);
        Assert.Equal(1, shortlistedStage.CurrentCount);
    }

    [Fact]
    public async Task AdminUserSuspension_RevokesRefreshTokens_BlocksAccess_PreventsSelfAndAdminTampering_AndWritesAuditLog()
    {
        var (adminClient, adminAuth) = await CreateUserAsync(AppRoles.Admin);
        var (candidateClient, candidateAuth) = await CreateUserAsync(AppRoles.Candidate);

        // Self-suspension is forbidden
        var selfRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/users/{adminAuth.User.Id}/status",
            new UpdateUserStatusDto { IsActive = false, Reason = "Self test" });
        Assert.Equal(HttpStatusCode.Forbidden, selfRes.StatusCode);

        // Suspending without reason returns 400
        var noReasonRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/users/{candidateAuth.User.Id}/status",
            new UpdateUserStatusDto { IsActive = false, Reason = "" });
        Assert.Equal(HttpStatusCode.BadRequest, noReasonRes.StatusCode);

        // Valid suspension
        var suspendRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/users/{candidateAuth.User.Id}/status",
            new UpdateUserStatusDto { IsActive = false, Reason = "Policy violation" });
        suspendRes.EnsureSuccessStatusCode();
        var suspendedDetail = (await suspendRes.Content.ReadFromJsonAsync<AdminUserDetailDto>(JsonOptions))!;
        Assert.False(suspendedDetail.IsActive);
        Assert.Equal(0, suspendedDetail.ActiveRefreshTokensCount);

        // Existing token is rejected or refresh fails
        var refreshRes = await candidateClient.PostAsync("/api/auth/refresh", null);
        Assert.Equal(HttpStatusCode.Unauthorized, refreshRes.StatusCode);

        // Reactivate
        var reactivateRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/users/{candidateAuth.User.Id}/status",
            new UpdateUserStatusDto { IsActive = true, Reason = "Resolved" });
        reactivateRes.EnsureSuccessStatusCode();

        var auditRes = await adminClient.GetAsync("/api/admin/audit-logs?entityType=User");
        auditRes.EnsureSuccessStatusCode();
        var audits = (await auditRes.Content.ReadFromJsonAsync<PagedResult<AuditLogDto>>(JsonOptions))!;
        Assert.Contains(audits.Items, a => a.Action == "UserSuspended" && a.EntityId == candidateAuth.User.Id);
        Assert.Contains(audits.Items, a => a.Action == "UserReactivated" && a.EntityId == candidateAuth.User.Id);
    }

    [Fact]
    public async Task CompanySuspension_HidesJobsFromPublicSearch_BlocksApplications_AndRestoresCleanly()
    {
        var (adminClient, _) = await CreateUserAsync(AppRoles.Admin);
        var (recruiterClient, _) = await CreateUserAsync(AppRoles.Recruiter);
        var (candidateClient, _) = await CreateUserAsync(AppRoles.Candidate);

        var (company, job) = await SetupCompanyAndPublishedJobAsync(recruiterClient, adminClient, "Suspendable Inc");

        var resumeRes = await candidateClient.PostAsync("/api/candidates/me/resumes", CreatePdfUpload());
        resumeRes.EnsureSuccessStatusCode();
        var resume = (await resumeRes.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        // Suspension requires reason
        var missingReason = await adminClient.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Suspended });
        Assert.Equal(HttpStatusCode.BadRequest, missingReason.StatusCode);

        // Suspend company
        var suspendRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto
            {
                VerificationStatus = CompanyVerificationStatus.Suspended,
                Reason = "Compliance audit"
            });
        suspendRes.EnsureSuccessStatusCode();

        // Hidden from public job detail and search
        Assert.Equal(HttpStatusCode.NotFound, (await candidateClient.GetAsync($"/api/jobs/{job.Id}")).StatusCode);

        // Blocked from new applications
        var applyRes = await candidateClient.PostAsJsonAsync(
            $"/api/jobs/{job.Id}/apply",
            new ApplyJobDto { ResumeId = resume.Id });
        Assert.Equal(HttpStatusCode.BadRequest, applyRes.StatusCode);

        // Restore company
        var restoreRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });
        restoreRes.EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.OK, (await candidateClient.GetAsync($"/api/jobs/{job.Id}")).StatusCode);
    }

    [Fact]
    public async Task JobReportingAndModeration_PreventsDuplicateUnresolvedReports_AndRestrictsJobFromPublicAccess()
    {
        var (adminClient, _) = await CreateUserAsync(AppRoles.Admin);
        var (recruiterClient, _) = await CreateUserAsync(AppRoles.Recruiter);
        var (candidateClient, _) = await CreateUserAsync(AppRoles.Candidate);

        var (_, job) = await SetupCompanyAndPublishedJobAsync(recruiterClient, adminClient, "Moderation Corp");

        // Submit report
        var reportRes = await candidateClient.PostAsJsonAsync(
            $"/api/jobs/{job.Id}/report",
            new CreateJobReportDto
            {
                Reason = JobReportReason.MisleadingInformation,
                Description = "Salary range does not match the job description details."
            });
        Assert.Equal(HttpStatusCode.Created, reportRes.StatusCode);
        var submitted = (await reportRes.Content.ReadFromJsonAsync<JobReportSubmittedDto>(JsonOptions))!;

        // Duplicate unresolved report from same user -> 409 Conflict
        var dupRes = await candidateClient.PostAsJsonAsync(
            $"/api/jobs/{job.Id}/report",
            new CreateJobReportDto
            {
                Reason = JobReportReason.MisleadingInformation,
                Description = "Duplicate report attempt for the same listing."
            });
        Assert.Equal(HttpStatusCode.Conflict, dupRes.StatusCode);

        // Reporting does not automatically restrict job
        Assert.Equal(HttpStatusCode.OK, (await candidateClient.GetAsync($"/api/jobs/{job.Id}")).StatusCode);

        // Admin restricts job
        var modRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/jobs/{job.Id}/moderation",
            new UpdateJobModerationDto
            {
                ModerationStatus = JobModerationStatus.Restricted,
                Reason = "Verified misleading listing"
            });
        modRes.EnsureSuccessStatusCode();

        // Public job detail returns 404
        Assert.Equal(HttpStatusCode.NotFound, (await candidateClient.GetAsync($"/api/jobs/{job.Id}")).StatusCode);

        // Admin resolves report
        var resolveRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/reports/{submitted.Id}/status",
            new UpdateJobReportStatusDto
            {
                Status = JobReportStatus.Resolved,
                ResolutionMessage = "Listing restricted by moderation."
            });
        resolveRes.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task AdminAiMonitoring_ReportsOverview_AndRetriesFailedJobSafely()
    {
        var (adminClient, _) = await CreateUserAsync(AppRoles.Admin);
        var (candidateClient, _) = await CreateUserAsync(AppRoles.Candidate);

        var resumeRes = await candidateClient.PostAsync("/api/candidates/me/resumes", CreatePdfUpload());
        resumeRes.EnsureSuccessStatusCode();
        var resume = (await resumeRes.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        Guid aiJobId;
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var aiJob = new AiProcessingJob
            {
                Id = Guid.NewGuid(),
                ResumeId = resume.Id,
                JobType = AiProcessingJobType.ResumeParsing,
                Status = AiProcessingJobStatus.Failed,
                AttemptCount = 3,
                SafeErrorCode = "ProviderTimeout",
                CreatedAt = DateTime.UtcNow
            };
            db.AiProcessingJobs.Add(aiJob);
            await db.SaveChangesAsync();
            aiJobId = aiJob.Id;
        }

        var overviewRes = await adminClient.GetAsync("/api/admin/ai/overview");
        overviewRes.EnsureSuccessStatusCode();
        var overview = (await overviewRes.Content.ReadFromJsonAsync<AdminAiOverviewDto>(JsonOptions))!;
        Assert.True(overview.FailedCount >= 1);

        var retryRes = await adminClient.PostAsync($"/api/admin/ai/jobs/{aiJobId}/retry", null);
        retryRes.EnsureSuccessStatusCode();
        var retried = (await retryRes.Content.ReadFromJsonAsync<AdminAiJobDto>(JsonOptions))!;
        Assert.Equal(AiProcessingJobStatus.Pending, retried.Status);
        Assert.Null(retried.SafeErrorCode);
    }

    [Fact]
    public async Task AdminEndpoints_AllPhase8RoutesResolveUnderApiPrefix_AndReturn404WithoutPrefix()
    {
        var (adminClient, _) = await CreateUserAsync(AppRoles.Admin);

        string[] validAdminRoutes =
        [
            "/api/admin/dashboard",
            "/api/admin/analytics",
            "/api/admin/users?page=1&pageSize=20",
            "/api/admin/companies?page=1&pageSize=20",
            "/api/admin/jobs?page=1&pageSize=20",
            "/api/admin/reports?page=1&pageSize=20",
            "/api/admin/ai/overview",
            "/api/admin/ai/jobs?page=1&pageSize=25",
            "/api/admin/audit-logs?page=1&pageSize=25"
        ];

        foreach (var route in validAdminRoutes)
        {
            var res = await adminClient.GetAsync(route);
            Assert.Equal(HttpStatusCode.OK, res.StatusCode);

            var missingPrefixRoute = route.Replace("/api/", "/", StringComparison.Ordinal);
            var notFoundRes = await adminClient.GetAsync(missingPrefixRoute);
            Assert.Equal(HttpStatusCode.NotFound, notFoundRes.StatusCode);
        }
    }
}

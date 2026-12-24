using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.Tests;

public class ApplicationTrackingModuleTests : IClassFixture<TalentMatchApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TalentMatchApiFactory _factory;

    public ApplicationTrackingModuleTests(TalentMatchApiFactory factory)
    {
        _factory = factory;
    }

    private async Task<(HttpClient Client, AuthResponseDto Auth)> CreateUserClientAsync(string role)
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

            var loginRes = await client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto
            {
                Email = email,
                Password = "Password@123"
            });
            var auth = (await loginRes.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
            return (client, auth);
        }

        var regRes = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = $"{role} User",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = role
        });
        regRes.EnsureSuccessStatusCode();
        var regAuth = (await regRes.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", regAuth.AccessToken);
        return (client, regAuth);
    }

    private static async Task<ResumeDto> UploadPdfResumeAsync(HttpClient candidateClient, string name = "cv.pdf")
    {
        using var form = new MultipartFormDataContent();
        var bytes = Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
        var fileContent = new ByteArrayContent(bytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form.Add(fileContent, "file", name);

        var res = await candidateClient.PostAsync("/api/candidates/me/resumes", form);
        res.EnsureSuccessStatusCode();
        return (await res.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;
    }

    private async Task<(HttpClient Recruiter, CompanyDto Company, RecruiterJobDto PublishedJob)> SetupVerifiedJobAsync()
    {
        var (recruiter, _) = await CreateUserClientAsync(AppRoles.Recruiter);
        var (admin, _) = await CreateUserClientAsync(AppRoles.Admin);

        var companyRes = await recruiter.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = $"ATS Corp {Guid.NewGuid():N}",
            Industry = "Software",
            Location = "Ahmedabad",
            ContactEmail = "hr@atscorp.example"
        });
        var company = (await companyRes.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;

        await admin.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });

        var draftRes = await recruiter.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Backend .NET Engineer",
            Description = "Build REST APIs with ASP.NET Core and PostgreSQL.",
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Hybrid,
            ExperienceLevel = ExperienceLevel.Junior,
            Location = "Ahmedabad",
            NumberOfVacancies = 2,
            ApplicationDeadline = DateTime.UtcNow.AddDays(15)
        });
        var draft = (await draftRes.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;

        var pubRes = await recruiter.PatchAsync($"/api/jobs/{draft.Id}/publish", null);
        var published = (await pubRes.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        admin.Dispose();

        return (recruiter, company, published);
    }

    [Fact]
    public async Task Apply_ValidatesJobState_ResumeOwnership_PreventsDuplicatesAndReferencedResumeDeletion()
    {
        var (recruiter, _, publishedJob) = await SetupVerifiedJobAsync();
        var (candidateA, _) = await CreateUserClientAsync(AppRoles.Candidate);
        var (candidateB, _) = await CreateUserClientAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _a = candidateA;
        using var _b = candidateB;

        var resumeA = await UploadPdfResumeAsync(candidateA, "a.pdf");
        var resumeB = await UploadPdfResumeAsync(candidateB, "b.pdf");

        // Cannot apply using another candidate's resume
        var stolenResumeRes = await candidateA.PostAsJsonAsync($"/api/jobs/{publishedJob.Id}/apply", new ApplyJobDto
        {
            ResumeId = resumeB.Id
        });
        Assert.Equal(HttpStatusCode.NotFound, stolenResumeRes.StatusCode);

        // Cannot apply to Draft job
        var draftRes = await recruiter.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Draft Only",
            Description = "Draft job description text.",
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Remote,
            ExperienceLevel = ExperienceLevel.Fresher,
            Location = "Remote",
            NumberOfVacancies = 1
        });
        var draft = (await draftRes.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        var applyDraft = await candidateA.PostAsJsonAsync($"/api/jobs/{draft.Id}/apply", new ApplyJobDto { ResumeId = resumeA.Id });
        Assert.Equal(HttpStatusCode.BadRequest, applyDraft.StatusCode);

        // Successful application
        var applyOk = await candidateA.PostAsJsonAsync($"/api/jobs/{publishedJob.Id}/apply", new ApplyJobDto
        {
            ResumeId = resumeA.Id,
            CoverLetter = "Excited to contribute."
        });
        Assert.Equal(HttpStatusCode.Created, applyOk.StatusCode);
        var created = (await applyOk.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;
        Assert.Equal(ApplicationStatus.Applied, created.Status);
        Assert.Single(created.History);

        // Duplicate application prevented
        var duplicate = await candidateA.PostAsJsonAsync($"/api/jobs/{publishedJob.Id}/apply", new ApplyJobDto { ResumeId = resumeA.Id });
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);

        // Concurrent duplicate applications -> at least one Conflict, only one Created
        var concurrentTasks = Enumerable.Range(0, 3).Select(_ =>
            candidateB.PostAsJsonAsync($"/api/jobs/{publishedJob.Id}/apply", new ApplyJobDto { ResumeId = resumeB.Id }));
        var concurrentResults = await Task.WhenAll(concurrentTasks);
        Assert.Equal(1, concurrentResults.Count(r => r.StatusCode == HttpStatusCode.Created));
        Assert.Equal(2, concurrentResults.Count(r => r.StatusCode == HttpStatusCode.Conflict));

        // Referenced resume cannot be deleted
        var deleteReferencedResume = await candidateA.DeleteAsync($"/api/resumes/{resumeA.Id}");
        Assert.Equal(HttpStatusCode.Conflict, deleteReferencedResume.StatusCode);

        // Cross-candidate application access rejected
        var crossGet = await candidateB.GetAsync($"/api/applications/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, crossGet.StatusCode);
    }

    [Fact]
    public async Task ClosedJob_CannotAcceptApplications()
    {
        var (recruiter, _, job) = await SetupVerifiedJobAsync();
        var (candidate, _) = await CreateUserClientAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _c = candidate;

        var resume = await UploadPdfResumeAsync(candidate);
        await recruiter.PatchAsync($"/api/jobs/{job.Id}/close", null);

        var applyClosed = await candidate.PostAsJsonAsync($"/api/jobs/{job.Id}/apply", new ApplyJobDto { ResumeId = resume.Id });
        Assert.Equal(HttpStatusCode.BadRequest, applyClosed.StatusCode);
    }

    [Fact]
    public async Task RecruiterStatusTransitions_NotesPrivacy_CrossCompanyIsolation_AndDashboards()
    {
        var (recruiterA, _, jobA) = await SetupVerifiedJobAsync();
        var (recruiterB, _, _) = await SetupVerifiedJobAsync();
        var (candidate, _) = await CreateUserClientAsync(AppRoles.Candidate);
        using var _ra = recruiterA;
        using var _rb = recruiterB;
        using var _c = candidate;

        var resume = await UploadPdfResumeAsync(candidate);
        var applyRes = await candidate.PostAsJsonAsync($"/api/jobs/{jobA.Id}/apply", new ApplyJobDto { ResumeId = resume.Id });
        var app = (await applyRes.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        // Cross-company recruiter cannot access
        Assert.Equal(HttpStatusCode.NotFound, (await recruiterB.GetAsync($"/api/recruiter/applications/{app.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await recruiterB.GetAsync($"/api/applications/{app.Id}/resume/download")).StatusCode);

        // Authorized recruiter can download submitted resume
        Assert.Equal(HttpStatusCode.OK, (await recruiterA.GetAsync($"/api/applications/{app.Id}/resume/download")).StatusCode);

        // Invalid transition: Applied -> Hired is rejected
        var invalidTransition = await recruiterA.PatchAsJsonAsync($"/api/applications/{app.Id}/status", new UpdateApplicationStatusDto
        {
            NewStatus = ApplicationStatus.Hired
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalidTransition.StatusCode);

        // Valid transition: Applied -> UnderReview with concurrency stamp
        var detailsBefore = (await (await recruiterA.GetAsync($"/api/recruiter/applications/{app.Id}"))
            .Content.ReadFromJsonAsync<RecruiterApplicationDetailsDto>(JsonOptions))!;

        var underReviewRes = await recruiterA.PatchAsJsonAsync($"/api/applications/{app.Id}/status", new UpdateApplicationStatusDto
        {
            NewStatus = ApplicationStatus.UnderReview,
            PublicMessage = "Reviewing your profile.",
            PrivateReason = "Strong .NET skills",
            ExpectedConcurrencyStamp = detailsBefore.ConcurrencyStamp
        });
        Assert.Equal(HttpStatusCode.OK, underReviewRes.StatusCode);

        // Stale concurrency stamp -> 409 Conflict
        var staleRes = await recruiterA.PatchAsJsonAsync($"/api/applications/{app.Id}/status", new UpdateApplicationStatusDto
        {
            NewStatus = ApplicationStatus.Shortlisted,
            ExpectedConcurrencyStamp = detailsBefore.ConcurrencyStamp
        });
        Assert.Equal(HttpStatusCode.Conflict, staleRes.StatusCode);

        // Shortlist using current stamp
        var detailsAfter = (await underReviewRes.Content.ReadFromJsonAsync<RecruiterApplicationDetailsDto>(JsonOptions))!;
        var shortlistRes = await recruiterA.PatchAsJsonAsync($"/api/applications/{app.Id}/status", new UpdateApplicationStatusDto
        {
            NewStatus = ApplicationStatus.Shortlisted,
            ExpectedConcurrencyStamp = detailsAfter.ConcurrencyStamp
        });
        Assert.Equal(HttpStatusCode.OK, shortlistRes.StatusCode);

        // Recruiter adds private note
        var noteRes = await recruiterA.PostAsJsonAsync($"/api/applications/{app.Id}/notes", new UpsertRecruiterNoteDto
        {
            Content = "Internal salary expectation note."
        });
        Assert.Equal(HttpStatusCode.Created, noteRes.StatusCode);

        // Candidate details never expose PrivateReason or RecruiterNotes
        var candidateRawJson = await (await candidate.GetAsync($"/api/applications/{app.Id}")).Content.ReadAsStringAsync();
        Assert.DoesNotContain("Strong .NET skills", candidateRawJson);
        Assert.DoesNotContain("Internal salary expectation note.", candidateRawJson);

        // Dashboards reflect real counts
        var candDash = (await candidate.GetFromJsonAsync<CandidateDashboardSummaryDto>("/api/candidates/me/dashboard", JsonOptions))!;
        Assert.Equal(1, candDash.TotalApplications);
        Assert.Equal(1, candDash.ShortlistedApplications);

        var recDash = (await recruiterA.GetFromJsonAsync<RecruiterDashboardDto>("/api/recruiter/dashboard", JsonOptions))!;
        Assert.Equal(1, recDash.TotalApplicants);
        Assert.Equal(1, recDash.ShortlistedApplications);
    }

    [Fact]
    public async Task CandidateWithdrawal_UpdatesStatusAndHistory_AndPreventsRewithdrawal()
    {
        var (recruiter, _, job) = await SetupVerifiedJobAsync();
        var (candidate, _) = await CreateUserClientAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _c = candidate;

        var resume = await UploadPdfResumeAsync(candidate);
        var app = (await (await candidate.PostAsJsonAsync($"/api/jobs/{job.Id}/apply", new ApplyJobDto { ResumeId = resume.Id }))
            .Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        var withdrawRes = await candidate.PatchAsync($"/api/applications/{app.Id}/withdraw", null);
        Assert.Equal(HttpStatusCode.OK, withdrawRes.StatusCode);
        var withdrawn = (await withdrawRes.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;
        Assert.Equal(ApplicationStatus.Withdrawn, withdrawn.Status);
        Assert.NotNull(withdrawn.WithdrawnAt);
        Assert.False(withdrawn.CanWithdraw);
        Assert.Equal(2, withdrawn.History.Count);

        var secondWithdraw = await candidate.PatchAsync($"/api/applications/{app.Id}/withdraw", null);
        Assert.Equal(HttpStatusCode.BadRequest, secondWithdraw.StatusCode);
    }

    [Fact]
    public async Task CandidateReapply_PreservesPreviousHistory_AndAppendsWithdrawnToApplied()
    {
        var (recruiter, _, job) = await SetupVerifiedJobAsync();
        var (candidate, _) = await CreateUserClientAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _c = candidate;

        var resume = await UploadPdfResumeAsync(candidate);
        var app = (await (await candidate.PostAsJsonAsync($"/api/jobs/{job.Id}/apply", new ApplyJobDto { ResumeId = resume.Id }))
            .Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        var withdrawRes = await candidate.PatchAsync($"/api/applications/{app.Id}/withdraw", null);
        Assert.Equal(HttpStatusCode.OK, withdrawRes.StatusCode);
        var withdrawn = (await withdrawRes.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;
        Assert.True(withdrawn.CanReapply);

        // Public job detail reflects Withdrawn status so JobDetailsPage can show Reapply
        var publicJob = await candidate.GetFromJsonAsync<PublicJobDto>($"/api/jobs/{job.Id}", JsonOptions);
        Assert.NotNull(publicJob);
        Assert.False(publicJob.HasApplied);
        Assert.Equal(ApplicationStatus.Withdrawn, publicJob.ExistingApplicationStatus);

        // Reapply via /api/applications/{id}/reapply
        var reapplyRes = await candidate.PostAsJsonAsync($"/api/applications/{app.Id}/reapply", new ReapplyDto());
        Assert.Equal(HttpStatusCode.OK, reapplyRes.StatusCode);
        var reapplied = (await reapplyRes.Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        Assert.Equal(ApplicationStatus.Applied, reapplied.Status);
        Assert.Null(reapplied.WithdrawnAt);
        Assert.True(reapplied.CanWithdraw);
        Assert.False(reapplied.CanReapply);

        // Previous timeline preserved + new Withdrawn -> Applied entry appended
        Assert.Equal(3, reapplied.History.Count);
        Assert.Null(reapplied.History[0].PreviousStatus);
        Assert.Equal(ApplicationStatus.Applied, reapplied.History[0].NewStatus);
        Assert.Equal(ApplicationStatus.Applied, reapplied.History[1].PreviousStatus);
        Assert.Equal(ApplicationStatus.Withdrawn, reapplied.History[1].NewStatus);
        Assert.Equal(ApplicationStatus.Withdrawn, reapplied.History[2].PreviousStatus);
        Assert.Equal(ApplicationStatus.Applied, reapplied.History[2].NewStatus);
    }
}

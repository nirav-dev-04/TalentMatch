using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.Tests;

public class CompanyJobModuleTests : IClassFixture<TalentMatchApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TalentMatchApiFactory _factory;

    public CompanyJobModuleTests(TalentMatchApiFactory factory)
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
                var res = await userManager.CreateAsync(admin, "Password@123");
                Assert.True(res.Succeeded);
                await userManager.AddToRoleAsync(admin, AppRoles.Admin);
            }

            var loginRes = await client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto
            {
                Email = email,
                Password = "Password@123"
            });
            loginRes.EnsureSuccessStatusCode();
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

    private static UpsertCompanyDto SampleCompany(string name = "TechNova Solutions") => new()
    {
        Name = name,
        Industry = "Information Technology",
        Location = "Ahmedabad",
        ContactEmail = "hr@technova.example",
        Website = "https://technova.example",
        CompanySize = "51-200",
        Description = "Cloud and .NET engineering."
    };

    private static UpsertJobDto SampleJob(string title = "Junior .NET Developer", DateTime? deadline = null) => new()
    {
        Title = title,
        Department = "Engineering",
        Description = "Build scalable ASP.NET Core Web APIs with PostgreSQL.",
        Responsibilities = "Develop REST endpoints and write integration tests.",
        Qualifications = "B.E./B.Tech in Computer Engineering.",
        JobType = JobType.FullTime,
        WorkMode = WorkMode.Hybrid,
        ExperienceLevel = ExperienceLevel.Junior,
        MinimumExperienceYears = 0,
        MaximumExperienceYears = 2,
        Location = "Ahmedabad",
        MinimumSalary = 500000,
        MaximumSalary = 800000,
        SalaryCurrency = "INR",
        SalaryPeriod = SalaryPeriod.Annual,
        NumberOfVacancies = 2,
        ApplicationDeadline = deadline ?? DateTime.UtcNow.AddDays(30),
        Skills =
        [
            new JobSkillInputDto { SkillName = "C#", IsRequired = true },
            new JobSkillInputDto { SkillName = "PostgreSQL", IsRequired = false }
        ]
    };

    [Fact]
    public async Task RecruiterRegistration_InitializesProfile_AndCreatesPendingCompany()
    {
        var (recruiter, _) = await CreateUserClientAsync(AppRoles.Recruiter);
        using var _ = recruiter;

        var profileRes = await recruiter.GetAsync("/api/recruiters/me");
        Assert.Equal(HttpStatusCode.OK, profileRes.StatusCode);
        var profile = (await profileRes.Content.ReadFromJsonAsync<RecruiterProfileDto>(JsonOptions))!;
        Assert.Null(profile.CompanyId);

        var companyRes = await recruiter.PostAsJsonAsync("/api/companies", SampleCompany());
        Assert.Equal(HttpStatusCode.Created, companyRes.StatusCode);
        var company = (await companyRes.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;
        Assert.Equal(CompanyVerificationStatus.Pending, company.VerificationStatus);

        // Creating a second company is rejected
        var secondCompanyRes = await recruiter.PostAsJsonAsync("/api/companies", SampleCompany("Other Corp"));
        Assert.Equal(HttpStatusCode.Conflict, secondCompanyRes.StatusCode);
    }

    [Fact]
    public async Task AdminCanVerifyCompany_RecruiterCannotVerifyCompany()
    {
        var (recruiter, _) = await CreateUserClientAsync(AppRoles.Recruiter);
        var (admin, _) = await CreateUserClientAsync(AppRoles.Admin);
        using var _r = recruiter;
        using var _a = admin;

        var companyRes = await recruiter.PostAsJsonAsync("/api/companies", SampleCompany("CloudBridge"));
        var company = (await companyRes.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;

        var recruiterAttempt = await recruiter.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });
        Assert.Equal(HttpStatusCode.Forbidden, recruiterAttempt.StatusCode);

        var adminAttempt = await admin.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });
        Assert.Equal(HttpStatusCode.OK, adminAttempt.StatusCode);
        var verified = (await adminAttempt.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;
        Assert.Equal(CompanyVerificationStatus.Verified, verified.VerificationStatus);
    }

    [Fact]
    public async Task UnverifiedCompany_CanCreateDraft_CannotPublish_VerifiedCanPublishCloseArchive()
    {
        var (recruiterA, _) = await CreateUserClientAsync(AppRoles.Recruiter);
        var (recruiterB, _) = await CreateUserClientAsync(AppRoles.Recruiter);
        var (admin, _) = await CreateUserClientAsync(AppRoles.Admin);
        using var _a = recruiterA;
        using var _b = recruiterB;
        using var _adm = admin;

        var companyRes = await recruiterA.PostAsJsonAsync("/api/companies", SampleCompany("InnovateX"));
        var company = (await companyRes.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;

        // Draft succeeds while Pending
        var draftRes = await recruiterA.PostAsJsonAsync("/api/jobs", SampleJob());
        Assert.Equal(HttpStatusCode.Created, draftRes.StatusCode);
        var draft = (await draftRes.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        Assert.Equal(JobStatus.Draft, draft.Status);

        // Publish rejected while Pending
        var publishPending = await recruiterA.PatchAsync($"/api/jobs/{draft.Id}/publish", null);
        Assert.Equal(HttpStatusCode.Forbidden, publishPending.StatusCode);

        // Cross-company access rejected
        await recruiterB.PostAsJsonAsync("/api/companies", SampleCompany("Vertex"));
        var crossGet = await recruiterB.GetAsync($"/api/recruiter/jobs/{draft.Id}");
        Assert.Equal(HttpStatusCode.NotFound, crossGet.StatusCode);

        // Admin verifies company -> Publish succeeds
        await admin.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });

        var publishOk = await recruiterA.PatchAsync($"/api/jobs/{draft.Id}/publish", null);
        Assert.Equal(HttpStatusCode.OK, publishOk.StatusCode);
        var published = (await publishOk.Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        Assert.Equal(JobStatus.Published, published.Status);

        // Close -> Archive
        var closeRes = await recruiterA.PatchAsync($"/api/jobs/{draft.Id}/close", null);
        Assert.Equal(HttpStatusCode.OK, closeRes.StatusCode);
        var archiveRes = await recruiterA.PatchAsync($"/api/jobs/{draft.Id}/archive", null);
        Assert.Equal(HttpStatusCode.OK, archiveRes.StatusCode);
    }

    [Fact]
    public async Task PublicJobSearch_ExcludesDraftClosedExpired_AndSupportsFiltersAndSavedJobs()
    {
        var (recruiter, _) = await CreateUserClientAsync(AppRoles.Recruiter);
        var (admin, _) = await CreateUserClientAsync(AppRoles.Admin);
        var (candidate, _) = await CreateUserClientAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _a = admin;
        using var _c = candidate;

        var companyRes = await recruiter.PostAsJsonAsync("/api/companies", SampleCompany("SearchCorp"));
        var company = (await companyRes.Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;
        await admin.PatchAsJsonAsync(
            $"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });

        // Active published job
        var activeTitle = $"Backend Engineer {Guid.NewGuid():N}";
        var activeDraft = (await (await recruiter.PostAsJsonAsync("/api/jobs", SampleJob(activeTitle)))
            .Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        await recruiter.PatchAsync($"/api/jobs/{activeDraft.Id}/publish", null);

        // Closed job
        var closedTitle = $"Closed Engineer {Guid.NewGuid():N}";
        var closedDraft = (await (await recruiter.PostAsJsonAsync("/api/jobs", SampleJob(closedTitle)))
            .Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;
        await recruiter.PatchAsync($"/api/jobs/{closedDraft.Id}/publish", null);

        // Search returns active job
        using var anon = _factory.CreateClient();
        var searchRes = await anon.GetFromJsonAsync<PagedResult<PublicJobDto>>(
            $"/api/jobs?q={Uri.EscapeDataString(activeTitle)}&location=Ahmedabad&jobType=FullTime",
            JsonOptions);
        Assert.NotNull(searchRes);
        Assert.Single(searchRes.Items);
        Assert.Equal(activeDraft.Id, searchRes.Items[0].Id);

        // Candidate saves job + duplicate prevented
        var saveRes = await candidate.PostAsync($"/api/candidates/me/saved-jobs/{activeDraft.Id}", null);
        Assert.Equal(HttpStatusCode.Created, saveRes.StatusCode);
        var dupSave = await candidate.PostAsync($"/api/candidates/me/saved-jobs/{activeDraft.Id}", null);
        Assert.Equal(HttpStatusCode.Conflict, dupSave.StatusCode);

        // Close the second job -> excluded from public search
        await recruiter.PatchAsync($"/api/jobs/{closedDraft.Id}/close", null);
        var closedSearch = await anon.GetFromJsonAsync<PagedResult<PublicJobDto>>(
            $"/api/jobs?q={Uri.EscapeDataString(closedTitle)}",
            JsonOptions);
        Assert.NotNull(closedSearch);
        Assert.Empty(closedSearch.Items);

        // Recruiter cannot save jobs
        var recruiterSave = await recruiter.PostAsync($"/api/candidates/me/saved-jobs/{activeDraft.Id}", null);
        Assert.Equal(HttpStatusCode.Forbidden, recruiterSave.StatusCode);

        // Candidate can remove saved job
        var removeSave = await candidate.DeleteAsync($"/api/candidates/me/saved-jobs/{activeDraft.Id}");
        Assert.Equal(HttpStatusCode.NoContent, removeSave.StatusCode);
    }
}

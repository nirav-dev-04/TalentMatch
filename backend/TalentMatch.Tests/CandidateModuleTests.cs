using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.Testing;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Tests;

public class CandidateModuleTests : IClassFixture<TalentMatchApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TalentMatchApiFactory _factory;

    public CandidateModuleTests(TalentMatchApiFactory factory)
    {
        _factory = factory;
    }

    private async Task<(HttpClient Client, AuthResponseDto Auth)> CreateAuthenticatedClientAsync(string role)
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var email = $"{role.ToLowerInvariant()}_{Guid.NewGuid():N}@example.com";

        var regResponse = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = $"{role} User",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = role
        });

        regResponse.EnsureSuccessStatusCode();
        var auth = (await regResponse.Content.ReadFromJsonAsync<AuthResponseDto>())!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        return (client, auth);
    }

    private static ByteArrayContent CreatePdfFileContent(string fileName, string contentType = "application/pdf", byte[]? customBytes = null)
    {
        var bytes = customBytes ?? Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
        var fileContent = new ByteArrayContent(bytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        return fileContent;
    }

    [Fact]
    public async Task CandidateRegistration_InitializesProfile_AndAllowsUpdate()
    {
        var (client, auth) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _ = client;

        var getResponse = await client.GetAsync("/api/candidates/me");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var initial = await getResponse.Content.ReadFromJsonAsync<CandidateProfileDto>(JsonOptions);
        Assert.NotNull(initial);
        Assert.Equal(auth.User.Email, initial.Email);
        Assert.Equal(0, initial.Completion.Percentage);

        var updateResponse = await client.PutAsJsonAsync("/api/candidates/me", new UpdateCandidateProfileDto
        {
            ProfessionalHeadline = "Junior .NET Developer",
            ProfessionalSummary = "Passionate backend engineer.",
            Location = "Ahmedabad",
            ExperienceLevel = ExperienceLevel.Fresher,
            PreferredJobType = JobType.FullTime,
            PreferredWorkMode = WorkMode.Hybrid,
            GitHubUrl = "https://github.com/example"
        });

        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        var updated = await updateResponse.Content.ReadFromJsonAsync<CandidateProfileDto>(JsonOptions);
        Assert.NotNull(updated);
        Assert.Equal("Junior .NET Developer", updated.ProfessionalHeadline);
        Assert.Equal(30, updated.Completion.Percentage); // 20% basic + 10% summary
    }

    [Fact]
    public async Task Recruiter_CannotAccessCandidateEndpoints_ReturnsForbidden()
    {
        var (recruiterClient, _) = await CreateAuthenticatedClientAsync(AppRoles.Recruiter);
        using var _ = recruiterClient;

        var response = await recruiterClient.GetAsync("/api/candidates/me");
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Unauthenticated_CannotAccessCandidateEndpoints_ReturnsUnauthorized()
    {
        using var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/candidates/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Education_Crud_AndDateValidation_Work()
    {
        var (client, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _ = client;

        var invalidDate = await client.PostAsJsonAsync("/api/candidates/me/educations", new UpsertEducationDto
        {
            Institution = "GTU",
            Degree = "B.E.",
            FieldOfStudy = "Computer Engineering",
            StartDate = new DateOnly(2024, 6, 1),
            EndDate = new DateOnly(2022, 5, 1),
            IsCurrentlyStudying = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalidDate.StatusCode);

        var created = await client.PostAsJsonAsync("/api/candidates/me/educations", new UpsertEducationDto
        {
            Institution = "GTU",
            Degree = "B.E.",
            FieldOfStudy = "Computer Engineering",
            StartDate = new DateOnly(2022, 6, 1),
            EndDate = new DateOnly(2026, 5, 1),
            IsCurrentlyStudying = false,
            Grade = "8.7 CGPA"
        });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var edu = (await created.Content.ReadFromJsonAsync<EducationDto>())!;

        var updated = await client.PutAsJsonAsync($"/api/candidates/me/educations/{edu.Id}", new UpsertEducationDto
        {
            Institution = "Gujarat Technological University",
            Degree = "B.E.",
            FieldOfStudy = "Computer Engineering",
            StartDate = new DateOnly(2022, 6, 1),
            EndDate = new DateOnly(2026, 5, 1),
            IsCurrentlyStudying = false
        });
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);

        var deleted = await client.DeleteAsync($"/api/candidates/me/educations/{edu.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    }

    [Fact]
    public async Task Experience_DateValidation_Works()
    {
        var (client, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _ = client;

        var invalid = await client.PostAsJsonAsync("/api/candidates/me/experiences", new UpsertExperienceDto
        {
            CompanyName = "TechNova",
            JobTitle = "Intern",
            EmploymentType = JobType.Internship,
            StartDate = new DateOnly(2025, 6, 1),
            EndDate = new DateOnly(2025, 1, 1),
            IsCurrentlyWorking = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);

        var valid = await client.PostAsJsonAsync("/api/candidates/me/experiences", new UpsertExperienceDto
        {
            CompanyName = "TechNova",
            JobTitle = "Software Intern",
            EmploymentType = JobType.Internship,
            StartDate = new DateOnly(2025, 1, 1),
            EndDate = new DateOnly(2025, 6, 1),
            IsCurrentlyWorking = false
        });
        Assert.Equal(HttpStatusCode.Created, valid.StatusCode);
    }

    [Fact]
    public async Task Skills_PreventDuplicates_AndNormalizeNames()
    {
        var (client, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _ = client;

        var first = await client.PostAsJsonAsync("/api/candidates/me/skills", new AddCandidateSkillDto
        {
            SkillName = "csharp"
        });
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var added = (await first.Content.ReadFromJsonAsync<SkillDto>())!;
        Assert.Equal("c#", added.NormalizedName);

        var duplicate = await client.PostAsJsonAsync("/api/candidates/me/skills", new AddCandidateSkillDto
        {
            SkillName = "C#"
        });
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
    }

    [Fact]
    public async Task Projects_And_Certifications_Crud_Work()
    {
        var (client, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _ = client;

        var projRes = await client.PostAsJsonAsync("/api/candidates/me/projects", new UpsertProjectDto
        {
            Title = "TalentMatch",
            Description = "AI-powered recruitment platform.",
            Technologies = "ASP.NET Core, PostgreSQL, React",
            GitHubUrl = "https://github.com/example/talentmatch"
        });
        Assert.Equal(HttpStatusCode.Created, projRes.StatusCode);
        var proj = (await projRes.Content.ReadFromJsonAsync<ProjectDto>())!;

        var certRes = await client.PostAsJsonAsync("/api/candidates/me/certifications", new UpsertCertificationDto
        {
            Name = "AWS Certified Cloud Practitioner",
            IssuingOrganization = "Amazon Web Services",
            IssueDate = new DateOnly(2025, 1, 15)
        });
        Assert.Equal(HttpStatusCode.Created, certRes.StatusCode);
        var cert = (await certRes.Content.ReadFromJsonAsync<CertificationDto>())!;

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/candidates/me/projects/{proj.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/candidates/me/certifications/{cert.Id}")).StatusCode);
    }

    [Fact]
    public async Task FresherWithProjectAndNoExperience_ReceivesFullCompletionCredit()
    {
        var (client, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _ = client;

        await client.PutAsJsonAsync("/api/candidates/me", new UpdateCandidateProfileDto
        {
            ProfessionalHeadline = "Fresher Backend Developer",
            ProfessionalSummary = "Built REST APIs with ASP.NET Core.",
            Location = "Surat",
            ExperienceLevel = ExperienceLevel.Fresher
        });
        await client.PostAsJsonAsync("/api/candidates/me/skills", new AddCandidateSkillDto { SkillName = "C#" });
        await client.PostAsJsonAsync("/api/candidates/me/educations", new UpsertEducationDto
        {
            Institution = "SVNIT",
            Degree = "B.Tech",
            FieldOfStudy = "CSE",
            StartDate = new DateOnly(2022, 7, 1),
            IsCurrentlyStudying = true
        });
        await client.PostAsJsonAsync("/api/candidates/me/projects", new UpsertProjectDto
        {
            Title = "E-Commerce API",
            Description = "REST API built with ASP.NET Core and PostgreSQL."
        });

        using var form = new MultipartFormDataContent();
        form.Add(CreatePdfFileContent("resume.pdf"), "file", "resume.pdf");
        var uploadRes = await client.PostAsync("/api/candidates/me/resumes", form);
        Assert.Equal(HttpStatusCode.Created, uploadRes.StatusCode);

        var completionRes = await client.GetAsync("/api/candidates/me/completion");
        var completion = (await completionRes.Content.ReadFromJsonAsync<ProfileCompletionDto>())!;
        Assert.Equal(100, completion.Percentage);
        Assert.Empty(completion.MissingSections);
    }

    [Fact]
    public async Task ResumeUpload_RejectsInvalidSignatureAndOversizedFiles_AndEnforcesSingleActiveAndOwnership()
    {
        var (candidateA, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        var (candidateB, _) = await CreateAuthenticatedClientAsync(AppRoles.Candidate);
        using var _a = candidateA;
        using var _b = candidateB;

        // Invalid signature (not %PDF-)
        using (var badForm = new MultipartFormDataContent())
        {
            badForm.Add(CreatePdfFileContent("fake.pdf", "application/pdf", Encoding.ASCII.GetBytes("NOT_A_PDF")), "file", "fake.pdf");
            var badRes = await candidateA.PostAsync("/api/candidates/me/resumes", badForm);
            Assert.Equal(HttpStatusCode.BadRequest, badRes.StatusCode);
        }

        // Oversized (> 5 MB)
        using (var bigForm = new MultipartFormDataContent())
        {
            var oversized = new byte[5 * 1024 * 1024 + 100];
            Encoding.ASCII.GetBytes("%PDF-1.4").CopyTo(oversized, 0);
            bigForm.Add(CreatePdfFileContent("big.pdf", "application/pdf", oversized), "file", "big.pdf");
            var bigRes = await candidateA.PostAsync("/api/candidates/me/resumes", bigForm);
            Assert.Equal(HttpStatusCode.BadRequest, bigRes.StatusCode);
        }

        // Valid upload #1
        ResumeDto resume1;
        using (var form1 = new MultipartFormDataContent())
        {
            form1.Add(CreatePdfFileContent("v1.pdf"), "file", "v1.pdf");
            var res1 = await candidateA.PostAsync("/api/candidates/me/resumes", form1);
            Assert.Equal(HttpStatusCode.Created, res1.StatusCode);
            resume1 = (await res1.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;
            Assert.True(resume1.IsActive);
        }

        // Valid upload #2 -> only 1 active resume
        ResumeDto resume2;
        using (var form2 = new MultipartFormDataContent())
        {
            form2.Add(CreatePdfFileContent("v2.pdf"), "file", "v2.pdf");
            var res2 = await candidateA.PostAsync("/api/candidates/me/resumes", form2);
            Assert.Equal(HttpStatusCode.Created, res2.StatusCode);
            resume2 = (await res2.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;
            Assert.True(resume2.IsActive);
        }

        var list = (await candidateA.GetFromJsonAsync<List<ResumeDto>>("/api/candidates/me/resumes", JsonOptions))!;
        Assert.Equal(1, list.Count(r => r.IsActive));
        Assert.Equal(resume2.Id, list.Single(r => r.IsActive).Id);

        // Candidate A can download own resume
        var downloadRes = await candidateA.GetAsync($"/api/resumes/{resume1.Id}/download");
        Assert.Equal(HttpStatusCode.OK, downloadRes.StatusCode);

        // Candidate B cannot download or delete Candidate A's resume
        var crossDownload = await candidateB.GetAsync($"/api/resumes/{resume1.Id}/download");
        Assert.Equal(HttpStatusCode.NotFound, crossDownload.StatusCode);
        var crossDelete = await candidateB.DeleteAsync($"/api/resumes/{resume1.Id}");
        Assert.Equal(HttpStatusCode.NotFound, crossDelete.StatusCode);
    }
}

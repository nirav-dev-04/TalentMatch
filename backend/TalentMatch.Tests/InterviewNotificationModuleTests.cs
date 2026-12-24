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
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.BackgroundJobs;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Tests;

public class InterviewNotificationModuleTests : IClassFixture<TalentMatchApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TalentMatchApiFactory _factory;

    public InterviewNotificationModuleTests(TalentMatchApiFactory factory)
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

    private async Task<(HttpClient Recruiter, RecruiterJobDto Job)> SetupPublishedJobAsync(int vacancies = 1)
    {
        var (recruiter, _) = await CreateUserAsync(AppRoles.Recruiter);
        var (admin, _) = await CreateUserAsync(AppRoles.Admin);

        var company = (await (await recruiter.PostAsJsonAsync("/api/companies", new UpsertCompanyDto
        {
            Name = $"InterviewCo {Guid.NewGuid():N}",
            Industry = "Software",
            Location = "Ahmedabad",
            ContactEmail = "hr@interviewco.example"
        })).Content.ReadFromJsonAsync<CompanyDto>(JsonOptions))!;

        await admin.PatchAsJsonAsync($"/api/admin/companies/{company.Id}/verification",
            new UpdateCompanyVerificationDto { VerificationStatus = CompanyVerificationStatus.Verified });

        var draft = (await (await recruiter.PostAsJsonAsync("/api/jobs", new UpsertJobDto
        {
            Title = "Software Engineer",
            Description = "Develop ASP.NET Core services.",
            JobType = JobType.FullTime,
            WorkMode = WorkMode.Hybrid,
            ExperienceLevel = ExperienceLevel.Junior,
            Location = "Ahmedabad",
            NumberOfVacancies = vacancies,
            ApplicationDeadline = DateTime.UtcNow.AddDays(30)
        })).Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;

        var published = (await (await recruiter.PatchAsync($"/api/jobs/{draft.Id}/publish", null))
            .Content.ReadFromJsonAsync<RecruiterJobDto>(JsonOptions))!;

        admin.Dispose();
        return (recruiter, published);
    }

    private static async Task<CandidateApplicationDetailsDto> ApplyAndShortlistAsync(
        HttpClient recruiter,
        HttpClient candidate,
        Guid jobId)
    {
        using var form = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"));
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
        form.Add(fileContent, "file", "cv.pdf");
        var resume = (await (await candidate.PostAsync("/api/candidates/me/resumes", form))
            .Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

        var app = (await (await candidate.PostAsJsonAsync($"/api/jobs/{jobId}/apply", new ApplyJobDto { ResumeId = resume.Id }))
            .Content.ReadFromJsonAsync<CandidateApplicationDetailsDto>(JsonOptions))!;

        await recruiter.PatchAsJsonAsync($"/api/applications/{app.Id}/status", new UpdateApplicationStatusDto
        {
            NewStatus = ApplicationStatus.Shortlisted
        });

        return app;
    }

    [Fact]
    public async Task InterviewLifecycle_SchedulingConflicts_Reschedule_Complete_Feedback_AndNotifications()
    {
        var (recruiterA, jobA) = await SetupPublishedJobAsync();
        var (recruiterB, _) = await SetupPublishedJobAsync();
        var (candidate, _) = await CreateUserAsync(AppRoles.Candidate);
        using var _ra = recruiterA;
        using var _rb = recruiterB;
        using var _c = candidate;

        var app = await ApplyAndShortlistAsync(recruiterA, candidate, jobA.Id);

        // Invalid past date rejected
        var pastRes = await recruiterA.PostAsJsonAsync($"/api/applications/{app.Id}/interviews", new ScheduleInterviewDto
        {
            InterviewerName = "Lead Dev",
            RoundName = "Technical",
            RoundNumber = 1,
            InterviewType = InterviewType.Online,
            ScheduledStartAt = DateTime.UtcNow.AddHours(-2),
            ScheduledEndAt = DateTime.UtcNow.AddHours(-1),
            MeetingUrl = "https://meet.example/123"
        });
        Assert.Equal(HttpStatusCode.BadRequest, pastRes.StatusCode);

        // Schedule Round 1
        var start = DateTime.UtcNow.AddDays(2);
        var end = start.AddHours(1);
        var schedRes = await recruiterA.PostAsJsonAsync($"/api/applications/{app.Id}/interviews", new ScheduleInterviewDto
        {
            InterviewerName = "Lead Dev",
            InterviewerEmail = "lead@interviewco.example",
            RoundName = "Technical",
            RoundNumber = 1,
            InterviewType = InterviewType.Online,
            ScheduledStartAt = start,
            ScheduledEndAt = end,
            MeetingUrl = "https://meet.example/round1"
        });
        Assert.Equal(HttpStatusCode.Created, schedRes.StatusCode);
        var interview1 = (await schedRes.Content.ReadFromJsonAsync<InterviewDto>(JsonOptions))!;

        // Overlapping interview rejected (409 Conflict)
        var overlapRes = await recruiterA.PostAsJsonAsync($"/api/applications/{app.Id}/interviews", new ScheduleInterviewDto
        {
            InterviewerName = "Other Dev",
            RoundName = "HR",
            RoundNumber = 2,
            InterviewType = InterviewType.Phone,
            ScheduledStartAt = start.AddMinutes(15),
            ScheduledEndAt = end.AddMinutes(15)
        });
        Assert.Equal(HttpStatusCode.Conflict, overlapRes.StatusCode);

        // Cross-company recruiter cannot access interview
        Assert.Equal(HttpStatusCode.NotFound, (await recruiterB.GetAsync($"/api/interviews/{interview1.Id}")).StatusCode);

        // Candidate sees interview & unread notification
        var candInterviews = (await candidate.GetFromJsonAsync<List<CandidateInterviewDto>>("/api/candidates/me/interviews", JsonOptions))!;
        Assert.Single(candInterviews);

        var unreadBefore = await candidate.GetFromJsonAsync<JsonElement>("/api/notifications/unread-count", JsonOptions);
        Assert.True(unreadBefore.GetProperty("unreadCount").GetInt32() >= 1);

        // Mark interview completed -> Application becomes InterviewCompleted
        var completeRes = await recruiterA.PatchAsync($"/api/interviews/{interview1.Id}/complete", null);
        Assert.Equal(HttpStatusCode.OK, completeRes.StatusCode);
        var appAfter = (await candidate.GetFromJsonAsync<CandidateApplicationDetailsDto>($"/api/applications/{app.Id}", JsonOptions))!;
        Assert.Equal(ApplicationStatus.InterviewCompleted, appAfter.Status);

        // Add private feedback -> Candidate cannot access feedback endpoint
        var fbRes = await recruiterA.PostAsJsonAsync($"/api/interviews/{interview1.Id}/feedback", new UpsertInterviewFeedbackDto
        {
            TechnicalRating = 5,
            CommunicationRating = 4,
            OverallRating = 5,
            Strengths = "Strong ASP.NET Core architecture.",
            ImprovementAreas = "More Redis experience.",
            Comments = "Recommended for offer.",
            Recommendation = InterviewRecommendation.ConsiderForOffer
        });
        Assert.Equal(HttpStatusCode.Created, fbRes.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await candidate.GetAsync($"/api/interviews/{interview1.Id}/feedback")).StatusCode);
    }

    [Fact]
    public async Task OfferAcceptance_HiringConfirmation_AndVacancyConcurrencyProtection()
    {
        var (recruiter, job) = await SetupPublishedJobAsync(vacancies: 1);
        var (cand1, _) = await CreateUserAsync(AppRoles.Candidate);
        var (cand2, _) = await CreateUserAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _c1 = cand1;
        using var _c2 = cand2;

        var app1 = await ApplyAndShortlistAsync(recruiter, cand1, job.Id);
        var app2 = await ApplyAndShortlistAsync(recruiter, cand2, job.Id);

        // Complete interview for both
        foreach (var appId in new[] { app1.Id, app2.Id })
        {
            var sched = (await (await recruiter.PostAsJsonAsync($"/api/applications/{appId}/interviews", new ScheduleInterviewDto
            {
                InterviewerName = $"Panel {appId}",
                RoundName = "Final",
                RoundNumber = 1,
                InterviewType = InterviewType.Phone,
                ScheduledStartAt = DateTime.UtcNow.AddDays(3),
                ScheduledEndAt = DateTime.UtcNow.AddDays(3).AddMinutes(30)
            })).Content.ReadFromJsonAsync<InterviewDto>(JsonOptions))!;
            await recruiter.PatchAsync($"/api/interviews/{sched.Id}/complete", null);
        }

        // Issue offer to cand1 + duplicate offer prevented
        var offer1Res = await recruiter.PostAsJsonAsync($"/api/applications/{app1.Id}/offers", new IssueOfferDto
        {
            PositionTitle = "Software Engineer",
            SalaryAmount = 750000,
            SalaryCurrency = "INR",
            SalaryPeriod = SalaryPeriod.Annual,
            ResponseDeadline = DateTime.UtcNow.AddDays(7)
        });
        Assert.Equal(HttpStatusCode.Created, offer1Res.StatusCode);
        var offer1 = (await offer1Res.Content.ReadFromJsonAsync<OfferDto>(JsonOptions))!;

        var dupOffer = await recruiter.PostAsJsonAsync($"/api/applications/{app1.Id}/offers", new IssueOfferDto
        {
            PositionTitle = "Software Engineer",
            ResponseDeadline = DateTime.UtcNow.AddDays(7)
        });
        Assert.Equal(HttpStatusCode.Conflict, dupOffer.StatusCode);

        // Cannot confirm hire before candidate accepts
        Assert.Equal(HttpStatusCode.BadRequest, (await recruiter.PatchAsync($"/api/applications/{app1.Id}/confirm-hire", null)).StatusCode);

        // Cand2 cannot accept cand1's offer
        Assert.Equal(HttpStatusCode.NotFound, (await cand2.PatchAsync($"/api/offers/{offer1.Id}/accept", null)).StatusCode);

        // Cand1 accepts -> Recruiter confirms hire
        Assert.Equal(HttpStatusCode.OK, (await cand1.PatchAsync($"/api/offers/{offer1.Id}/accept", null)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await recruiter.PatchAsync($"/api/applications/{app1.Id}/confirm-hire", null)).StatusCode);

        // Issue & accept offer for cand2 -> ConfirmHire rejected because vacancy (1) is filled!
        var offer2 = (await (await recruiter.PostAsJsonAsync($"/api/applications/{app2.Id}/offers", new IssueOfferDto
        {
            PositionTitle = "Software Engineer",
            ResponseDeadline = DateTime.UtcNow.AddDays(7)
        })).Content.ReadFromJsonAsync<OfferDto>(JsonOptions))!;
        await cand2.PatchAsync($"/api/offers/{offer2.Id}/accept", null);

        var overVacancyHire = await recruiter.PatchAsync($"/api/applications/{app2.Id}/confirm-hire", null);
        Assert.Equal(HttpStatusCode.Conflict, overVacancyHire.StatusCode);
    }

    [Fact]
    public async Task WithdrawalCancelsPendingInterviews_AndReminderWorkerDeduplicates()
    {
        var (recruiter, job) = await SetupPublishedJobAsync();
        var (candidate, _) = await CreateUserAsync(AppRoles.Candidate);
        using var _r = recruiter;
        using var _c = candidate;

        var app = await ApplyAndShortlistAsync(recruiter, candidate, job.Id);
        var interview = (await (await recruiter.PostAsJsonAsync($"/api/applications/{app.Id}/interviews", new ScheduleInterviewDto
        {
            InterviewerName = "HR",
            RoundName = "Screening",
            RoundNumber = 1,
            InterviewType = InterviewType.Phone,
            ScheduledStartAt = DateTime.UtcNow.AddHours(12),
            ScheduledEndAt = DateTime.UtcNow.AddHours(13)
        })).Content.ReadFromJsonAsync<InterviewDto>(JsonOptions))!;

        // Simulate interview created 2 days ago so it qualifies for 24h reminder
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var entity = await db.Interviews.FindAsync(interview.Id);
            Assert.NotNull(entity);
            entity.CreatedAt = DateTime.UtcNow.AddDays(-2);
            await db.SaveChangesAsync();

            var worker = scope.ServiceProvider.GetRequiredService<InterviewReminderWorker>();
            await worker.ProcessPendingRemindersAsync(CancellationToken.None);
            await worker.ProcessPendingRemindersAsync(CancellationToken.None); // second run must not duplicate

            var reminderCount = db.Notifications.Count(n => n.Type == NotificationType.InterviewReminder && n.RelatedEntityId == interview.Id);
            Assert.Equal(1, reminderCount);
        }

        // Candidate withdraws -> scheduled interview is automatically cancelled
        Assert.Equal(HttpStatusCode.OK, (await candidate.PatchAsync($"/api/applications/{app.Id}/withdraw", null)).StatusCode);
        var candInterviews = (await candidate.GetFromJsonAsync<List<CandidateInterviewDto>>("/api/candidates/me/interviews", JsonOptions))!;
        Assert.Equal(InterviewStatus.Cancelled, candInterviews.Single().Status);
    }
}

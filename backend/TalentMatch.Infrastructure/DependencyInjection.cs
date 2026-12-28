using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TalentMatch.Application.Interfaces;
using TalentMatch.Infrastructure.AI;
using TalentMatch.Infrastructure.BackgroundJobs;
using TalentMatch.Infrastructure.Email;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;
using TalentMatch.Infrastructure.Services;
using TalentMatch.Infrastructure.Storage;

namespace TalentMatch.Infrastructure;

public static class DependencyInjection
{
    /// <summary>
    /// Registers Infrastructure layer services including PostgreSQL persistence, Identity, and JWT services.
    /// </summary>
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection is not configured. " +
                "Set it via .NET User Secrets or environment variables.");
        }

        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(
                connectionString,
                npgsqlOptions => npgsqlOptions.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName)));

        services.AddIdentity<ApplicationUser, IdentityRole<Guid>>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = true;
                options.Lockout.AllowedForNewUsers = true;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));
        services.Configure<AiSettings>(configuration.GetSection(AiSettings.SectionName));
        services.Configure<EmailSettings>(configuration.GetSection(EmailSettings.SectionName));
        services.Configure<GoogleAuthSettings>(configuration.GetSection(GoogleAuthSettings.SectionName));
        services.AddMemoryCache();
        services.AddHttpClient("AiProvider");
        services.AddHttpClient("GoogleOAuth", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(10);
        });

        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IGoogleTokenValidator, GoogleTokenValidator>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICandidateProfileService, CandidateProfileService>();
        services.AddScoped<ISkillService, SkillService>();
        services.AddScoped<IResumeService, ResumeService>();
        services.AddScoped<IRecruiterService, RecruiterService>();
        services.AddScoped<ICompanyService, CompanyService>();
        services.AddScoped<IJobService, JobService>();
        services.AddScoped<ISavedJobService, SavedJobService>();
        services.AddScoped<IApplicationService, ApplicationService>();
        services.AddSingleton<IAiQuotaCoordinator, AiQuotaCoordinator>();
        services.AddScoped<IAiProvider, ConfiguredAiProvider>();
        services.AddScoped<IPdfTextExtractor, PdfPigTextExtractor>();
        services.AddScoped<IResumeParser, ResumeParserService>();
        services.AddScoped<IJobDescriptionGenerator, JobAiService>();
        services.AddScoped<IJobDescriptionParser, JobAiService>();
        services.AddScoped<IMatchingService, MatchingService>();
        services.AddScoped<IJobRecommendationService, MatchingService>();
        services.AddScoped<IInterviewService, InterviewService>();
        services.AddScoped<IOfferService, OfferService>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IRecruiterAnalyticsService, RecruiterAnalyticsService>();
        services.AddScoped<IAuditLogService, AuditLogService>();
        services.AddScoped<IAdminService, AdminService>();
        services.AddScoped<IJobModerationService, JobModerationAndReportService>();
        services.AddScoped<IJobReportService, JobModerationAndReportService>();
        services.AddScoped<IAiMonitoringService, AiMonitoringService>();
        services.AddScoped<IIdempotencyService, IdempotencyService>();
        services.AddSingleton<IFileStorageService, LocalFileStorageService>();
        services.AddSingleton<IAvatarStorageService, LocalAvatarStorageService>();
        services.AddHostedService<AiBackgroundWorker>();
        services.AddSingleton<InterviewReminderWorker>();
        services.AddHostedService(sp => sp.GetRequiredService<InterviewReminderWorker>());

        return services;
    }
}

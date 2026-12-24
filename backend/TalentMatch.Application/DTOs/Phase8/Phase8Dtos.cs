using System.ComponentModel.DataAnnotations;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Phase8;

public enum AnalyticsGroupBy
{
    Day = 1,
    Week = 2,
    Month = 3
}

public sealed record TimeSeriesPointDto(
    string Label,
    DateTime PeriodStartUtc,
    int Count);

public sealed record ScoreBucketDto(
    string RangeLabel,
    int Count);

public sealed record RecruiterAnalyticsDto(
    int TotalJobs,
    int ActiveJobs,
    int DraftJobs,
    int ClosedJobs,
    int TotalApplicants,
    int AppliedCount,
    int UnderReviewCount,
    int ShortlistedCount,
    int InterviewScheduledCount,
    int InterviewCompletedCount,
    int OfferIssuedCount,
    int HiredCount,
    int RejectedCount,
    int WithdrawnCount,
    int ScheduledInterviewsCount,
    int CompletedInterviewsCount,
    int OffersIssuedCount,
    int AcceptedOffersCount,
    double? InterviewCompletionRatePercent,
    string InterviewCompletionDenominatorNote,
    double? OfferAcceptanceRatePercent,
    string OfferAcceptanceDenominatorNote,
    double? AverageTimeToShortlistDays,
    double? AverageTimeToHireDays,
    IReadOnlyList<ScoreBucketDto> AiScoreDistribution,
    int ScoredApplicationsCount,
    int ExcludedMissingOrStaleScoreCount);

public sealed record RecruitmentFunnelStageDto(
    string Stage,
    int HistoricalCount,
    int CurrentCount,
    double? ConversionFromPreviousPercent);

public sealed record RecruitmentFunnelDto(
    IReadOnlyList<RecruitmentFunnelStageDto> Stages,
    int RejectedCount,
    int WithdrawnCount);

public sealed record JobPerformanceDto(
    Guid JobId,
    string JobTitle,
    JobStatus Status,
    JobModerationStatus ModerationStatus,
    int TotalApplicants,
    int UnderReviewCount,
    int ShortlistedCount,
    int InterviewCount,
    int OfferCount,
    int HiredCount,
    int RejectedCount,
    DateTime CreatedAt);

public sealed record AdminDashboardDto(
    int TotalUsers,
    int TotalCandidates,
    int TotalRecruiters,
    int TotalAdmins,
    int ActiveAccounts,
    int SuspendedAccounts,
    int TotalCompanies,
    int PendingCompanies,
    int VerifiedCompanies,
    int SuspendedCompanies,
    int RejectedCompanies,
    int TotalPublishedJobs,
    int TotalApplications,
    int TotalInterviews,
    int TotalHires,
    int PendingJobReports,
    int UnderReviewJobReports);

public sealed record NamedCountDto(string Name, int Count);

public sealed record AdminAnalyticsDto(
    IReadOnlyList<TimeSeriesPointDto> UserRegistrationsOverTime,
    IReadOnlyList<TimeSeriesPointDto> JobPublicationsOverTime,
    IReadOnlyList<TimeSeriesPointDto> ApplicationsOverTime,
    IReadOnlyList<NamedCountDto> JobsByStatus,
    IReadOnlyList<NamedCountDto> ApplicationsByStatus);

public sealed record AdminUserSummaryDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAt);

public sealed record AdminUserDetailDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    Guid? CompanyId,
    string? CompanyName,
    int ActiveRefreshTokensCount);

public sealed class UpdateUserStatusDto
{
    [Required]
    public bool IsActive { get; set; }

    [StringLength(1000)]
    public string? Reason { get; set; }
}

public sealed record AdminCompanySummaryDto(
    Guid Id,
    string Name,
    string? Industry,
    string? Location,
    string ContactEmail,
    CompanyVerificationStatus VerificationStatus,
    int RecruiterCount,
    int JobCount,
    int PublishedJobCount,
    DateTime CreatedAt);

public sealed record AdminCompanyDetailDto(
    Guid Id,
    string Name,
    string? Description,
    string? Industry,
    string? Website,
    string? Location,
    string? CompanySize,
    string ContactEmail,
    CompanyVerificationStatus VerificationStatus,
    int RecruiterCount,
    int JobCount,
    int PublishedJobCount,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed record AdminJobSummaryDto(
    Guid Id,
    Guid CompanyId,
    string CompanyName,
    CompanyVerificationStatus CompanyVerificationStatus,
    string Title,
    string? Department,
    string? Location,
    JobStatus Status,
    JobModerationStatus ModerationStatus,
    string? ModerationReason,
    int ApplicationCount,
    int PendingReportCount,
    DateTime CreatedAt,
    DateTime? PublishedAt);

public sealed record AdminJobDetailDto(
    Guid Id,
    Guid CompanyId,
    string CompanyName,
    CompanyVerificationStatus CompanyVerificationStatus,
    string Title,
    string? Department,
    string Description,
    string? Location,
    JobType JobType,
    WorkMode WorkMode,
    JobStatus Status,
    JobModerationStatus ModerationStatus,
    string? ModerationReason,
    DateTime? ModeratedAt,
    Guid? ModeratedByUserId,
    int NumberOfVacancies,
    DateTime? ApplicationDeadline,
    int ApplicationCount,
    int PendingReportCount,
    DateTime CreatedAt,
    DateTime? PublishedAt);

public sealed class UpdateJobModerationDto
{
    [Required]
    public JobModerationStatus ModerationStatus { get; set; }

    [StringLength(1000)]
    public string? Reason { get; set; }
}

public sealed class CreateJobReportDto
{
    [Required]
    public JobReportReason Reason { get; set; }

    [Required]
    [StringLength(2000, MinimumLength = 10)]
    public string Description { get; set; } = string.Empty;
}

public sealed record JobReportDto(
    Guid Id,
    Guid JobId,
    string JobTitle,
    Guid CompanyId,
    string CompanyName,
    JobStatus JobStatus,
    JobModerationStatus JobModerationStatus,
    Guid ReportedByUserId,
    string ReporterName,
    string ReporterEmail,
    JobReportReason Reason,
    string Description,
    JobReportStatus Status,
    Guid? ReviewedByAdminId,
    string? ResolutionMessage,
    DateTime CreatedAt,
    DateTime? ResolvedAt);

public sealed record JobReportSubmittedDto(
    Guid Id,
    Guid JobId,
    JobReportReason Reason,
    JobReportStatus Status,
    DateTime CreatedAt);

public sealed class UpdateJobReportStatusDto
{
    [Required]
    public JobReportStatus Status { get; set; }

    [StringLength(1000)]
    public string? ResolutionMessage { get; set; }
}

public sealed record AuditLogDto(
    Guid Id,
    Guid? ActorUserId,
    string? ActorEmail,
    string Action,
    string EntityType,
    Guid? EntityId,
    string Summary,
    string? PreviousValue,
    string? NewValue,
    DateTime CreatedAt,
    string? CorrelationId);

public sealed record AdminAiOverviewDto(
    bool ProviderConfigured,
    string ProviderName,
    string ModelName,
    int PendingCount,
    int ProcessingCount,
    int CompletedCount,
    int FailedCount,
    int TotalCount,
    int RequestsUsedToday = 0,
    int TokensUsedToday = 0,
    int EstimatedRemainingDailyRequests = 0,
    int EstimatedRemainingDailyTokens = 0,
    long TotalTokensAllTime = 0);

public sealed record AdminAiJobDto(
    Guid Id,
    Guid? ResumeId,
    Guid? JobId,
    AiProcessingJobType JobType,
    AiProcessingJobStatus Status,
    int AttemptCount,
    string? SafeErrorCode,
    DateTime CreatedAt,
    DateTime? StartedAt,
    DateTime? CompletedAt,
    DateTime? RetryAfter,
    bool CanRetry);

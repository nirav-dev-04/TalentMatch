using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.Interfaces;

public interface IRecruiterAnalyticsService
{
    Task<Result<RecruiterAnalyticsDto>> GetOverviewAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<TimeSeriesPointDto>>> GetApplicationsOverTimeAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        AnalyticsGroupBy groupBy,
        CancellationToken cancellationToken = default);

    Task<Result<RecruitmentFunnelDto>> GetFunnelAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<JobPerformanceDto>>> GetJobPerformanceAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        CancellationToken cancellationToken = default);
}

public interface IAuditLogService
{
    Task RecordAsync(
        Guid? actorUserId,
        string action,
        string entityType,
        Guid? entityId,
        string summary,
        string? previousValue = null,
        string? newValue = null,
        string? correlationId = null,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<AuditLogDto>>> GetAuditLogsAsync(
        string? action,
        string? entityType,
        Guid? actorUserId,
        DateTime? startDate,
        DateTime? endDate,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
}

public interface IAdminService
{
    Task<Result<AdminDashboardDto>> GetDashboardAsync(CancellationToken cancellationToken = default);

    Task<Result<AdminAnalyticsDto>> GetAnalyticsAsync(
        DateTime? startDate,
        DateTime? endDate,
        AnalyticsGroupBy groupBy,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<AdminUserSummaryDto>>> GetUsersAsync(
        string? search,
        string? role,
        bool? isActive,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> GetUserByIdAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> UpdateUserStatusAsync(
        Guid adminUserId,
        Guid targetUserId,
        UpdateUserStatusDto dto,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<AdminCompanySummaryDto>>> GetCompaniesAsync(
        string? search,
        CompanyVerificationStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<AdminCompanyDetailDto>> GetCompanyByIdAsync(Guid companyId, CancellationToken cancellationToken = default);
}

public interface IJobModerationService
{
    Task<Result<PagedResult<AdminJobSummaryDto>>> GetJobsAsync(
        string? search,
        Guid? companyId,
        JobStatus? status,
        JobModerationStatus? moderationStatus,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<AdminJobDetailDto>> GetJobByIdAsync(Guid jobId, CancellationToken cancellationToken = default);

    Task<Result<AdminJobDetailDto>> UpdateModerationAsync(
        Guid adminUserId,
        Guid jobId,
        UpdateJobModerationDto dto,
        CancellationToken cancellationToken = default);
}

public interface IJobReportService
{
    Task<Result<JobReportSubmittedDto>> SubmitReportAsync(
        Guid reporterUserId,
        Guid jobId,
        CreateJobReportDto dto,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<JobReportDto>>> GetReportsAsync(
        JobReportStatus? status,
        JobReportReason? reason,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<JobReportDto>> GetReportByIdAsync(Guid reportId, CancellationToken cancellationToken = default);

    Task<Result<JobReportDto>> UpdateReportStatusAsync(
        Guid adminUserId,
        Guid reportId,
        UpdateJobReportStatusDto dto,
        CancellationToken cancellationToken = default);
}

public interface IAiMonitoringService
{
    Task<Result<AdminAiOverviewDto>> GetOverviewAsync(CancellationToken cancellationToken = default);

    Task<Result<PagedResult<AdminAiJobDto>>> GetJobsAsync(
        AiProcessingJobStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<AdminAiJobDto>> RetryJobAsync(
        Guid adminUserId,
        Guid aiJobId,
        CancellationToken cancellationToken = default);
}

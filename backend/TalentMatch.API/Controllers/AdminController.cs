using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "RequireAdmin")]
public sealed class AdminController : ApiControllerBase
{
    private readonly IAdminService _adminService;
    private readonly IJobModerationService _jobModerationService;
    private readonly IJobReportService _jobReportService;
    private readonly IAuditLogService _auditLogService;
    private readonly IAiMonitoringService _aiMonitoringService;

    public AdminController(
        IAdminService adminService,
        IJobModerationService jobModerationService,
        IJobReportService jobReportService,
        IAuditLogService auditLogService,
        IAiMonitoringService aiMonitoringService)
    {
        _adminService = adminService;
        _jobModerationService = jobModerationService;
        _jobReportService = jobReportService;
        _auditLogService = auditLogService;
        _aiMonitoringService = aiMonitoringService;
    }

    [HttpGet("dashboard")]
    [ProducesResponseType(typeof(AdminDashboardDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken = default)
        => FromResult(await _adminService.GetDashboardAsync(cancellationToken));

    [HttpGet("analytics")]
    [ProducesResponseType(typeof(AdminAnalyticsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAnalytics(
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        [FromQuery] AnalyticsGroupBy groupBy = AnalyticsGroupBy.Day,
        CancellationToken cancellationToken = default)
        => FromResult(await _adminService.GetAnalyticsAsync(startDate, endDate, groupBy, cancellationToken));

    [HttpGet("users")]
    [ProducesResponseType(typeof(PagedResult<AdminUserSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUsers(
        [FromQuery] string? search = null,
        [FromQuery] string? role = null,
        [FromQuery] bool? isActive = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
        => FromResult(await _adminService.GetUsersAsync(search, role, isActive, page, pageSize, cancellationToken));

    [HttpGet("users/{id:guid}")]
    [ProducesResponseType(typeof(AdminUserDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUserById(Guid id, CancellationToken cancellationToken = default)
        => FromResult(await _adminService.GetUserByIdAsync(id, cancellationToken));

    [HttpPatch("users/{id:guid}/status")]
    [ProducesResponseType(typeof(AdminUserDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateUserStatus(
        Guid id,
        [FromBody] UpdateUserStatusDto dto,
        CancellationToken cancellationToken = default)
    {
        var adminUserId = TryGetUserId();
        if (adminUserId is null) return Unauthorized();

        return FromResult(await _adminService.UpdateUserStatusAsync(adminUserId.Value, id, dto, cancellationToken));
    }

    [HttpGet("companies")]
    [ProducesResponseType(typeof(PagedResult<AdminCompanySummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCompanies(
        [FromQuery] string? search = null,
        [FromQuery] CompanyVerificationStatus? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
        => FromResult(await _adminService.GetCompaniesAsync(search, status, page, pageSize, cancellationToken));

    [HttpGet("companies/{id:guid}")]
    [ProducesResponseType(typeof(AdminCompanyDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCompanyById(Guid id, CancellationToken cancellationToken = default)
        => FromResult(await _adminService.GetCompanyByIdAsync(id, cancellationToken));

    [HttpGet("jobs")]
    [ProducesResponseType(typeof(PagedResult<AdminJobSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetJobs(
        [FromQuery] string? search = null,
        [FromQuery] Guid? companyId = null,
        [FromQuery] JobStatus? status = null,
        [FromQuery] JobModerationStatus? moderationStatus = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
        => FromResult(await _jobModerationService.GetJobsAsync(
            search, companyId, status, moderationStatus, page, pageSize, cancellationToken));

    [HttpGet("jobs/{id:guid}")]
    [ProducesResponseType(typeof(AdminJobDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetJobById(Guid id, CancellationToken cancellationToken = default)
        => FromResult(await _jobModerationService.GetJobByIdAsync(id, cancellationToken));

    [HttpPatch("jobs/{id:guid}/moderation")]
    [ProducesResponseType(typeof(AdminJobDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateJobModeration(
        Guid id,
        [FromBody] UpdateJobModerationDto dto,
        CancellationToken cancellationToken = default)
    {
        var adminUserId = TryGetUserId();
        if (adminUserId is null) return Unauthorized();

        return FromResult(await _jobModerationService.UpdateModerationAsync(adminUserId.Value, id, dto, cancellationToken));
    }

    [HttpGet("reports")]
    [ProducesResponseType(typeof(PagedResult<JobReportDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReports(
        [FromQuery] JobReportStatus? status = null,
        [FromQuery] JobReportReason? reason = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
        => FromResult(await _jobReportService.GetReportsAsync(status, reason, page, pageSize, cancellationToken));

    [HttpGet("reports/{id:guid}")]
    [ProducesResponseType(typeof(JobReportDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReportById(Guid id, CancellationToken cancellationToken = default)
        => FromResult(await _jobReportService.GetReportByIdAsync(id, cancellationToken));

    [HttpPatch("reports/{id:guid}/status")]
    [ProducesResponseType(typeof(JobReportDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateReportStatus(
        Guid id,
        [FromBody] UpdateJobReportStatusDto dto,
        CancellationToken cancellationToken = default)
    {
        var adminUserId = TryGetUserId();
        if (adminUserId is null) return Unauthorized();

        return FromResult(await _jobReportService.UpdateReportStatusAsync(adminUserId.Value, id, dto, cancellationToken));
    }

    [HttpGet("audit-logs")]
    [ProducesResponseType(typeof(PagedResult<AuditLogDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAuditLogs(
        [FromQuery] string? action = null,
        [FromQuery] string? entityType = null,
        [FromQuery] Guid? actorUserId = null,
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken cancellationToken = default)
        => FromResult(await _auditLogService.GetAuditLogsAsync(
            action, entityType, actorUserId, startDate, endDate, page, pageSize, cancellationToken));

    [HttpGet("ai/overview")]
    [ProducesResponseType(typeof(AdminAiOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAiOverview(CancellationToken cancellationToken = default)
        => FromResult(await _aiMonitoringService.GetOverviewAsync(cancellationToken));

    [HttpGet("ai/jobs")]
    [ProducesResponseType(typeof(PagedResult<AdminAiJobDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAiJobs(
        [FromQuery] AiProcessingJobStatus? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken cancellationToken = default)
        => FromResult(await _aiMonitoringService.GetJobsAsync(status, page, pageSize, cancellationToken));

    [HttpPost("ai/jobs/{id:guid}/retry")]
    [ProducesResponseType(typeof(AdminAiJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> RetryAiJob(Guid id, CancellationToken cancellationToken = default)
    {
        var adminUserId = TryGetUserId();
        if (adminUserId is null) return Unauthorized();

        return FromResult(await _aiMonitoringService.RetryJobAsync(adminUserId.Value, id, cancellationToken));
    }
}

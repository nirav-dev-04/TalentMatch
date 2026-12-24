using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class JobModerationAndReportService : IJobModerationService, IJobReportService
{
    private readonly AppDbContext _dbContext;
    private readonly IAuditLogService _auditLogService;
    private readonly INotificationService _notificationService;

    public JobModerationAndReportService(
        AppDbContext dbContext,
        IAuditLogService auditLogService,
        INotificationService notificationService)
    {
        _dbContext = dbContext;
        _auditLogService = auditLogService;
        _notificationService = notificationService;
    }

    public async Task<Result<PagedResult<AdminJobSummaryDto>>> GetJobsAsync(
        string? search,
        Guid? companyId,
        JobStatus? status,
        JobModerationStatus? moderationStatus,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.Jobs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(j =>
                j.Title.ToLower().Contains(term) ||
                j.Company.Name.ToLower().Contains(term) ||
                j.Location.ToLower().Contains(term));
        }

        if (companyId.HasValue)
        {
            query = query.Where(j => j.CompanyId == companyId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(j => j.Status == status.Value);
        }

        if (moderationStatus.HasValue)
        {
            query = query.Where(j => j.ModerationStatus == moderationStatus.Value);
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(j => j.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .Select(j => new AdminJobSummaryDto(
                j.Id,
                j.CompanyId,
                j.Company.Name,
                j.Company.VerificationStatus,
                j.Title,
                j.Department,
                j.Location,
                j.Status,
                j.ModerationStatus,
                j.ModerationReason,
                _dbContext.Applications.Count(a => a.JobId == j.Id),
                _dbContext.JobReports.Count(r => r.JobId == j.Id && (r.Status == JobReportStatus.Pending || r.Status == JobReportStatus.UnderReview)),
                j.CreatedAt,
                j.PublishedAt))
            .ToListAsync(cancellationToken);

        return Result<PagedResult<AdminJobSummaryDto>>.Success(
            new PagedResult<AdminJobSummaryDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<AdminJobDetailDto>> GetJobByIdAsync(Guid jobId, CancellationToken cancellationToken = default)
    {
        var dto = await _dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.Id == jobId)
            .Select(j => new AdminJobDetailDto(
                j.Id,
                j.CompanyId,
                j.Company.Name,
                j.Company.VerificationStatus,
                j.Title,
                j.Department,
                j.Description,
                j.Location,
                j.JobType,
                j.WorkMode,
                j.Status,
                j.ModerationStatus,
                j.ModerationReason,
                j.ModeratedAt,
                j.ModeratedByUserId,
                j.NumberOfVacancies,
                j.ApplicationDeadline,
                _dbContext.Applications.Count(a => a.JobId == j.Id),
                _dbContext.JobReports.Count(r => r.JobId == j.Id && (r.Status == JobReportStatus.Pending || r.Status == JobReportStatus.UnderReview)),
                j.CreatedAt,
                j.PublishedAt))
            .FirstOrDefaultAsync(cancellationToken);

        return dto is null
            ? Result<AdminJobDetailDto>.Failure(ErrorType.NotFound, "Job not found", "Job does not exist.")
            : Result<AdminJobDetailDto>.Success(dto);
    }

    public async Task<Result<AdminJobDetailDto>> UpdateModerationAsync(
        Guid adminUserId,
        Guid jobId,
        UpdateJobModerationDto dto,
        CancellationToken cancellationToken = default)
    {
        var job = await _dbContext.Jobs
            .Include(j => j.Company)
            .FirstOrDefaultAsync(j => j.Id == jobId, cancellationToken);

        if (job is null)
        {
            return Result<AdminJobDetailDto>.Failure(ErrorType.NotFound, "Job not found", "Job does not exist.");
        }

        if (job.ModerationStatus == dto.ModerationStatus)
        {
            return Result<AdminJobDetailDto>.Failure(
                ErrorType.Validation, "No moderation change", $"Job moderation status is already {dto.ModerationStatus}.");
        }

        var trimmedReason = string.IsNullOrWhiteSpace(dto.Reason) ? null : dto.Reason.Trim();
        if (dto.ModerationStatus != JobModerationStatus.Normal && string.IsNullOrWhiteSpace(trimmedReason))
        {
            return Result<AdminJobDetailDto>.Failure(
                ErrorType.Validation, "Reason required", "An administrative reason is required when marking a job UnderReview or Restricted.");
        }

        var previous = job.ModerationStatus;
        var now = DateTime.UtcNow;

        job.ModerationStatus = dto.ModerationStatus;
        job.ModerationReason = trimmedReason;
        job.ModeratedAt = now;
        job.ModeratedByUserId = adminUserId;
        job.UpdatedAt = now;

        var reasonNote = trimmedReason is null ? string.Empty : $" Reason: {trimmedReason}";
        await _auditLogService.RecordAsync(
            adminUserId,
            "JobModerationChanged",
            "Job",
            job.Id,
            $"Job '{job.Title}' moderation changed from {previous} to {dto.ModerationStatus}.{reasonNote}",
            previous.ToString(),
            dto.ModerationStatus.ToString(),
            cancellationToken: cancellationToken);

        if (dto.ModerationStatus == JobModerationStatus.Restricted || previous == JobModerationStatus.Restricted)
        {
            var recruiterUserIds = await _dbContext.RecruiterProfiles
                .AsNoTracking()
                .Where(r => r.CompanyId == job.CompanyId)
                .Select(r => r.UserId)
                .ToListAsync(cancellationToken);

            foreach (var recruiterUserId in recruiterUserIds)
            {
                await _notificationService.CreateAsync(
                    recruiterUserId,
                    NotificationType.ApplicationStatusChanged,
                    $"Job Moderation: {job.Title}",
                    $"Moderation status for job '{job.Title}' changed from {previous} to {dto.ModerationStatus}.{reasonNote}",
                    "Job",
                    job.Id,
                    cancellationToken: cancellationToken);
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        return await GetJobByIdAsync(job.Id, cancellationToken);
    }

    public async Task<Result<JobReportSubmittedDto>> SubmitReportAsync(
        Guid reporterUserId,
        Guid jobId,
        CreateJobReportDto dto,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var job = await _dbContext.Jobs
            .AsNoTracking()
            .Include(j => j.Company)
            .FirstOrDefaultAsync(j =>
                j.Id == jobId &&
                j.Status == JobStatus.Published &&
                j.ModerationStatus == JobModerationStatus.Normal &&
                j.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now),
                cancellationToken);

        if (job is null)
        {
            return Result<JobReportSubmittedDto>.Failure(
                ErrorType.NotFound, "Job unavailable", "Only publicly available jobs can be reported.");
        }

        var hasUnresolvedDuplicate = await _dbContext.JobReports
            .AsNoTracking()
            .AnyAsync(r =>
                r.JobId == jobId &&
                r.ReportedByUserId == reporterUserId &&
                (r.Status == JobReportStatus.Pending || r.Status == JobReportStatus.UnderReview),
                cancellationToken);

        if (hasUnresolvedDuplicate)
        {
            return Result<JobReportSubmittedDto>.Failure(
                ErrorType.Conflict, "Duplicate report", "You already have an open report for this job listing.");
        }

        var report = new JobReport
        {
            Id = Guid.NewGuid(),
            JobId = jobId,
            ReportedByUserId = reporterUserId,
            Reason = dto.Reason,
            Description = dto.Description.Trim(),
            Status = JobReportStatus.Pending,
            CreatedAt = now,
            UpdatedAt = now
        };

        _dbContext.JobReports.Add(report);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<JobReportSubmittedDto>.Success(new JobReportSubmittedDto(
            report.Id,
            report.JobId,
            report.Reason,
            report.Status,
            report.CreatedAt));
    }

    public async Task<Result<PagedResult<JobReportDto>>> GetReportsAsync(
        JobReportStatus? status,
        JobReportReason? reason,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var query =
            from r in _dbContext.JobReports.AsNoTracking()
            join j in _dbContext.Jobs.AsNoTracking() on r.JobId equals j.Id
            join c in _dbContext.Companies.AsNoTracking() on j.CompanyId equals c.Id
            join u in _dbContext.Users.AsNoTracking() on r.ReportedByUserId equals u.Id
            select new { r, j, c, u };

        if (status.HasValue)
        {
            query = query.Where(x => x.r.Status == status.Value);
        }

        if (reason.HasValue)
        {
            query = query.Where(x => x.r.Reason == reason.Value);
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(x => x.r.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .Select(x => new JobReportDto(
                x.r.Id,
                x.r.JobId,
                x.j.Title,
                x.c.Id,
                x.c.Name,
                x.j.Status,
                x.j.ModerationStatus,
                x.r.ReportedByUserId,
                x.u.FullName,
                x.u.Email ?? string.Empty,
                x.r.Reason,
                x.r.Description,
                x.r.Status,
                x.r.ReviewedByAdminId,
                x.r.ResolutionMessage,
                x.r.CreatedAt,
                x.r.ResolvedAt))
            .ToListAsync(cancellationToken);

        return Result<PagedResult<JobReportDto>>.Success(
            new PagedResult<JobReportDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<JobReportDto>> GetReportByIdAsync(Guid reportId, CancellationToken cancellationToken = default)
    {
        var dto = await (
            from r in _dbContext.JobReports.AsNoTracking()
            where r.Id == reportId
            join j in _dbContext.Jobs.AsNoTracking() on r.JobId equals j.Id
            join c in _dbContext.Companies.AsNoTracking() on j.CompanyId equals c.Id
            join u in _dbContext.Users.AsNoTracking() on r.ReportedByUserId equals u.Id
            select new JobReportDto(
                r.Id,
                r.JobId,
                j.Title,
                c.Id,
                c.Name,
                j.Status,
                j.ModerationStatus,
                r.ReportedByUserId,
                u.FullName,
                u.Email ?? string.Empty,
                r.Reason,
                r.Description,
                r.Status,
                r.ReviewedByAdminId,
                r.ResolutionMessage,
                r.CreatedAt,
                r.ResolvedAt))
            .FirstOrDefaultAsync(cancellationToken);

        return dto is null
            ? Result<JobReportDto>.Failure(ErrorType.NotFound, "Report not found", "Job report does not exist.")
            : Result<JobReportDto>.Success(dto);
    }

    public async Task<Result<JobReportDto>> UpdateReportStatusAsync(
        Guid adminUserId,
        Guid reportId,
        UpdateJobReportStatusDto dto,
        CancellationToken cancellationToken = default)
    {
        var report = await _dbContext.JobReports
            .Include(r => r.Job)
            .FirstOrDefaultAsync(r => r.Id == reportId, cancellationToken);

        if (report is null)
        {
            return Result<JobReportDto>.Failure(ErrorType.NotFound, "Report not found", "Job report does not exist.");
        }

        if (report.Status == dto.Status)
        {
            return Result<JobReportDto>.Failure(ErrorType.Validation, "No status change", $"Report is already {dto.Status}.");
        }

        var isAllowed = (report.Status, dto.Status) switch
        {
            (JobReportStatus.Pending, JobReportStatus.UnderReview) => true,
            (JobReportStatus.Pending, JobReportStatus.Resolved) => true,
            (JobReportStatus.Pending, JobReportStatus.Dismissed) => true,
            (JobReportStatus.UnderReview, JobReportStatus.Resolved) => true,
            (JobReportStatus.UnderReview, JobReportStatus.Dismissed) => true,
            _ => false
        };

        if (!isAllowed)
        {
            return Result<JobReportDto>.Failure(
                ErrorType.Validation,
                "Invalid status transition",
                $"Cannot transition job report from {report.Status} to {dto.Status}.");
        }

        var previous = report.Status;
        var now = DateTime.UtcNow;

        report.Status = dto.Status;
        report.ReviewedByAdminId = adminUserId;
        report.ResolutionMessage = string.IsNullOrWhiteSpace(dto.ResolutionMessage) ? null : dto.ResolutionMessage.Trim();
        report.UpdatedAt = now;
        if (dto.Status is JobReportStatus.Resolved or JobReportStatus.Dismissed)
        {
            report.ResolvedAt = now;
        }

        var note = report.ResolutionMessage is null ? string.Empty : $" Note: {report.ResolutionMessage}";
        await _auditLogService.RecordAsync(
            adminUserId,
            "JobReportUpdated",
            "JobReport",
            report.Id,
            $"Job report on '{report.Job.Title}' transitioned from {previous} to {dto.Status}.{note}",
            previous.ToString(),
            dto.Status.ToString(),
            cancellationToken: cancellationToken);

        await _dbContext.SaveChangesAsync(cancellationToken);
        return await GetReportByIdAsync(report.Id, cancellationToken);
    }
}

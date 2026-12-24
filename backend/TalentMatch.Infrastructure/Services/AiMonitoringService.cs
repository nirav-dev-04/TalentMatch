using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class AiMonitoringService : IAiMonitoringService
{
    private readonly AppDbContext _dbContext;
    private readonly IAiProvider _aiProvider;
    private readonly IAiQuotaCoordinator _quotaCoordinator;
    private readonly IAuditLogService _auditLogService;

    public AiMonitoringService(
        AppDbContext dbContext,
        IAiProvider aiProvider,
        IAiQuotaCoordinator quotaCoordinator,
        IAuditLogService auditLogService)
    {
        _dbContext = dbContext;
        _aiProvider = aiProvider;
        _quotaCoordinator = quotaCoordinator;
        _auditLogService = auditLogService;
    }

    public async Task<Result<AdminAiOverviewDto>> GetOverviewAsync(CancellationToken cancellationToken = default)
    {
        var counts = await _dbContext.AiProcessingJobs
            .AsNoTracking()
            .GroupBy(j => j.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int Count(AiProcessingJobStatus s) => counts.FirstOrDefault(x => x.Status == s)?.Count ?? 0;
        var todayStart = DateTime.UtcNow.Date;
        var todayReq = await _dbContext.AiUsageLogs.AsNoTracking().CountAsync(u => u.RequestedAt >= todayStart, cancellationToken);
        var todayTokens = await _dbContext.AiUsageLogs.AsNoTracking().Where(u => u.RequestedAt >= todayStart).SumAsync(u => (int?)u.TotalTokens, cancellationToken) ?? 0;
        var allTimeTokens = await _dbContext.AiUsageLogs.AsNoTracking().SumAsync(u => (long?)u.TotalTokens, cancellationToken) ?? 0;
        var (_, _, remReq, remTok) = _quotaCoordinator.GetDailyBudgetSnapshot();

        return Result<AdminAiOverviewDto>.Success(new AdminAiOverviewDto(
            _aiProvider.IsConfigured,
            _aiProvider.ProviderName,
            _aiProvider.ModelName,
            Count(AiProcessingJobStatus.Pending),
            Count(AiProcessingJobStatus.Processing),
            Count(AiProcessingJobStatus.Completed),
            Count(AiProcessingJobStatus.Failed),
            counts.Sum(x => x.Count),
            todayReq,
            todayTokens,
            remReq,
            remTok,
            allTimeTokens));
    }

    public async Task<Result<PagedResult<AdminAiJobDto>>> GetJobsAsync(
        AiProcessingJobStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.AiProcessingJobs.AsNoTracking();
        if (status.HasValue)
        {
            query = query.Where(j => j.Status == status.Value);
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(j => j.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .Select(j => new AdminAiJobDto(
                j.Id,
                j.ResumeId,
                j.JobId,
                j.JobType,
                j.Status,
                j.AttemptCount,
                j.SafeErrorCode,
                j.CreatedAt,
                j.StartedAt,
                j.CompletedAt,
                j.RetryAfter,
                j.Status == AiProcessingJobStatus.Failed))
            .ToListAsync(cancellationToken);

        return Result<PagedResult<AdminAiJobDto>>.Success(
            new PagedResult<AdminAiJobDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<AdminAiJobDto>> RetryJobAsync(
        Guid adminUserId,
        Guid aiJobId,
        CancellationToken cancellationToken = default)
    {
        var job = await _dbContext.AiProcessingJobs
            .FirstOrDefaultAsync(j => j.Id == aiJobId, cancellationToken);

        if (job is null)
        {
            return Result<AdminAiJobDto>.Failure(ErrorType.NotFound, "AI job not found", "AI processing job does not exist.");
        }

        if (job.Status != AiProcessingJobStatus.Failed)
        {
            return Result<AdminAiJobDto>.Failure(
                ErrorType.Validation, "Retry ineligible", "Only failed AI processing jobs can be retried.");
        }

        if (job.ResumeId.HasValue)
        {
            var resumeUser = await _dbContext.Resumes
                .AsNoTracking()
                .Where(r => r.Id == job.ResumeId.Value)
                .Join(
                    _dbContext.Users.AsNoTracking(),
                    r => r.CandidateProfile.UserId,
                    u => u.Id,
                    (r, u) => new { u.IsActive })
                .FirstOrDefaultAsync(cancellationToken);

            if (resumeUser is null || !resumeUser.IsActive)
            {
                return Result<AdminAiJobDto>.Failure(
                    ErrorType.Forbidden,
                    "Authorization no longer valid",
                    "Cannot retry AI job because the resume no longer exists or the candidate account is suspended.");
            }
        }
        else if (job.JobId.HasValue)
        {
            var jobExists = await _dbContext.Jobs
                .AsNoTracking()
                .AnyAsync(j => j.Id == job.JobId.Value, cancellationToken);
            if (!jobExists)
            {
                return Result<AdminAiJobDto>.Failure(
                    ErrorType.Forbidden,
                    "Authorization no longer valid",
                    "Cannot retry AI job because the target job no longer exists.");
            }
        }

        var previous = job.Status;
        job.Status = AiProcessingJobStatus.Pending;
        job.SafeErrorCode = null;
        job.RetryAfter = null;
        job.StartedAt = null;
        job.CompletedAt = null;

        if (job.ResumeId.HasValue)
        {
            var resume = await _dbContext.Resumes.FirstOrDefaultAsync(r => r.Id == job.ResumeId.Value, cancellationToken);
            if (resume is not null)
            {
                resume.ParsingStatus = ResumeParsingStatus.Pending;
            }
        }

        await _auditLogService.RecordAsync(
            adminUserId,
            "AiJobRetried",
            "AiProcessingJob",
            job.Id,
            $"Admin retried AI processing job {job.Id}.",
            previous.ToString(),
            AiProcessingJobStatus.Pending.ToString(),
            cancellationToken: cancellationToken);

        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<AdminAiJobDto>.Success(new AdminAiJobDto(
            job.Id,
            job.ResumeId,
            job.JobId,
            job.JobType,
            job.Status,
            job.AttemptCount,
            job.SafeErrorCode,
            job.CreatedAt,
            job.StartedAt,
            job.CompletedAt,
            job.RetryAfter,
            false));
    }
}

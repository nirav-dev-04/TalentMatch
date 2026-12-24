using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class RecruiterAnalyticsService : IRecruiterAnalyticsService
{
    private sealed record RecruiterAnalyticsContext(Guid CompanyId, DateTime? StartUtc, DateTime? EndExclusive);

    private readonly AppDbContext _dbContext;
    private readonly RecruiterService _recruiterService;

    public RecruiterAnalyticsService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _recruiterService = new RecruiterService(dbContext, userManager);
    }

    public async Task<Result<RecruiterAnalyticsDto>> GetOverviewAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        CancellationToken cancellationToken = default)
    {
        var contextResult = await ResolveRecruiterContextAsync(recruiterUserId, startDate, endDate, jobId, cancellationToken);
        if (!contextResult.IsSuccess || contextResult.Value is null)
        {
            return Result<RecruiterAnalyticsDto>.Failure(
                contextResult.Error!.Type, contextResult.Error.Title, contextResult.Error.Detail);
        }

        var (companyId, startUtc, endExclusive) = contextResult.Value;
        var now = DateTime.UtcNow;

        var jobsQuery = _dbContext.Jobs.AsNoTracking().Where(j => j.CompanyId == companyId);
        if (jobId.HasValue)
        {
            jobsQuery = jobsQuery.Where(j => j.Id == jobId.Value);
        }

        var jobStats = await jobsQuery
            .GroupBy(_ => 1)
            .Select(g => new
            {
                TotalJobs = g.Count(),
                ActiveJobs = g.Count(j =>
                    j.Status == JobStatus.Published
                    && j.ModerationStatus == JobModerationStatus.Normal
                    && (j.ApplicationDeadline == null || j.ApplicationDeadline > now)),
                DraftJobs = g.Count(j => j.Status == JobStatus.Draft),
                ClosedJobs = g.Count(j => j.Status == JobStatus.Closed)
            })
            .FirstOrDefaultAsync(cancellationToken);

        var appsQuery = BuildApplicationsQuery(companyId, startUtc, endExclusive, jobId);

        var statusCounts = await appsQuery
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CountStatus(ApplicationStatus s) => statusCounts.FirstOrDefault(x => x.Status == s)?.Count ?? 0;
        var totalApplicants = statusCounts.Sum(x => x.Count);

        var interviewsQuery = _dbContext.Interviews
            .AsNoTracking()
            .Where(i => i.Application.Job.CompanyId == companyId);
        if (jobId.HasValue)
        {
            interviewsQuery = interviewsQuery.Where(i => i.Application.JobId == jobId.Value);
        }
        if (startUtc.HasValue)
        {
            interviewsQuery = interviewsQuery.Where(i => i.CreatedAt >= startUtc.Value);
        }
        if (endExclusive.HasValue)
        {
            interviewsQuery = interviewsQuery.Where(i => i.CreatedAt < endExclusive.Value);
        }

        var interviewCounts = await interviewsQuery
            .GroupBy(i => i.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int InterviewCount(InterviewStatus s) => interviewCounts.FirstOrDefault(x => x.Status == s)?.Count ?? 0;
        var scheduledInterviews = InterviewCount(InterviewStatus.Scheduled);
        var completedInterviews = InterviewCount(InterviewStatus.Completed);
        var cancelledInterviews = InterviewCount(InterviewStatus.Cancelled);
        var noShowInterviews = InterviewCount(InterviewStatus.NoShow);

        var interviewDenominator = completedInterviews + cancelledInterviews + noShowInterviews;
        double? interviewCompletionRate = interviewDenominator == 0
            ? null
            : Math.Round((completedInterviews * 100.0) / interviewDenominator, 1);

        var offersQuery = _dbContext.Offers
            .AsNoTracking()
            .Where(o => o.Application.Job.CompanyId == companyId);
        if (jobId.HasValue)
        {
            offersQuery = offersQuery.Where(o => o.Application.JobId == jobId.Value);
        }
        if (startUtc.HasValue)
        {
            offersQuery = offersQuery.Where(o => o.IssuedAt >= startUtc.Value);
        }
        if (endExclusive.HasValue)
        {
            offersQuery = offersQuery.Where(o => o.IssuedAt < endExclusive.Value);
        }

        var offerCounts = await offersQuery
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var offersIssuedTotal = offerCounts.Sum(x => x.Count);
        var acceptedOffers = offerCounts.FirstOrDefault(x => x.Status == OfferStatus.Accepted)?.Count ?? 0;
        var declinedOffers = offerCounts.FirstOrDefault(x => x.Status == OfferStatus.Declined)?.Count ?? 0;
        var offerDenominator = acceptedOffers + declinedOffers;
        double? offerAcceptanceRate = offerDenominator == 0
            ? null
            : Math.Round((acceptedOffers * 100.0) / offerDenominator, 1);

        var shortlistDurations = await _dbContext.ApplicationStatusHistory
            .AsNoTracking()
            .Where(h =>
                h.NewStatus == ApplicationStatus.Shortlisted &&
                h.Application.Job.CompanyId == companyId &&
                (!jobId.HasValue || h.Application.JobId == jobId.Value) &&
                (!startUtc.HasValue || h.Application.AppliedAt >= startUtc.Value) &&
                (!endExclusive.HasValue || h.Application.AppliedAt < endExclusive.Value))
            .GroupBy(h => new { h.ApplicationId, h.Application.AppliedAt })
            .Select(g => new { g.Key.AppliedAt, FirstAt = g.Min(x => x.ChangedAt) })
            .ToListAsync(cancellationToken);

        double? avgTimeToShortlist = shortlistDurations.Count == 0
            ? null
            : Math.Round(shortlistDurations.Average(x => Math.Max(0, (x.FirstAt - x.AppliedAt).TotalDays)), 1);

        var hireDurations = await _dbContext.ApplicationStatusHistory
            .AsNoTracking()
            .Where(h =>
                h.NewStatus == ApplicationStatus.Hired &&
                h.Application.Job.CompanyId == companyId &&
                (!jobId.HasValue || h.Application.JobId == jobId.Value) &&
                (!startUtc.HasValue || h.Application.AppliedAt >= startUtc.Value) &&
                (!endExclusive.HasValue || h.Application.AppliedAt < endExclusive.Value))
            .GroupBy(h => new { h.ApplicationId, h.Application.AppliedAt })
            .Select(g => new { g.Key.AppliedAt, FirstAt = g.Min(x => x.ChangedAt) })
            .ToListAsync(cancellationToken);

        double? avgTimeToHire = hireDurations.Count == 0
            ? null
            : Math.Round(hireDurations.Average(x => Math.Max(0, (x.FirstAt - x.AppliedAt).TotalDays)), 1);

        var appIdsAndVersions = await appsQuery
            .Select(a => new { a.Id, a.Job.RequirementsVersion })
            .ToListAsync(cancellationToken);

        var appIds = appIdsAndVersions.Select(a => a.Id).ToList();
        var latestMatches = appIds.Count == 0
            ? []
            : await _dbContext.MatchResults
                .AsNoTracking()
                .Where(m => appIds.Contains(m.ApplicationId))
                .GroupBy(m => m.ApplicationId)
                .Select(g => g.OrderByDescending(m => m.CreatedAt).First())
                .ToListAsync(cancellationToken);

        var matchByAppId = latestMatches.ToDictionary(m => m.ApplicationId);
        int bucket0_39 = 0, bucket40_59 = 0, bucket60_79 = 0, bucket80_100 = 0;
        int scoredCount = 0, excludedCount = 0;

        foreach (var app in appIdsAndVersions)
        {
            if (!matchByAppId.TryGetValue(app.Id, out var m) ||
                !m.Score.HasValue ||
                m.JobRequirementsVersion != app.RequirementsVersion)
            {
                excludedCount++;
                continue;
            }

            scoredCount++;
            var score = m.Score.Value;
            if (score < 40) bucket0_39++;
            else if (score < 60) bucket40_59++;
            else if (score < 80) bucket60_79++;
            else bucket80_100++;
        }

        var distribution = new List<ScoreBucketDto>
        {
            new("0-39", bucket0_39),
            new("40-59", bucket40_59),
            new("60-79", bucket60_79),
            new("80-100", bucket80_100)
        };

        return Result<RecruiterAnalyticsDto>.Success(new RecruiterAnalyticsDto(
            jobStats?.TotalJobs ?? 0,
            jobStats?.ActiveJobs ?? 0,
            jobStats?.DraftJobs ?? 0,
            jobStats?.ClosedJobs ?? 0,
            totalApplicants,
            CountStatus(ApplicationStatus.Applied),
            CountStatus(ApplicationStatus.UnderReview),
            CountStatus(ApplicationStatus.Shortlisted),
            CountStatus(ApplicationStatus.InterviewScheduled),
            CountStatus(ApplicationStatus.InterviewCompleted),
            CountStatus(ApplicationStatus.OfferIssued),
            CountStatus(ApplicationStatus.Hired),
            CountStatus(ApplicationStatus.Rejected),
            CountStatus(ApplicationStatus.Withdrawn),
            scheduledInterviews,
            completedInterviews,
            offersIssuedTotal,
            acceptedOffers,
            interviewCompletionRate,
            "Completed / (Completed + Cancelled + No-Show)",
            offerAcceptanceRate,
            "Accepted / (Accepted + Declined)",
            avgTimeToShortlist,
            avgTimeToHire,
            distribution,
            scoredCount,
            excludedCount));
    }

    public async Task<Result<IReadOnlyList<TimeSeriesPointDto>>> GetApplicationsOverTimeAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        AnalyticsGroupBy groupBy,
        CancellationToken cancellationToken = default)
    {
        var contextResult = await ResolveRecruiterContextAsync(recruiterUserId, startDate, endDate, jobId, cancellationToken);
        if (!contextResult.IsSuccess || contextResult.Value is null)
        {
            return Result<IReadOnlyList<TimeSeriesPointDto>>.Failure(
                contextResult.Error!.Type, contextResult.Error.Title, contextResult.Error.Detail);
        }

        var (companyId, startUtc, endExclusive) = contextResult.Value;
        var appliedDates = await BuildApplicationsQuery(companyId, startUtc, endExclusive, jobId)
            .Select(a => a.AppliedAt)
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<TimeSeriesPointDto>>.Success(GroupTimestamps(appliedDates, groupBy));
    }

    public async Task<Result<RecruitmentFunnelDto>> GetFunnelAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        CancellationToken cancellationToken = default)
    {
        var contextResult = await ResolveRecruiterContextAsync(recruiterUserId, startDate, endDate, jobId, cancellationToken);
        if (!contextResult.IsSuccess || contextResult.Value is null)
        {
            return Result<RecruitmentFunnelDto>.Failure(
                contextResult.Error!.Type, contextResult.Error.Title, contextResult.Error.Detail);
        }

        var (companyId, startUtc, endExclusive) = contextResult.Value;

        var appsQuery = BuildApplicationsQuery(companyId, startUtc, endExclusive, jobId);
        var currentCounts = await appsQuery
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int Current(params ApplicationStatus[] statuses) =>
            currentCounts.Where(x => statuses.Contains(x.Status)).Sum(x => x.Count);

        var historyQuery = _dbContext.ApplicationStatusHistory
            .AsNoTracking()
            .Where(h =>
                h.Application.Job.CompanyId == companyId &&
                (!jobId.HasValue || h.Application.JobId == jobId.Value) &&
                (!startUtc.HasValue || h.Application.AppliedAt >= startUtc.Value) &&
                (!endExclusive.HasValue || h.Application.AppliedAt < endExclusive.Value));

        var reachedPairs = await historyQuery
            .Select(h => new { h.ApplicationId, h.NewStatus })
            .Distinct()
            .ToListAsync(cancellationToken);

        var totalApplied = currentCounts.Sum(x => x.Count);
        var histApplied = Math.Max(totalApplied, reachedPairs.Where(x => x.NewStatus == ApplicationStatus.Applied).Select(x => x.ApplicationId).Distinct().Count());
        var histUnderReview = reachedPairs.Where(x => x.NewStatus == ApplicationStatus.UnderReview).Select(x => x.ApplicationId).Distinct().Count();
        var histShortlisted = reachedPairs.Where(x => x.NewStatus == ApplicationStatus.Shortlisted).Select(x => x.ApplicationId).Distinct().Count();
        var histInterview = reachedPairs.Where(x => x.NewStatus is ApplicationStatus.InterviewScheduled or ApplicationStatus.InterviewCompleted).Select(x => x.ApplicationId).Distinct().Count();
        var histOffer = reachedPairs.Where(x => x.NewStatus == ApplicationStatus.OfferIssued).Select(x => x.ApplicationId).Distinct().Count();
        var histHired = reachedPairs.Where(x => x.NewStatus == ApplicationStatus.Hired).Select(x => x.ApplicationId).Distinct().Count();

        double? Conversion(int currentStageHist, int prevStageHist) =>
            prevStageHist == 0 ? null : Math.Round((currentStageHist * 100.0) / prevStageHist, 1);

        var stages = new List<RecruitmentFunnelStageDto>
        {
            new("Applied", histApplied, Current(ApplicationStatus.Applied), null),
            new("Under Review", histUnderReview, Current(ApplicationStatus.UnderReview), Conversion(histUnderReview, histApplied)),
            new("Shortlisted", histShortlisted, Current(ApplicationStatus.Shortlisted), Conversion(histShortlisted, histUnderReview)),
            new("Interview", histInterview, Current(ApplicationStatus.InterviewScheduled, ApplicationStatus.InterviewCompleted), Conversion(histInterview, histShortlisted)),
            new("Offer", histOffer, Current(ApplicationStatus.OfferIssued), Conversion(histOffer, histInterview)),
            new("Hired", histHired, Current(ApplicationStatus.Hired), Conversion(histHired, histOffer))
        };

        return Result<RecruitmentFunnelDto>.Success(new RecruitmentFunnelDto(
            stages,
            Current(ApplicationStatus.Rejected),
            Current(ApplicationStatus.Withdrawn)));
    }

    public async Task<Result<IReadOnlyList<JobPerformanceDto>>> GetJobPerformanceAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        CancellationToken cancellationToken = default)
    {
        var contextResult = await ResolveRecruiterContextAsync(recruiterUserId, startDate, endDate, null, cancellationToken);
        if (!contextResult.IsSuccess || contextResult.Value is null)
        {
            return Result<IReadOnlyList<JobPerformanceDto>>.Failure(
                contextResult.Error!.Type, contextResult.Error.Title, contextResult.Error.Detail);
        }

        var (companyId, startUtc, endExclusive) = contextResult.Value;

        var rows = await _dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.CompanyId == companyId)
            .OrderByDescending(j => j.CreatedAt)
            .Select(j => new JobPerformanceDto(
                j.Id,
                j.Title,
                j.Status,
                j.ModerationStatus,
                _dbContext.Applications.Count(a => a.JobId == j.Id && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                _dbContext.Applications.Count(a => a.JobId == j.Id && a.Status == ApplicationStatus.UnderReview && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                _dbContext.Applications.Count(a => a.JobId == j.Id && a.Status == ApplicationStatus.Shortlisted && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                _dbContext.Applications.Count(a => a.JobId == j.Id && (a.Status == ApplicationStatus.InterviewScheduled || a.Status == ApplicationStatus.InterviewCompleted) && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                _dbContext.Applications.Count(a => a.JobId == j.Id && a.Status == ApplicationStatus.OfferIssued && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                _dbContext.Applications.Count(a => a.JobId == j.Id && a.Status == ApplicationStatus.Hired && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                _dbContext.Applications.Count(a => a.JobId == j.Id && a.Status == ApplicationStatus.Rejected && (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value)),
                j.CreatedAt))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<JobPerformanceDto>>.Success(rows);
    }

    private async Task<Result<RecruiterAnalyticsContext>> ResolveRecruiterContextAsync(
        Guid recruiterUserId,
        DateTime? startDate,
        DateTime? endDate,
        Guid? jobId,
        CancellationToken cancellationToken)
    {
        if (startDate.HasValue && endDate.HasValue && startDate.Value.Date > endDate.Value.Date)
        {
            return Result<RecruiterAnalyticsContext>.Failure(
                ErrorType.Validation, "Invalid date range", "Start date must be on or before end date.");
        }

        var userResult = await _recruiterService.GetRecruiterUserAsync(recruiterUserId);
        if (!userResult.IsSuccess)
        {
            return Result<RecruiterAnalyticsContext>.Failure(
                userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(recruiterUserId, cancellationToken);
        if (!recruiter.CompanyId.HasValue)
        {
            return Result<RecruiterAnalyticsContext>.Failure(
                ErrorType.Forbidden, "Company onboarding required", "Complete company onboarding first.");
        }

        if (jobId.HasValue)
        {
            var ownsJob = await _dbContext.Jobs
                .AsNoTracking()
                .AnyAsync(j => j.Id == jobId.Value && j.CompanyId == recruiter.CompanyId.Value, cancellationToken);
            if (!ownsJob)
            {
                return Result<RecruiterAnalyticsContext>.Failure(
                    ErrorType.NotFound, "Job not found", "Job not found for your company.");
            }
        }

        DateTime? startUtc = startDate.HasValue ? DateTime.SpecifyKind(startDate.Value.Date, DateTimeKind.Utc) : null;
        DateTime? endExclusive = endDate.HasValue ? DateTime.SpecifyKind(endDate.Value.Date.AddDays(1), DateTimeKind.Utc) : null;

        return Result<RecruiterAnalyticsContext>.Success(new RecruiterAnalyticsContext(recruiter.CompanyId.Value, startUtc, endExclusive));
    }

    private IQueryable<JobApplication> BuildApplicationsQuery(
        Guid companyId,
        DateTime? startUtc,
        DateTime? endExclusive,
        Guid? jobId)
    {
        var query = _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.Job.CompanyId == companyId);

        if (jobId.HasValue)
        {
            query = query.Where(a => a.JobId == jobId.Value);
        }

        if (startUtc.HasValue)
        {
            query = query.Where(a => a.AppliedAt >= startUtc.Value);
        }

        if (endExclusive.HasValue)
        {
            query = query.Where(a => a.AppliedAt < endExclusive.Value);
        }

        return query;
    }

    internal static IReadOnlyList<TimeSeriesPointDto> GroupTimestamps(
        IEnumerable<DateTime> timestamps,
        AnalyticsGroupBy groupBy)
    {
        return timestamps
            .Select(ts =>
            {
                var utc = ts.Kind == DateTimeKind.Utc ? ts : ts.ToUniversalTime();
                return groupBy switch
                {
                    AnalyticsGroupBy.Month => new DateTime(utc.Year, utc.Month, 1, 0, 0, 0, DateTimeKind.Utc),
                    AnalyticsGroupBy.Week => StartOfWeekUtc(utc),
                    _ => new DateTime(utc.Year, utc.Month, utc.Day, 0, 0, 0, DateTimeKind.Utc)
                };
            })
            .GroupBy(d => d)
            .OrderBy(g => g.Key)
            .Select(g =>
            {
                var label = groupBy switch
                {
                    AnalyticsGroupBy.Month => g.Key.ToString("MMM yyyy", CultureInfo.InvariantCulture),
                    AnalyticsGroupBy.Week => $"Wk {g.Key:dd MMM}",
                    _ => g.Key.ToString("dd MMM", CultureInfo.InvariantCulture)
                };
                return new TimeSeriesPointDto(label, g.Key, g.Count());
            })
            .ToList();
    }

    private static DateTime StartOfWeekUtc(DateTime utc)
    {
        var diff = (7 + (utc.DayOfWeek - DayOfWeek.Monday)) % 7;
        return new DateTime(utc.Year, utc.Month, utc.Day, 0, 0, 0, DateTimeKind.Utc).AddDays(-diff);
    }
}

using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;
using TalentMatch.Infrastructure.Services;

namespace TalentMatch.Infrastructure.AI;

public sealed class MatchingService : IMatchingService, IJobRecommendationService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RecruiterService _recruiterService;

    public MatchingService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _recruiterService = new RecruiterService(dbContext, userManager);
    }

    public async Task<Result<MatchResultDto>> MatchApplicationAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<MatchResultDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var app = await _dbContext.Applications
            .AsSplitQuery()
            .Include(a => a.Job).ThenInclude(j => j.JobSkills).ThenInclude(js => js.Skill)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.Experiences)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.Projects)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<MatchResultDto>.Failure(ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var approvedParse = await _dbContext.ResumeParseResults
            .AsNoTracking()
            .Where(r => r.ResumeId == app.ResumeId && r.ApprovedAt != null)
            .OrderByDescending(r => r.ApprovedAt)
            .Select(r => r.ExtractedDataJson)
            .FirstOrDefaultAsync(cancellationToken);

        var matchResult = BuildMatchResult(app, approvedParse);
        _dbContext.MatchResults.Add(matchResult);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var candidateUser = await _userManager.FindByIdAsync(app.CandidateProfile.UserId.ToString());

        return Result<MatchResultDto>.Success(MapMatchDto(matchResult, app, candidateUser?.FullName ?? "Candidate"));
    }

    public async Task<Result<AiProcessingJobStatus>> QueueBulkJobMatchingAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<AiProcessingJobStatus>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var jobExists = await _dbContext.Jobs
            .AsNoTracking()
            .AnyAsync(j => j.Id == jobId && j.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (!jobExists)
        {
            return Result<AiProcessingJobStatus>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        var existingActive = await _dbContext.AiProcessingJobs
            .AsNoTracking()
            .FirstOrDefaultAsync(j =>
                j.JobId == jobId &&
                j.JobType == AiProcessingJobType.BulkJobMatching &&
                (j.Status == AiProcessingJobStatus.Pending || j.Status == AiProcessingJobStatus.Processing),
                cancellationToken);

        if (existingActive is not null)
        {
            return Result<AiProcessingJobStatus>.Success(existingActive.Status);
        }

        var aiJob = new AiProcessingJob
        {
            Id = Guid.NewGuid(),
            JobId = jobId,
            JobType = AiProcessingJobType.BulkJobMatching,
            Status = AiProcessingJobStatus.Pending,
            AttemptCount = 0,
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.AiProcessingJobs.Add(aiJob);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<AiProcessingJobStatus>.Success(aiJob.Status);
    }

    public async Task<Result<JobMatchingOverviewDto>> GetJobMatchingResultsAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<JobMatchingOverviewDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var job = await _dbContext.Jobs
            .AsNoTracking()
            .FirstOrDefaultAsync(j => j.Id == jobId && j.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (job is null)
        {
            return Result<JobMatchingOverviewDto>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        var latestBulkJob = await _dbContext.AiProcessingJobs
            .AsNoTracking()
            .Where(j => j.JobId == jobId && j.JobType == AiProcessingJobType.BulkJobMatching)
            .OrderByDescending(j => j.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        var rawMatches = await _dbContext.MatchResults
            .AsNoTracking()
            .Where(m => m.JobId == jobId)
            .OrderByDescending(m => m.CreatedAt)
            .Select(m => new
            {
                Match = m,
                CandidateUserId = m.Application.CandidateProfile.UserId,
                JobTitle = m.Job.Title,
                CurrentRequirementsVersion = m.Job.RequirementsVersion
            })
            .ToListAsync(cancellationToken);

        // Keep latest match per application
        var latestPerApp = rawMatches
            .GroupBy(x => x.Match.ApplicationId)
            .Select(g => g.First())
            .OrderByDescending(x => x.Match.Score ?? -1m)
            .ToList();

        var userIds = latestPerApp.Select(x => x.CandidateUserId).Distinct().ToList();
        var users = userIds.Count == 0
            ? new Dictionary<Guid, string>()
            : await _dbContext.Users
                .AsNoTracking()
                .Where(u => userIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.FullName, cancellationToken);

        var dtos = latestPerApp.Select(x =>
        {
            var name = users.TryGetValue(x.CandidateUserId, out var n) ? n : "Candidate";
            return MapMatchDto(x.Match, x.JobTitle, x.CurrentRequirementsVersion, name);
        }).ToList();

        return Result<JobMatchingOverviewDto>.Success(new JobMatchingOverviewDto(
            job.Id, job.Title, job.RequirementsVersion, latestBulkJob?.Status, dtos));
    }

    public async Task<Result<MatchResultDto>> GetApplicationMatchDetailsAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<MatchResultDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var app = await _dbContext.Applications
            .AsNoTracking()
            .Include(a => a.Job)
            .Include(a => a.CandidateProfile)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<MatchResultDto>.Failure(ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var latestMatch = await _dbContext.MatchResults
            .AsNoTracking()
            .Where(m => m.ApplicationId == applicationId)
            .OrderByDescending(m => m.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (latestMatch is null)
        {
            return Result<MatchResultDto>.Failure(ErrorType.NotFound, "Match analysis not found", "No match analysis has been run for this application yet.");
        }

        var candidateUser = await _userManager.FindByIdAsync(app.CandidateProfile.UserId.ToString());
        return Result<MatchResultDto>.Success(MapMatchDto(latestMatch, app, candidateUser?.FullName ?? "Candidate"));
    }

    public async Task ProcessBulkMatchingJobAsync(Guid aiJobId, CancellationToken cancellationToken = default)
    {
        var aiJob = await _dbContext.AiProcessingJobs.FirstOrDefaultAsync(j => j.Id == aiJobId, cancellationToken);
        if (aiJob is null || aiJob.JobId is null || aiJob.Status != AiProcessingJobStatus.Pending)
        {
            return;
        }

        aiJob.Status = AiProcessingJobStatus.Processing;
        aiJob.AttemptCount++;
        aiJob.StartedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);

        try
        {
            var apps = await _dbContext.Applications
                .AsNoTracking()
                .AsSplitQuery()
                .Where(a => a.JobId == aiJob.JobId.Value && a.Status != ApplicationStatus.Withdrawn)
                .Include(a => a.Job).ThenInclude(j => j.JobSkills).ThenInclude(js => js.Skill)
                .Include(a => a.CandidateProfile).ThenInclude(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
                .Include(a => a.CandidateProfile).ThenInclude(c => c.Experiences)
                .Include(a => a.CandidateProfile).ThenInclude(c => c.Projects)
                .Take(200)
                .ToListAsync(cancellationToken);

            // Batch-load latest approved parse results for all resumes in 1 query (eliminates N+1)
            var resumeIds = apps.Select(a => a.ResumeId).Distinct().ToList();
            var approvedParses = resumeIds.Count == 0
                ? new Dictionary<Guid, string>()
                : (await _dbContext.ResumeParseResults
                    .AsNoTracking()
                    .Where(r => resumeIds.Contains(r.ResumeId) && r.ApprovedAt != null)
                    .OrderByDescending(r => r.ApprovedAt)
                    .Select(r => new { r.ResumeId, r.ExtractedDataJson })
                    .ToListAsync(cancellationToken))
                    .GroupBy(r => r.ResumeId)
                    .ToDictionary(g => g.Key, g => g.First().ExtractedDataJson);

            foreach (var app in apps)
            {
                cancellationToken.ThrowIfCancellationRequested();
                approvedParses.TryGetValue(app.ResumeId, out var extractedJson);
                _dbContext.MatchResults.Add(BuildMatchResult(app, extractedJson));
            }

            aiJob.Status = AiProcessingJobStatus.Completed;
            aiJob.CompletedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (Exception)
        {
            aiJob.Status = AiProcessingJobStatus.Failed;
            aiJob.SafeErrorCode = "BULK_MATCHING_ERROR";
            aiJob.CompletedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task<Result<PagedResult<JobRecommendationDto>>> GetRecommendationsAsync(
        Guid userId,
        string? location,
        JobType? jobType,
        WorkMode? workMode,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive || !await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return Result<PagedResult<JobRecommendationDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var profile = await _dbContext.CandidateProfiles
            .AsNoTracking()
            .AsSplitQuery()
            .Include(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .Include(c => c.Experiences)
            .Include(c => c.Projects)
            .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);

        if (profile is null)
        {
            return Result<PagedResult<JobRecommendationDto>>.Success(new PagedResult<JobRecommendationDto>([], page, pageSize, 0));
        }

        var now = DateTime.UtcNow;
        var jobsQuery = _dbContext.Jobs
            .AsNoTracking()
            .Where(j =>
                j.Status == JobStatus.Published &&
                j.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now));

        if (!string.IsNullOrWhiteSpace(location))
        {
            var loc = location.Trim().ToLowerInvariant();
            jobsQuery = jobsQuery.Where(j => j.Location.ToLower().Contains(loc));
        }

        if (jobType.HasValue)
        {
            jobsQuery = jobsQuery.Where(j => j.JobType == jobType.Value);
        }

        if (workMode.HasValue)
        {
            jobsQuery = jobsQuery.Where(j => j.WorkMode == workMode.Value);
        }

        var eligibleJobs = await jobsQuery
            .AsSplitQuery()
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .OrderByDescending(j => j.PublishedAt)
            .Take(200)
            .ToListAsync(cancellationToken);

        var snapshot = BuildSnapshotFromProfile(profile, null);

        var scored = eligibleJobs.Select(job =>
        {
            var eval = DeterministicMatchingEngine.Evaluate(job, snapshot);
            var matchedAll = eval.MatchedRequiredSkills.Concat(eval.MatchedPreferredSkills).Distinct().ToList();
            return new JobRecommendationDto(
                job.Id,
                job.Title,
                job.CompanyId,
                job.Company.Name,
                job.Location,
                job.JobType,
                job.WorkMode,
                job.ExperienceLevel,
                eval.Score,
                eval.EvidenceCompleteness,
                matchedAll,
                eval.UnconfirmedRequiredSkills,
                eval.Explanation,
                job.PublishedAt);
        })
        .OrderByDescending(r => r.RelevanceScore ?? -1m)
        .ThenByDescending(r => r.PublishedAt)
        .ToList();

        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 50);
        var pagedItems = scored.Skip((safePage - 1) * safeSize).Take(safeSize).ToList();

        return Result<PagedResult<JobRecommendationDto>>.Success(
            new PagedResult<JobRecommendationDto>(pagedItems, safePage, safeSize, scored.Count));
    }

    private static MatchResult BuildMatchResult(
        JobApplication app,
        string? extractedDataJson)
    {
        ParsedResumeDataDto? parsedData = null;
        if (!string.IsNullOrWhiteSpace(extractedDataJson))
        {
            parsedData = JsonSerializer.Deserialize<ParsedResumeDataDto>(extractedDataJson, JsonOptions);
        }

        var snapshot = BuildSnapshotFromProfile(app.CandidateProfile, parsedData);
        var eval = DeterministicMatchingEngine.Evaluate(app.Job, snapshot);

        return new MatchResult
        {
            Id = Guid.NewGuid(),
            ApplicationId = app.Id,
            JobId = app.JobId,
            ResumeId = app.ResumeId,
            Score = eval.Score,
            ComponentScoresJson = JsonSerializer.Serialize(eval.ComponentScores, JsonOptions),
            MatchedSkillsJson = JsonSerializer.Serialize(new
            {
                required = eval.MatchedRequiredSkills,
                preferred = eval.MatchedPreferredSkills
            }, JsonOptions),
            UnconfirmedSkillsJson = JsonSerializer.Serialize(eval.UnconfirmedRequiredSkills, JsonOptions),
            EvidenceJson = JsonSerializer.Serialize(eval.EvidenceItems, JsonOptions),
            EvidenceCompleteness = eval.EvidenceCompleteness,
            Explanation = eval.Explanation,
            AlgorithmVersion = DeterministicMatchingEngine.CurrentAlgorithmVersion,
            JobRequirementsVersion = app.Job.RequirementsVersion,
            CreatedAt = DateTime.UtcNow
        };
    }

    private static CandidateEvidenceSnapshot BuildSnapshotFromProfile(
        CandidateProfile profile,
        ParsedResumeDataDto? approvedResumeData)
    {
        var skills = profile.CandidateSkills
            .Where(cs => cs.Skill is not null)
            .Select(cs => cs.Skill.Name)
            .ToList();
        if (approvedResumeData?.Skills is not null)
        {
            skills.AddRange(approvedResumeData.Skills.Where(s => !string.IsNullOrWhiteSpace(s)));
        }

        var totalMonths = 0;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        foreach (var exp in profile.Experiences)
        {
            var end = exp.EndDate ?? today;
            var months = ((end.Year - exp.StartDate.Year) * 12) + end.Month - exp.StartDate.Month;
            if (months > 0) totalMonths += months;
        }

        var keywords = new List<string>();
        keywords.AddRange(profile.Projects.Select(p => $"{p.Title} {p.Technologies} {p.Description}"));
        keywords.AddRange(profile.Experiences.Select(e => $"{e.JobTitle} {e.Description}"));

        return new CandidateEvidenceSnapshot(
            skills.Distinct(StringComparer.OrdinalIgnoreCase).ToList(),
            profile.ExperienceLevel,
            profile.Experiences.Count,
            profile.Projects.Count,
            totalMonths,
            keywords);
    }

    private async Task<Result<RecruiterProfile>> GetAuthorizedRecruiterAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var userResult = await _recruiterService.GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess)
        {
            return Result<RecruiterProfile>.Failure(
                userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        if (recruiter.CompanyId is null)
        {
            return Result<RecruiterProfile>.Failure(
                ErrorType.Forbidden, "Company onboarding required", "Complete company onboarding first.");
        }

        return Result<RecruiterProfile>.Success(recruiter);
    }

    private static MatchResultDto MapMatchDto(MatchResult m, JobApplication app, string candidateName)
    {
        var jobTitle = app.Job?.Title ?? m.Job?.Title ?? "Job";
        var currentRequirementsVersion = app.Job?.RequirementsVersion ?? m.Job?.RequirementsVersion ?? m.JobRequirementsVersion;
        return MapMatchDto(m, jobTitle, currentRequirementsVersion, candidateName);
    }

    private static MatchResultDto MapMatchDto(
        MatchResult m,
        string jobTitle,
        int currentRequirementsVersion,
        string candidateName)
    {
        var components = JsonSerializer.Deserialize<List<ComponentScoreDto>>(m.ComponentScoresJson, JsonOptions) ?? [];
        var unconfirmed = JsonSerializer.Deserialize<List<string>>(m.UnconfirmedSkillsJson, JsonOptions) ?? [];
        var evidence = JsonSerializer.Deserialize<List<string>>(m.EvidenceJson, JsonOptions) ?? [];

        var matchedRequired = new List<string>();
        var matchedPreferred = new List<string>();
        using (var doc = JsonDocument.Parse(m.MatchedSkillsJson))
        {
            if (doc.RootElement.TryGetProperty("required", out var req))
            {
                matchedRequired = req.EnumerateArray().Select(e => e.GetString() ?? "").Where(s => s != "").ToList();
            }
            if (doc.RootElement.TryGetProperty("preferred", out var pref))
            {
                matchedPreferred = pref.EnumerateArray().Select(e => e.GetString() ?? "").Where(s => s != "").ToList();
            }
        }

        return new MatchResultDto(
            m.Id,
            m.ApplicationId,
            m.JobId,
            m.ResumeId,
            candidateName,
            jobTitle,
            m.Score,
            m.EvidenceCompleteness,
            components,
            matchedRequired,
            unconfirmed,
            matchedPreferred,
            evidence,
            m.Explanation,
            m.AlgorithmVersion,
            m.JobRequirementsVersion,
            currentRequirementsVersion,
            m.JobRequirementsVersion != currentRequirementsVersion,
            m.CreatedAt);
    }
}

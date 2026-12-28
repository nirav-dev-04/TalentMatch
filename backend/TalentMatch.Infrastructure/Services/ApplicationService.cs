using System.Collections.Concurrent;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Common;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class ApplicationService : IApplicationService
{
    private static readonly ConcurrentDictionary<string, SemaphoreSlim> ApplyLocks = new();
    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IFileStorageService _fileStorageService;
    private readonly RecruiterService _recruiterService;

    public ApplicationService(
        AppDbContext dbContext,
        UserManager<ApplicationUser> userManager,
        IFileStorageService fileStorageService)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _fileStorageService = fileStorageService;
        _recruiterService = new RecruiterService(dbContext, userManager);
    }

    public async Task<Result<CandidateApplicationDetailsDto>> ApplyAsync(
        Guid userId,
        Guid jobId,
        ApplyJobDto dto,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var resume = await _dbContext.Resumes
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == dto.ResumeId && r.CandidateProfileId == candidateProfile.Id, cancellationToken);

        if (resume is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Resume not found", "Selected resume was not found on your profile.");
        }

        var lockKey = $"{candidateProfile.Id}:{jobId}";
        var gate = ApplyLocks.GetOrAdd(lockKey, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            await using var transaction = _dbContext.Database.IsRelational()
                ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
                : null;

            var now = DateTime.UtcNow;
            var job = await _dbContext.Jobs
                .AsNoTracking()
                .Include(j => j.Company)
                .FirstOrDefaultAsync(j => j.Id == jobId, cancellationToken);

            if (job is null)
            {
                return Result<CandidateApplicationDetailsDto>.Failure(ErrorType.NotFound, "Job not found", "Job does not exist.");
            }

            if (job.Status != JobStatus.Published
                || job.ModerationStatus != JobModerationStatus.Normal
                || job.Company.VerificationStatus != CompanyVerificationStatus.Verified)
            {
                return Result<CandidateApplicationDetailsDto>.Failure(
                    ErrorType.Validation, "Job unavailable", "This job is not currently accepting applications.");
            }

            if (job.ApplicationDeadline.HasValue && job.ApplicationDeadline.Value <= now)
            {
                return Result<CandidateApplicationDetailsDto>.Failure(
                    ErrorType.Validation, "Deadline passed", "The application deadline for this job has passed.");
            }

            var existingApp = await _dbContext.Applications
                .FirstOrDefaultAsync(a => a.CandidateProfileId == candidateProfile.Id && a.JobId == jobId, cancellationToken);

            if (existingApp is not null && existingApp.Status != ApplicationStatus.Withdrawn)
            {
                return Result<CandidateApplicationDetailsDto>.Failure(
                    ErrorType.Conflict, "Already applied", "You have already applied for this job.");
            }

            JobApplication targetApp;
            if (existingApp is not null)
            {
                existingApp.ResumeId = resume.Id;
                if (!string.IsNullOrWhiteSpace(dto.CoverLetter))
                {
                    existingApp.CoverLetter = dto.CoverLetter.Trim();
                }
                existingApp.Status = ApplicationStatus.Applied;
                existingApp.WithdrawnAt = null;
                existingApp.UpdatedAt = now;
                existingApp.ConcurrencyStamp = Guid.NewGuid();
                targetApp = existingApp;

                _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
                {
                    Id = Guid.NewGuid(),
                    ApplicationId = existingApp.Id,
                    PreviousStatus = ApplicationStatus.Withdrawn,
                    NewStatus = ApplicationStatus.Applied,
                    ChangedByUserId = userId,
                    ChangedAt = now,
                    PublicMessage = "Candidate reapplied for this position."
                });
            }
            else
            {
                var application = new JobApplication
                {
                    Id = Guid.NewGuid(),
                    CandidateProfileId = candidateProfile.Id,
                    JobId = jobId,
                    ResumeId = resume.Id,
                    CoverLetter = string.IsNullOrWhiteSpace(dto.CoverLetter) ? null : dto.CoverLetter.Trim(),
                    Status = ApplicationStatus.Applied,
                    AppliedAt = now,
                    CreatedAt = now,
                    ConcurrencyStamp = Guid.NewGuid()
                };

                var initialHistory = new ApplicationStatusHistory
                {
                    Id = Guid.NewGuid(),
                    ApplicationId = application.Id,
                    PreviousStatus = null,
                    NewStatus = ApplicationStatus.Applied,
                    ChangedByUserId = userId,
                    ChangedAt = now,
                    PublicMessage = "Application submitted."
                };

                _dbContext.Applications.Add(application);
                _dbContext.ApplicationStatusHistory.Add(initialHistory);
                targetApp = application;
            }

            var recruiterUserId = await _dbContext.RecruiterProfiles
                .AsNoTracking()
                .Where(r => r.Id == job.CreatedByRecruiterId)
                .Select(r => r.UserId)
                .FirstOrDefaultAsync(cancellationToken);

            if (recruiterUserId != Guid.Empty)
            {
                var isReapply = existingApp is not null;
                _dbContext.Notifications.Add(new Notification
                {
                    Id = Guid.NewGuid(),
                    UserId = recruiterUserId,
                    Type = NotificationType.ApplicationSubmitted,
                    Title = isReapply ? "Candidate Reapplied" : "New Application Received",
                    Message = isReapply
                        ? $"A candidate reapplied for {job.Title}."
                        : $"A new application was submitted for {job.Title}.",
                    RelatedEntityType = "Application",
                    RelatedEntityId = targetApp.Id,
                    DeduplicationKey = isReapply
                        ? $"app-reapplied-{targetApp.Id}-{targetApp.ConcurrencyStamp}"
                        : $"app-submitted-{targetApp.Id}",
                    CreatedAt = now
                });
            }

            try
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
                if (transaction is not null)
                {
                    await transaction.CommitAsync(cancellationToken);
                }
            }
            catch (DbUpdateException)
            {
                return Result<CandidateApplicationDetailsDto>.Failure(
                    ErrorType.Conflict, "Already applied", "You have already applied for this job.");
            }

            return await GetCandidateApplicationByIdAsync(userId, targetApp.Id, cancellationToken);
        }
        finally
        {
            gate.Release();
        }
    }

    public async Task<Result<PagedResult<CandidateApplicationSummaryDto>>> GetCandidateApplicationsAsync(
        Guid userId,
        string? search,
        ApplicationStatus? status,
        string? sortBy,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<PagedResult<CandidateApplicationSummaryDto>>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 50);

        var query = _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.CandidateProfileId == candidateProfile.Id);

        if (status.HasValue)
        {
            query = query.Where(a => a.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(a =>
                a.Job.Title.ToLower().Contains(term) ||
                a.Job.Company.Name.ToLower().Contains(term));
        }

        query = sortBy?.ToLowerInvariant() switch
        {
            "oldest" => query.OrderBy(a => a.AppliedAt),
            _ => query.OrderByDescending(a => a.AppliedAt)
        };

        var now = DateTime.UtcNow;
        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .Select(a => new CandidateApplicationSummaryDto(
                a.Id,
                a.JobId,
                a.Job.Title,
                a.Job.CompanyId,
                a.Job.Company.Name,
                a.Job.Location,
                a.Job.JobType,
                a.Job.WorkMode,
                a.ResumeId,
                a.Resume.OriginalFileName,
                a.Status,
                a.AppliedAt,
                a.WithdrawnAt,
                a.Status == ApplicationStatus.Withdrawn &&
                a.Job.Status == JobStatus.Published &&
                a.Job.ModerationStatus == JobModerationStatus.Normal &&
                a.Job.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (a.Job.ApplicationDeadline == null || a.Job.ApplicationDeadline > now)))
            .ToListAsync(cancellationToken);

        return Result<PagedResult<CandidateApplicationSummaryDto>>.Success(
            new PagedResult<CandidateApplicationSummaryDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<CandidateApplicationDetailsDto>> GetCandidateApplicationByIdAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var app = await _dbContext.Applications
            .AsNoTracking()
            .AsSplitQuery()
            .Include(a => a.Job).ThenInclude(j => j.Company)
            .Include(a => a.Resume)
            .Include(a => a.StatusHistory)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.CandidateProfileId == candidateProfile.Id, cancellationToken);

        if (app is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found.");
        }

        return Result<CandidateApplicationDetailsDto>.Success(MapCandidateDetails(app));
    }

    public async Task<Result<IReadOnlyList<CandidateStatusHistoryDto>>> GetCandidateApplicationHistoryAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<IReadOnlyList<CandidateStatusHistoryDto>>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var ownsApp = await _dbContext.Applications
            .AsNoTracking()
            .AnyAsync(a => a.Id == applicationId && a.CandidateProfileId == candidateProfile.Id, cancellationToken);

        if (!ownsApp)
        {
            return Result<IReadOnlyList<CandidateStatusHistoryDto>>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found.");
        }

        var history = await _dbContext.ApplicationStatusHistory
            .AsNoTracking()
            .Where(h => h.ApplicationId == applicationId)
            .OrderBy(h => h.ChangedAt)
            .Select(h => new CandidateStatusHistoryDto(
                h.Id, h.PreviousStatus, h.NewStatus, h.ChangedAt, h.PublicMessage))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<CandidateStatusHistoryDto>>.Success(history);
    }

    public async Task<Result<CandidateApplicationDetailsDto>> ReapplyAsync(
        Guid userId,
        Guid applicationId,
        ReapplyDto? dto = null,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var app = await _dbContext.Applications
            .Include(a => a.Job).ThenInclude(j => j.Company)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.CandidateProfileId == candidateProfile.Id, cancellationToken);

        if (app is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found.");
        }

        if (!ApplicationStatusTransitions.CanCandidateReapply(app.Status))
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Validation,
                "Cannot reapply",
                $"Only withdrawn applications can be reapplied (current status: {app.Status}).");
        }

        var now = DateTime.UtcNow;
        if (app.Job.Status != JobStatus.Published
            || app.Job.ModerationStatus != JobModerationStatus.Normal
            || app.Job.Company.VerificationStatus != CompanyVerificationStatus.Verified)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Validation, "Job unavailable", "This job is not currently accepting applications.");
        }

        if (app.Job.ApplicationDeadline.HasValue && app.Job.ApplicationDeadline.Value <= now)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Validation, "Deadline passed", "The application deadline for this job has passed.");
        }

        var targetResumeId = dto?.ResumeId ?? app.ResumeId;
        var resume = await _dbContext.Resumes
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == targetResumeId && r.CandidateProfileId == candidateProfile.Id, cancellationToken);

        if (resume is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Resume not found", "Selected resume was not found on your profile.");
        }

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        app.ResumeId = resume.Id;
        if (dto is not null && !string.IsNullOrWhiteSpace(dto.CoverLetter))
        {
            app.CoverLetter = dto.CoverLetter.Trim();
        }
        app.Status = ApplicationStatus.Applied;
        app.WithdrawnAt = null;
        app.UpdatedAt = now;
        app.ConcurrencyStamp = Guid.NewGuid();

        _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
        {
            Id = Guid.NewGuid(),
            ApplicationId = app.Id,
            PreviousStatus = ApplicationStatus.Withdrawn,
            NewStatus = ApplicationStatus.Applied,
            ChangedByUserId = userId,
            ChangedAt = now,
            PublicMessage = "Candidate reapplied for this position."
        });

        var recruiterUserId = await _dbContext.RecruiterProfiles
            .AsNoTracking()
            .Where(r => r.Id == app.Job.CreatedByRecruiterId)
            .Select(r => r.UserId)
            .FirstOrDefaultAsync(cancellationToken);

        if (recruiterUserId != Guid.Empty)
        {
            _dbContext.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = recruiterUserId,
                Type = NotificationType.ApplicationSubmitted,
                Title = "Candidate Reapplied",
                Message = $"A candidate reapplied for {app.Job.Title}.",
                RelatedEntityType = "Application",
                RelatedEntityId = app.Id,
                DeduplicationKey = $"app-reapplied-{app.Id}-{app.ConcurrencyStamp}",
                CreatedAt = now
            });
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return await GetCandidateApplicationByIdAsync(userId, app.Id, cancellationToken);
    }

    public async Task<Result<CandidateApplicationDetailsDto>> WithdrawAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var app = await _dbContext.Applications
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.CandidateProfileId == candidateProfile.Id, cancellationToken);

        if (app is null)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found.");
        }

        if (!ApplicationStatusTransitions.CanCandidateWithdraw(app.Status))
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Validation,
                "Cannot withdraw",
                $"Applications in {app.Status} status cannot be withdrawn.");
        }

        var now = DateTime.UtcNow;
        var previousStatus = app.Status;

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        app.Status = ApplicationStatus.Withdrawn;
        app.WithdrawnAt = now;
        app.UpdatedAt = now;
        app.ConcurrencyStamp = Guid.NewGuid();

        _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
        {
            Id = Guid.NewGuid(),
            ApplicationId = app.Id,
            PreviousStatus = previousStatus,
            NewStatus = ApplicationStatus.Withdrawn,
            ChangedByUserId = userId,
            ChangedAt = now,
            PublicMessage = "Application withdrawn by candidate."
        });

        var activeInterviews = await _dbContext.Interviews
            .Where(i => i.ApplicationId == app.Id && i.Status == InterviewStatus.Scheduled)
            .ToListAsync(cancellationToken);

        foreach (var interview in activeInterviews)
        {
            interview.Status = InterviewStatus.Cancelled;
            interview.CancellationReason = "Application withdrawn by candidate.";
            interview.UpdatedAt = now;
            interview.ConcurrencyStamp = Guid.NewGuid();
        }

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
            if (transaction is not null)
            {
                await transaction.CommitAsync(cancellationToken);
            }
        }
        catch (DbUpdateConcurrencyException)
        {
            return Result<CandidateApplicationDetailsDto>.Failure(
                ErrorType.Conflict, "Concurrent update", "Application status was modified concurrently. Please refresh.");
        }

        return await GetCandidateApplicationByIdAsync(userId, app.Id, cancellationToken);
    }

    public async Task<Result<CandidateDashboardSummaryDto>> GetCandidateDashboardSummaryAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var candidateProfile = await GetAuthorizedCandidateProfileAsync(userId, cancellationToken);
        if (candidateProfile is null)
        {
            return Result<CandidateDashboardSummaryDto>.Failure(
                ErrorType.Forbidden, "Forbidden", "Active Candidate account is required.");
        }

        var counts = await _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.CandidateProfileId == candidateProfile.Id)
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CountOf(ApplicationStatus s) => counts.FirstOrDefault(c => c.Status == s)?.Count ?? 0;

        var recent = await _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.CandidateProfileId == candidateProfile.Id)
            .OrderByDescending(a => a.AppliedAt)
            .Take(5)
            .Select(a => new CandidateApplicationSummaryDto(
                a.Id,
                a.JobId,
                a.Job.Title,
                a.Job.CompanyId,
                a.Job.Company.Name,
                a.Job.Location,
                a.Job.JobType,
                a.Job.WorkMode,
                a.ResumeId,
                a.Resume.OriginalFileName,
                a.Status,
                a.AppliedAt,
                a.WithdrawnAt))
            .ToListAsync(cancellationToken);

        var upcomingInterviews = await _dbContext.Interviews
            .AsNoTracking()
            .CountAsync(i => i.Application.CandidateProfileId == candidateProfile.Id &&
                             i.Status == InterviewStatus.Scheduled &&
                             i.ScheduledEndAt >= DateTime.UtcNow, cancellationToken);

        var completedInterviews = await _dbContext.Interviews
            .AsNoTracking()
            .CountAsync(i => i.Application.CandidateProfileId == candidateProfile.Id &&
                             i.Status == InterviewStatus.Completed, cancellationToken);

        var receivedOffers = await _dbContext.Offers
            .AsNoTracking()
            .CountAsync(o => o.Application.CandidateProfileId == candidateProfile.Id, cancellationToken);

        return Result<CandidateDashboardSummaryDto>.Success(new CandidateDashboardSummaryDto(
            counts.Sum(c => c.Count),
            CountOf(ApplicationStatus.UnderReview),
            CountOf(ApplicationStatus.Shortlisted),
            CountOf(ApplicationStatus.Rejected),
            recent,
            upcomingInterviews,
            completedInterviews,
            receivedOffers));
    }

    public async Task<Result<PagedResult<RecruiterApplicantSummaryDto>>> GetRecruiterApplicationsAsync(
        Guid userId,
        Guid? jobId,
        string? search,
        ApplicationStatus? status,
        string? skill,
        string? sortBy,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<PagedResult<RecruiterApplicantSummaryDto>>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var companyId = recruiterResult.Value.CompanyId!.Value;
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 50);

        var query = _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.Job.CompanyId == companyId);

        if (jobId.HasValue)
        {
            query = query.Where(a => a.JobId == jobId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(a => a.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(skill))
        {
            var normalizedSkill = SkillNormalizer.Normalize(skill);
            query = query.Where(a =>
                a.CandidateProfile.CandidateSkills.Any(cs => cs.Skill.NormalizedName == normalizedSkill));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(a =>
                _dbContext.Users.Any(u =>
                    u.Id == a.CandidateProfile.UserId &&
                    (u.FullName.ToLower().Contains(term) || (u.Email != null && u.Email.ToLower().Contains(term)))) ||
                (a.CandidateProfile.ProfessionalHeadline != null && a.CandidateProfile.ProfessionalHeadline.ToLower().Contains(term)) ||
                (a.CandidateProfile.Location != null && a.CandidateProfile.Location.ToLower().Contains(term)) ||
                a.Job.Title.ToLower().Contains(term));
        }

        query = sortBy?.ToLowerInvariant() switch
        {
            "oldest" => query.OrderBy(a => a.AppliedAt),
            _ => query.OrderByDescending(a => a.AppliedAt)
        };

        var total = await query.CountAsync(cancellationToken);
        var apps = await query
            .AsSplitQuery()
            .Include(a => a.Job)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync(cancellationToken);

        var userIds = apps.Select(a => a.CandidateProfile.UserId).Distinct().ToList();
        var users = await _dbContext.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var items = apps.Select(a =>
        {
            users.TryGetValue(a.CandidateProfile.UserId, out var u);
            return MapApplicantSummary(a, u);
        }).ToList();

        return Result<PagedResult<RecruiterApplicantSummaryDto>>.Success(
            new PagedResult<RecruiterApplicantSummaryDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<RecruiterApplicationDetailsDto>> GetRecruiterApplicationByIdAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var app = await _dbContext.Applications
            .AsNoTracking()
            .AsSplitQuery()
            .Include(a => a.Job)
            .Include(a => a.Resume)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.Educations)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.Experiences)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.Projects)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.Certifications)
            .Include(a => a.StatusHistory)
            .Include(a => a.RecruiterNotes)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var candidateUser = await _userManager.FindByIdAsync(app.CandidateProfile.UserId.ToString());
        var noteRecruiterIds = app.RecruiterNotes.Select(n => n.RecruiterProfileId).Distinct().ToList();
        var noteAuthors = await _dbContext.RecruiterProfiles
            .AsNoTracking()
            .Where(r => noteRecruiterIds.Contains(r.Id))
            .Join(_dbContext.Users.AsNoTracking(), r => r.UserId, u => u.Id, (r, u) => new { r.Id, u.FullName })
            .ToDictionaryAsync(x => x.Id, x => x.FullName, cancellationToken);

        return Result<RecruiterApplicationDetailsDto>.Success(
            MapRecruiterDetails(app, candidateUser, recruiter.Id, noteAuthors));
    }

    public async Task<Result<RecruiterApplicationDetailsDto>> UpdateStatusAsync(
        Guid userId,
        Guid applicationId,
        UpdateApplicationStatusDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        if (recruiter.Company!.VerificationStatus == CompanyVerificationStatus.Suspended)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                ErrorType.Forbidden, "Company suspended", "Suspended companies cannot update application statuses.");
        }

        var app = await _dbContext.Applications
            .Include(a => a.Job)
            .Include(a => a.CandidateProfile)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        if (dto.ExpectedConcurrencyStamp.HasValue && dto.ExpectedConcurrencyStamp.Value != app.ConcurrencyStamp)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                ErrorType.Conflict, "Concurrent update", "Application status was modified by another request. Please refresh.");
        }

        if (!ApplicationStatusTransitions.CanRecruiterTransition(app.Status, dto.NewStatus))
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                ErrorType.Validation,
                "Invalid status transition",
                $"Transition from {app.Status} to {dto.NewStatus} is not permitted.");
        }

        var now = DateTime.UtcNow;
        var previousStatus = app.Status;

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        app.Status = dto.NewStatus;
        app.UpdatedAt = now;
        app.ConcurrencyStamp = Guid.NewGuid();

        _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
        {
            Id = Guid.NewGuid(),
            ApplicationId = app.Id,
            PreviousStatus = previousStatus,
            NewStatus = dto.NewStatus,
            ChangedByUserId = userId,
            ChangedAt = now,
            PublicMessage = string.IsNullOrWhiteSpace(dto.PublicMessage) ? null : dto.PublicMessage.Trim(),
            PrivateReason = string.IsNullOrWhiteSpace(dto.PrivateReason) ? null : dto.PrivateReason.Trim()
        });

        if (dto.NewStatus == ApplicationStatus.Rejected)
        {
            var activeInterviews = await _dbContext.Interviews
                .Where(i => i.ApplicationId == app.Id && i.Status == InterviewStatus.Scheduled)
                .ToListAsync(cancellationToken);

            foreach (var interview in activeInterviews)
            {
                interview.Status = InterviewStatus.Cancelled;
                interview.CancellationReason = "Application rejected.";
                interview.UpdatedAt = now;
                interview.ConcurrencyStamp = Guid.NewGuid();
            }
        }

        _dbContext.Notifications.Add(new Notification
        {
            Id = Guid.NewGuid(),
            UserId = app.CandidateProfile.UserId,
            Type = dto.NewStatus == ApplicationStatus.Shortlisted
                ? NotificationType.CandidateShortlisted
                : NotificationType.ApplicationStatusChanged,
            Title = dto.NewStatus == ApplicationStatus.Shortlisted ? "Application Shortlisted" : "Application Status Updated",
            Message = $"Your application for {app.Job.Title} is now {dto.NewStatus}.",
            RelatedEntityType = "Application",
            RelatedEntityId = app.Id,
            CreatedAt = now
        });

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
            if (transaction is not null)
            {
                await transaction.CommitAsync(cancellationToken);
            }
        }
        catch (DbUpdateConcurrencyException)
        {
            return Result<RecruiterApplicationDetailsDto>.Failure(
                ErrorType.Conflict, "Concurrent update", "Application status was modified concurrently. Please refresh.");
        }

        return await GetRecruiterApplicationByIdAsync(userId, app.Id, cancellationToken);
    }

    public async Task<Result<ResumeFileResult>> GetSubmittedResumeFileAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<ResumeFileResult>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var app = await _dbContext.Applications
            .AsNoTracking()
            .Include(a => a.Job)
            .Include(a => a.Resume)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<ResumeFileResult>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var stream = await _fileStorageService.OpenReadAsync(app.Resume.StoragePath, cancellationToken);
        if (stream is null)
        {
            return Result<ResumeFileResult>.Failure(
                ErrorType.NotFound, "Resume file missing", "Submitted resume file could not be located.");
        }

        return Result<ResumeFileResult>.Success(
            new ResumeFileResult(stream, app.Resume.OriginalFileName, app.Resume.ContentType));
    }

    public async Task<Result<IReadOnlyList<RecruiterNoteDto>>> GetNotesAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<IReadOnlyList<RecruiterNoteDto>>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var ownsApp = await _dbContext.Applications
            .AsNoTracking()
            .AnyAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (!ownsApp)
        {
            return Result<IReadOnlyList<RecruiterNoteDto>>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var notes = await _dbContext.RecruiterNotes
            .AsNoTracking()
            .Where(n => n.ApplicationId == applicationId)
            .OrderByDescending(n => n.CreatedAt)
            .Join(
                _dbContext.RecruiterProfiles.AsNoTracking()
                    .Join(_dbContext.Users.AsNoTracking(), r => r.UserId, u => u.Id, (r, u) => new { r.Id, u.FullName }),
                n => n.RecruiterProfileId,
                a => a.Id,
                (n, a) => new RecruiterNoteDto(
                    n.Id, n.ApplicationId, n.RecruiterProfileId, a.FullName, n.Content,
                    n.RecruiterProfileId == recruiter.Id, n.CreatedAt, n.UpdatedAt))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<RecruiterNoteDto>>.Success(notes);
    }

    public async Task<Result<RecruiterNoteDto>> AddNoteAsync(
        Guid userId,
        Guid applicationId,
        UpsertRecruiterNoteDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterNoteDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var ownsApp = await _dbContext.Applications
            .AsNoTracking()
            .AnyAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (!ownsApp)
        {
            return Result<RecruiterNoteDto>.Failure(
                ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var note = new RecruiterNote
        {
            Id = Guid.NewGuid(),
            ApplicationId = applicationId,
            RecruiterProfileId = recruiter.Id,
            Content = dto.Content.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.RecruiterNotes.Add(note);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var author = await _userManager.FindByIdAsync(userId.ToString());
        return Result<RecruiterNoteDto>.Success(new RecruiterNoteDto(
            note.Id, note.ApplicationId, note.RecruiterProfileId, author?.FullName ?? "Recruiter",
            note.Content, true, note.CreatedAt, note.UpdatedAt));
    }

    public async Task<Result<RecruiterNoteDto>> UpdateNoteAsync(
        Guid userId,
        Guid applicationId,
        Guid noteId,
        UpsertRecruiterNoteDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterNoteDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var note = await _dbContext.RecruiterNotes
            .Include(n => n.Application).ThenInclude(a => a.Job)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.ApplicationId == applicationId && n.Application.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (note is null)
        {
            return Result<RecruiterNoteDto>.Failure(ErrorType.NotFound, "Note not found", "Note not found.");
        }

        if (note.RecruiterProfileId != recruiter.Id)
        {
            return Result<RecruiterNoteDto>.Failure(ErrorType.Forbidden, "Forbidden", "You can only edit your own notes.");
        }

        note.Content = dto.Content.Trim();
        note.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);

        var author = await _userManager.FindByIdAsync(userId.ToString());
        return Result<RecruiterNoteDto>.Success(new RecruiterNoteDto(
            note.Id, note.ApplicationId, note.RecruiterProfileId, author?.FullName ?? "Recruiter",
            note.Content, true, note.CreatedAt, note.UpdatedAt));
    }

    public async Task<Result<bool>> DeleteNoteAsync(
        Guid userId,
        Guid applicationId,
        Guid noteId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<bool>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var note = await _dbContext.RecruiterNotes
            .Include(n => n.Application).ThenInclude(a => a.Job)
            .FirstOrDefaultAsync(n => n.Id == noteId && n.ApplicationId == applicationId && n.Application.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (note is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Note not found", "Note not found.");
        }

        if (note.RecruiterProfileId != recruiter.Id)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "You can only delete your own notes.");
        }

        _dbContext.RecruiterNotes.Remove(note);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public async Task<Result<RecruiterPipelineDto>> GetPipelineAsync(
        Guid userId,
        Guid? jobId,
        ApplicationStatus? status,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterPipelineDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var companyId = recruiterResult.Value.CompanyId!.Value;
        var query = _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.Job.CompanyId == companyId);

        if (jobId.HasValue)
        {
            query = query.Where(a => a.JobId == jobId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(a => a.Status == status.Value);
        }

        var apps = await query
            .Include(a => a.Job)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .OrderByDescending(a => a.AppliedAt)
            .ToListAsync(cancellationToken);

        var userIds = apps.Select(a => a.CandidateProfile.UserId).Distinct().ToList();
        var users = await _dbContext.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var summaries = apps.Select(a =>
        {
            users.TryGetValue(a.CandidateProfile.UserId, out var u);
            return MapApplicantSummary(a, u);
        }).ToList();

        var orderedStages = new[]
        {
            ApplicationStatus.Applied,
            ApplicationStatus.UnderReview,
            ApplicationStatus.Shortlisted,
            ApplicationStatus.InterviewScheduled,
            ApplicationStatus.OfferIssued,
            ApplicationStatus.Hired,
            ApplicationStatus.Rejected,
            ApplicationStatus.Withdrawn
        };

        var stages = orderedStages.Select(stage =>
        {
            var stageItems = stage == ApplicationStatus.InterviewScheduled
                ? summaries.Where(s => s.Status is ApplicationStatus.InterviewScheduled or ApplicationStatus.InterviewCompleted).ToList()
                : summaries.Where(s => s.Status == stage).ToList();

            return new PipelineStageGroupDto(stage, stageItems.Count, stageItems);
        }).ToList();

        return Result<RecruiterPipelineDto>.Success(new RecruiterPipelineDto(jobId, summaries.Count, stages));
    }

    private async Task<CandidateProfile?> GetAuthorizedCandidateProfileAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive || !await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return null;
        }

        var profile = await _dbContext.CandidateProfiles
            .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);

        if (profile is null)
        {
            profile = new CandidateProfile
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                CreatedAt = DateTime.UtcNow
            };
            _dbContext.CandidateProfiles.Add(profile);
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        return profile;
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
        if (recruiter.CompanyId is null || recruiter.Company is null)
        {
            return Result<RecruiterProfile>.Failure(
                ErrorType.Forbidden, "Company onboarding required", "Complete company onboarding before managing applicants.");
        }

        return Result<RecruiterProfile>.Success(recruiter);
    }

    private static CandidateApplicationDetailsDto MapCandidateDetails(JobApplication a) =>
        new(
            a.Id,
            a.JobId,
            a.Job.Title,
            a.Job.CompanyId,
            a.Job.Company.Name,
            a.Job.Location,
            a.Job.JobType,
            a.Job.WorkMode,
            a.ResumeId,
            a.Resume.OriginalFileName,
            a.CoverLetter,
            a.Status,
            ApplicationStatusTransitions.CanCandidateWithdraw(a.Status),
            a.AppliedAt,
            a.UpdatedAt,
            a.WithdrawnAt,
            a.StatusHistory.OrderBy(h => h.ChangedAt)
                .Select(h => new CandidateStatusHistoryDto(h.Id, h.PreviousStatus, h.NewStatus, h.ChangedAt, h.PublicMessage))
                .ToList(),
            a.Status == ApplicationStatus.Withdrawn &&
            a.Job.Status == JobStatus.Published &&
            a.Job.ModerationStatus == JobModerationStatus.Normal &&
            a.Job.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
            (a.Job.ApplicationDeadline == null || a.Job.ApplicationDeadline > DateTime.UtcNow));

    internal static RecruiterApplicantSummaryDto MapApplicantSummary(JobApplication a, ApplicationUser? user) =>
        new(
            a.Id,
            a.JobId,
            a.Job.Title,
            a.CandidateProfileId,
            user?.FullName ?? "Candidate",
            user?.Email ?? string.Empty,
            a.CandidateProfile.ProfessionalHeadline,
            a.CandidateProfile.Location,
            a.CandidateProfile.ExperienceLevel,
            a.CandidateProfile.CandidateSkills.Select(cs => cs.Skill.Name).OrderBy(n => n).ToList(),
            a.Status,
            a.AppliedAt,
            a.ConcurrencyStamp);

    private static RecruiterApplicationDetailsDto MapRecruiterDetails(
        JobApplication a,
        ApplicationUser? candidateUser,
        Guid currentRecruiterId,
        IReadOnlyDictionary<Guid, string> noteAuthors) =>
        new(
            a.Id,
            a.JobId,
            a.Job.Title,
            a.CandidateProfileId,
            candidateUser?.FullName ?? "Candidate",
            candidateUser?.Email ?? string.Empty,
            a.CandidateProfile.PhoneNumber,
            a.CandidateProfile.ProfessionalHeadline,
            a.CandidateProfile.ProfessionalSummary,
            a.CandidateProfile.Location,
            a.CandidateProfile.LinkedInUrl,
            a.CandidateProfile.GitHubUrl,
            a.CandidateProfile.PortfolioUrl,
            a.CandidateProfile.ExperienceLevel,
            a.ResumeId,
            a.Resume.OriginalFileName,
            a.Resume.FileSize,
            a.CoverLetter,
            a.Status,
            a.ConcurrencyStamp,
            ApplicationStatusTransitions.GetManualRecruiterTargets(a.Status),
            a.AppliedAt,
            a.UpdatedAt,
            a.WithdrawnAt,
            a.CandidateProfile.CandidateSkills.OrderBy(cs => cs.Skill.Name)
                .Select(cs => new SkillDto(cs.Skill.Id, cs.Skill.Name, cs.Skill.NormalizedName, cs.Skill.Category))
                .ToList(),
            a.CandidateProfile.Educations.OrderByDescending(e => e.StartDate)
                .Select(e => new EducationDto(e.Id, e.Institution, e.Degree, e.FieldOfStudy, e.StartDate, e.EndDate, e.IsCurrentlyStudying, e.Grade, e.Description))
                .ToList(),
            a.CandidateProfile.Experiences.OrderByDescending(e => e.StartDate)
                .Select(e => new ExperienceDto(e.Id, e.CompanyName, e.JobTitle, e.EmploymentType, e.Location, e.StartDate, e.EndDate, e.IsCurrentlyWorking, e.Description))
                .ToList(),
            a.CandidateProfile.Projects.OrderByDescending(p => p.StartDate ?? DateOnly.MinValue)
                .Select(p => new ProjectDto(p.Id, p.Title, p.Description, p.Technologies, p.GitHubUrl, p.LiveUrl, p.StartDate, p.EndDate))
                .ToList(),
            a.CandidateProfile.Certifications.OrderByDescending(c => c.IssueDate ?? DateOnly.MinValue)
                .Select(c => new CertificationDto(c.Id, c.Name, c.IssuingOrganization, c.IssueDate, c.ExpiryDate, c.CredentialId, c.CredentialUrl))
                .ToList(),
            a.StatusHistory.OrderBy(h => h.ChangedAt)
                .Select(h => new RecruiterStatusHistoryDto(h.Id, h.PreviousStatus, h.NewStatus, h.ChangedByUserId, h.ChangedAt, h.PublicMessage, h.PrivateReason))
                .ToList(),
            a.RecruiterNotes.OrderByDescending(n => n.CreatedAt)
                .Select(n => new RecruiterNoteDto(
                    n.Id, n.ApplicationId, n.RecruiterProfileId,
                    noteAuthors.TryGetValue(n.RecruiterProfileId, out var name) ? name : "Recruiter",
                    n.Content, n.RecruiterProfileId == currentRecruiterId, n.CreatedAt, n.UpdatedAt))
                .ToList());
}

using System.Collections.Concurrent;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class InterviewService : IInterviewService
{
    private static readonly ConcurrentDictionary<Guid, SemaphoreSlim> ScheduleLocks = new();

    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RecruiterService _recruiterService;

    public InterviewService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _recruiterService = new RecruiterService(dbContext, userManager);
    }

    public async Task<Result<InterviewDto>> ScheduleAsync(
        Guid userId,
        Guid applicationId,
        ScheduleInterviewDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        if (recruiter.Company!.VerificationStatus == CompanyVerificationStatus.Suspended)
        {
            return Result<InterviewDto>.Failure(ErrorType.Forbidden, "Company suspended", "Suspended companies cannot schedule interviews.");
        }

        var startUtc = dto.ScheduledStartAt.ToUniversalTime();
        var endUtc = dto.ScheduledEndAt.ToUniversalTime();
        var validationError = ValidateInterviewInput(
            startUtc, endUtc, dto.InterviewType, dto.MeetingUrl, dto.PhysicalLocation, requireFutureStart: true);
        if (validationError is not null)
        {
            return Result<InterviewDto>.Failure(ErrorType.Validation, "Invalid interview details", validationError);
        }

        var app = await _dbContext.Applications
            .Include(a => a.Job)
            .Include(a => a.CandidateProfile)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<InterviewDto>.Failure(ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        if (app.Status is not (ApplicationStatus.Shortlisted or ApplicationStatus.InterviewScheduled or ApplicationStatus.InterviewCompleted))
        {
            return Result<InterviewDto>.Failure(
                ErrorType.Validation,
                "Ineligible application status",
                $"Interviews can only be scheduled for Shortlisted or Interview-stage applications (current: {app.Status}).");
        }

        var interviewerKey = NormalizeInterviewerKey(dto.InterviewerEmail, dto.InterviewerName);
        var gate = ScheduleLocks.GetOrAdd(recruiter.CompanyId!.Value, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            var conflictError = await CheckConflictsAsync(
                recruiter.CompanyId.Value,
                app.CandidateProfileId,
                interviewerKey,
                startUtc,
                endUtc,
                excludeInterviewId: null,
                cancellationToken);

            if (conflictError is not null)
            {
                return Result<InterviewDto>.Failure(ErrorType.Conflict, "Scheduling conflict", conflictError);
            }

            var now = DateTime.UtcNow;
            await using var transaction = _dbContext.Database.IsRelational()
                ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
                : null;

            var interview = new Interview
            {
                Id = Guid.NewGuid(),
                ApplicationId = app.Id,
                ScheduledByRecruiterId = recruiter.Id,
                InterviewerName = dto.InterviewerName.Trim(),
                InterviewerEmail = string.IsNullOrWhiteSpace(dto.InterviewerEmail) ? null : dto.InterviewerEmail.Trim().ToLowerInvariant(),
                NormalizedInterviewerKey = interviewerKey,
                RoundName = dto.RoundName.Trim(),
                RoundNumber = dto.RoundNumber,
                InterviewType = dto.InterviewType,
                ScheduledStartAt = startUtc,
                ScheduledEndAt = endUtc,
                TimeZoneId = string.IsNullOrWhiteSpace(dto.TimeZoneId) ? "Asia/Kolkata" : dto.TimeZoneId.Trim(),
                MeetingUrl = string.IsNullOrWhiteSpace(dto.MeetingUrl) ? null : dto.MeetingUrl.Trim(),
                PhysicalLocation = string.IsNullOrWhiteSpace(dto.PhysicalLocation) ? null : dto.PhysicalLocation.Trim(),
                Instructions = string.IsNullOrWhiteSpace(dto.Instructions) ? null : dto.Instructions.Trim(),
                Status = InterviewStatus.Scheduled,
                CreatedAt = now,
                ConcurrencyStamp = Guid.NewGuid()
            };

            _dbContext.Interviews.Add(interview);

            if (app.Status is ApplicationStatus.Shortlisted or ApplicationStatus.InterviewCompleted)
            {
                var prev = app.Status;
                app.Status = ApplicationStatus.InterviewScheduled;
                app.UpdatedAt = now;
                app.ConcurrencyStamp = Guid.NewGuid();

                _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
                {
                    Id = Guid.NewGuid(),
                    ApplicationId = app.Id,
                    PreviousStatus = prev,
                    NewStatus = ApplicationStatus.InterviewScheduled,
                    ChangedByUserId = userId,
                    ChangedAt = now,
                    PublicMessage = $"Interview scheduled: {interview.RoundName}."
                });
            }

            _dbContext.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = app.CandidateProfile.UserId,
                Type = NotificationType.InterviewScheduled,
                Title = "Interview Scheduled",
                Message = $"Your {interview.RoundName} interview for {app.Job.Title} has been scheduled.",
                RelatedEntityType = "Interview",
                RelatedEntityId = interview.Id,
                DeduplicationKey = $"interview-scheduled-{interview.Id}",
                CreatedAt = now
            });

            await _dbContext.SaveChangesAsync(cancellationToken);
            if (transaction is not null)
            {
                await transaction.CommitAsync(cancellationToken);
            }

            return await GetInterviewByIdAsync(userId, interview.Id, cancellationToken);
        }
        finally
        {
            gate.Release();
        }
    }

    public async Task<Result<PagedResult<InterviewDto>>> GetRecruiterInterviewsAsync(
        Guid userId,
        Guid? jobId,
        InterviewStatus? status,
        bool? upcomingOnly,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<PagedResult<InterviewDto>>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 50);
        var now = DateTime.UtcNow;

        var query = _dbContext.Interviews
            .AsNoTracking()
            .Where(i => i.Application.Job.CompanyId == recruiterResult.Value.CompanyId);

        if (jobId.HasValue)
        {
            query = query.Where(i => i.Application.JobId == jobId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(i => i.Status == status.Value);
        }

        if (upcomingOnly == true)
        {
            query = query.Where(i => i.Status == InterviewStatus.Scheduled && i.ScheduledEndAt >= now);
        }
        else if (upcomingOnly == false)
        {
            query = query.Where(i => i.Status != InterviewStatus.Scheduled || i.ScheduledEndAt < now);
        }

        var total = await query.CountAsync(cancellationToken);
        var interviews = await query
            .Include(i => i.Application).ThenInclude(a => a.Job)
            .Include(i => i.Application).ThenInclude(a => a.CandidateProfile)
            .Include(i => i.Feedbacks)
            .OrderBy(i => i.ScheduledStartAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync(cancellationToken);

        var candidateUserIds = interviews.Select(i => i.Application.CandidateProfile.UserId).Distinct().ToList();
        var users = await _dbContext.Users
            .AsNoTracking()
            .Where(u => candidateUserIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var items = interviews.Select(i =>
        {
            users.TryGetValue(i.Application.CandidateProfile.UserId, out var u);
            return MapInterviewDto(i, u, recruiterResult.Value.Id, new Dictionary<Guid, string>());
        }).ToList();

        return Result<PagedResult<InterviewDto>>.Success(
            new PagedResult<InterviewDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<InterviewDto>> GetInterviewByIdAsync(
        Guid userId,
        Guid interviewId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var interview = await _dbContext.Interviews
            .AsNoTracking()
            .Include(i => i.Application).ThenInclude(a => a.Job)
            .Include(i => i.Application).ThenInclude(a => a.CandidateProfile)
            .Include(i => i.Feedbacks)
            .FirstOrDefaultAsync(i => i.Id == interviewId && i.Application.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (interview is null)
        {
            return Result<InterviewDto>.Failure(ErrorType.NotFound, "Interview not found", "Interview not found for your company.");
        }

        var candidateUser = await _userManager.FindByIdAsync(interview.Application.CandidateProfile.UserId.ToString());
        var authorIds = interview.Feedbacks.Select(f => f.RecruiterProfileId).Distinct().ToList();
        var authors = await _dbContext.RecruiterProfiles
            .AsNoTracking()
            .Where(r => authorIds.Contains(r.Id))
            .Join(_dbContext.Users.AsNoTracking(), r => r.UserId, u => u.Id, (r, u) => new { r.Id, u.FullName })
            .ToDictionaryAsync(x => x.Id, x => x.FullName, cancellationToken);

        return Result<InterviewDto>.Success(MapInterviewDto(interview, candidateUser, recruiterResult.Value.Id, authors));
    }

    public async Task<Result<InterviewDto>> RescheduleAsync(
        Guid userId,
        Guid interviewId,
        RescheduleInterviewDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var interview = await _dbContext.Interviews
            .Include(i => i.Application).ThenInclude(a => a.Job)
            .Include(i => i.Application).ThenInclude(a => a.CandidateProfile)
            .FirstOrDefaultAsync(i => i.Id == interviewId && i.Application.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (interview is null)
        {
            return Result<InterviewDto>.Failure(ErrorType.NotFound, "Interview not found", "Interview not found for your company.");
        }

        if (interview.Status != InterviewStatus.Scheduled)
        {
            return Result<InterviewDto>.Failure(ErrorType.Validation, "Cannot reschedule", "Only scheduled interviews can be rescheduled.");
        }

        if (dto.ExpectedConcurrencyStamp.HasValue && dto.ExpectedConcurrencyStamp.Value != interview.ConcurrencyStamp)
        {
            return Result<InterviewDto>.Failure(ErrorType.Conflict, "Concurrent update", "Interview was modified concurrently.");
        }

        var startUtc = dto.ScheduledStartAt.ToUniversalTime();
        var endUtc = dto.ScheduledEndAt.ToUniversalTime();
        var meetingUrl = dto.MeetingUrl ?? interview.MeetingUrl;
        var physicalLoc = dto.PhysicalLocation ?? interview.PhysicalLocation;

        var validationError = ValidateInterviewInput(
            startUtc, endUtc, interview.InterviewType, meetingUrl, physicalLoc, requireFutureStart: true);
        if (validationError is not null)
        {
            return Result<InterviewDto>.Failure(ErrorType.Validation, "Invalid interview details", validationError);
        }

        var gate = ScheduleLocks.GetOrAdd(recruiter.CompanyId!.Value, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            var conflictError = await CheckConflictsAsync(
                recruiter.CompanyId.Value,
                interview.Application.CandidateProfileId,
                interview.NormalizedInterviewerKey,
                startUtc,
                endUtc,
                excludeInterviewId: interview.Id,
                cancellationToken);

            if (conflictError is not null)
            {
                return Result<InterviewDto>.Failure(ErrorType.Conflict, "Scheduling conflict", conflictError);
            }

            var now = DateTime.UtcNow;
            interview.ScheduledStartAt = startUtc;
            interview.ScheduledEndAt = endUtc;
            if (!string.IsNullOrWhiteSpace(dto.TimeZoneId)) interview.TimeZoneId = dto.TimeZoneId.Trim();
            if (dto.MeetingUrl is not null) interview.MeetingUrl = string.IsNullOrWhiteSpace(dto.MeetingUrl) ? null : dto.MeetingUrl.Trim();
            if (dto.PhysicalLocation is not null) interview.PhysicalLocation = string.IsNullOrWhiteSpace(dto.PhysicalLocation) ? null : dto.PhysicalLocation.Trim();
            if (dto.Instructions is not null) interview.Instructions = string.IsNullOrWhiteSpace(dto.Instructions) ? null : dto.Instructions.Trim();
            interview.ReminderSentAt = null;
            interview.UpdatedAt = now;
            interview.ConcurrencyStamp = Guid.NewGuid();

            _dbContext.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = interview.Application.CandidateProfile.UserId,
                Type = NotificationType.InterviewRescheduled,
                Title = "Interview Rescheduled",
                Message = $"Your {interview.RoundName} interview for {interview.Application.Job.Title} has been rescheduled.",
                RelatedEntityType = "Interview",
                RelatedEntityId = interview.Id,
                CreatedAt = now
            });

            await _dbContext.SaveChangesAsync(cancellationToken);
            return await GetInterviewByIdAsync(userId, interview.Id, cancellationToken);
        }
        finally
        {
            gate.Release();
        }
    }

    public async Task<Result<InterviewDto>> CancelAsync(
        Guid userId,
        Guid interviewId,
        CancelInterviewDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var interview = await _dbContext.Interviews
            .Include(i => i.Application).ThenInclude(a => a.Job)
            .Include(i => i.Application).ThenInclude(a => a.CandidateProfile)
            .FirstOrDefaultAsync(i => i.Id == interviewId && i.Application.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (interview is null)
        {
            return Result<InterviewDto>.Failure(ErrorType.NotFound, "Interview not found", "Interview not found for your company.");
        }

        if (interview.Status != InterviewStatus.Scheduled)
        {
            return Result<InterviewDto>.Failure(ErrorType.Validation, "Cannot cancel", "Only scheduled interviews can be cancelled.");
        }

        var now = DateTime.UtcNow;
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        interview.Status = InterviewStatus.Cancelled;
        interview.CancellationReason = string.IsNullOrWhiteSpace(dto.CancellationReason) ? null : dto.CancellationReason.Trim();
        interview.UpdatedAt = now;
        interview.ConcurrencyStamp = Guid.NewGuid();

        // Recalculate application status if no other active Scheduled interviews remain
        var hasOtherScheduled = await _dbContext.Interviews
            .AnyAsync(i => i.ApplicationId == interview.ApplicationId && i.Id != interview.Id && i.Status == InterviewStatus.Scheduled, cancellationToken);

        if (!hasOtherScheduled && interview.Application.Status == ApplicationStatus.InterviewScheduled)
        {
            var hasCompleted = await _dbContext.Interviews
                .AnyAsync(i => i.ApplicationId == interview.ApplicationId && i.Id != interview.Id && i.Status == InterviewStatus.Completed, cancellationToken);

            var newStatus = hasCompleted ? ApplicationStatus.InterviewCompleted : ApplicationStatus.Shortlisted;
            interview.Application.Status = newStatus;
            interview.Application.UpdatedAt = now;
            interview.Application.ConcurrencyStamp = Guid.NewGuid();

            _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
            {
                Id = Guid.NewGuid(),
                ApplicationId = interview.ApplicationId,
                PreviousStatus = ApplicationStatus.InterviewScheduled,
                NewStatus = newStatus,
                ChangedByUserId = userId,
                ChangedAt = now,
                PublicMessage = $"Interview {interview.RoundName} cancelled."
            });
        }

        _dbContext.Notifications.Add(new Notification
        {
            Id = Guid.NewGuid(),
            UserId = interview.Application.CandidateProfile.UserId,
            Type = NotificationType.InterviewCancelled,
            Title = "Interview Cancelled",
            Message = $"Your {interview.RoundName} interview for {interview.Application.Job.Title} was cancelled.",
            RelatedEntityType = "Interview",
            RelatedEntityId = interview.Id,
            DeduplicationKey = $"interview-cancelled-{interview.Id}",
            CreatedAt = now
        });

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return await GetInterviewByIdAsync(userId, interview.Id, cancellationToken);
    }

    public Task<Result<InterviewDto>> MarkCompletedAsync(
        Guid userId,
        Guid interviewId,
        CancellationToken cancellationToken = default) =>
        CompleteOrNoShowAsync(userId, interviewId, InterviewStatus.Completed, cancellationToken);

    public Task<Result<InterviewDto>> MarkNoShowAsync(
        Guid userId,
        Guid interviewId,
        CancellationToken cancellationToken = default) =>
        CompleteOrNoShowAsync(userId, interviewId, InterviewStatus.NoShow, cancellationToken);

    private async Task<Result<InterviewDto>> CompleteOrNoShowAsync(
        Guid userId,
        Guid interviewId,
        InterviewStatus targetStatus,
        CancellationToken cancellationToken)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var interview = await _dbContext.Interviews
            .Include(i => i.Application).ThenInclude(a => a.Job)
            .Include(i => i.Application).ThenInclude(a => a.CandidateProfile)
            .FirstOrDefaultAsync(i => i.Id == interviewId && i.Application.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (interview is null)
        {
            return Result<InterviewDto>.Failure(ErrorType.NotFound, "Interview not found", "Interview not found for your company.");
        }

        if (interview.Status != InterviewStatus.Scheduled)
        {
            return Result<InterviewDto>.Failure(ErrorType.Validation, "Invalid status", "Only scheduled interviews can be updated.");
        }

        var now = DateTime.UtcNow;
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        interview.Status = targetStatus;
        interview.UpdatedAt = now;
        interview.ConcurrencyStamp = Guid.NewGuid();

        if (targetStatus == InterviewStatus.Completed)
        {
            var hasRemainingScheduled = await _dbContext.Interviews
                .AnyAsync(i => i.ApplicationId == interview.ApplicationId && i.Id != interview.Id && i.Status == InterviewStatus.Scheduled, cancellationToken);

            if (!hasRemainingScheduled && interview.Application.Status == ApplicationStatus.InterviewScheduled)
            {
                interview.Application.Status = ApplicationStatus.InterviewCompleted;
                interview.Application.UpdatedAt = now;
                interview.Application.ConcurrencyStamp = Guid.NewGuid();

                _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
                {
                    Id = Guid.NewGuid(),
                    ApplicationId = interview.ApplicationId,
                    PreviousStatus = ApplicationStatus.InterviewScheduled,
                    NewStatus = ApplicationStatus.InterviewCompleted,
                    ChangedByUserId = userId,
                    ChangedAt = now,
                    PublicMessage = $"Completed interview round: {interview.RoundName}."
                });
            }

            _dbContext.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = interview.Application.CandidateProfile.UserId,
                Type = NotificationType.InterviewCompleted,
                Title = "Interview Completed",
                Message = $"Your {interview.RoundName} interview for {interview.Application.Job.Title} has been marked completed.",
                RelatedEntityType = "Interview",
                RelatedEntityId = interview.Id,
                DeduplicationKey = $"interview-completed-{interview.Id}",
                CreatedAt = now
            });
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return await GetInterviewByIdAsync(userId, interview.Id, cancellationToken);
    }

    public async Task<Result<IReadOnlyList<CandidateInterviewDto>>> GetCandidateInterviewsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive || !await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return Result<IReadOnlyList<CandidateInterviewDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var interviews = await _dbContext.Interviews
            .AsNoTracking()
            .Where(i => i.Application.CandidateProfile.UserId == userId)
            .OrderBy(i => i.ScheduledStartAt)
            .Select(i => new CandidateInterviewDto(
                i.Id,
                i.ApplicationId,
                i.Application.JobId,
                i.Application.Job.Title,
                i.Application.Job.Company.Name,
                i.RoundName,
                i.RoundNumber,
                i.InterviewType,
                i.ScheduledStartAt,
                i.ScheduledEndAt,
                i.TimeZoneId,
                i.MeetingUrl,
                i.PhysicalLocation,
                i.Instructions,
                i.Status,
                i.CancellationReason))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<CandidateInterviewDto>>.Success(interviews);
    }

    public async Task<Result<IReadOnlyList<InterviewFeedbackDto>>> GetFeedbacksAsync(
        Guid userId,
        Guid interviewId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<IReadOnlyList<InterviewFeedbackDto>>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var ownsInterview = await _dbContext.Interviews
            .AsNoTracking()
            .AnyAsync(i => i.Id == interviewId && i.Application.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (!ownsInterview)
        {
            return Result<IReadOnlyList<InterviewFeedbackDto>>.Failure(ErrorType.NotFound, "Interview not found", "Interview not found.");
        }

        var feedbacks = await _dbContext.InterviewFeedbacks
            .AsNoTracking()
            .Where(f => f.InterviewId == interviewId)
            .Join(
                _dbContext.RecruiterProfiles.AsNoTracking()
                    .Join(_dbContext.Users.AsNoTracking(), r => r.UserId, u => u.Id, (r, u) => new { r.Id, u.FullName }),
                f => f.RecruiterProfileId,
                a => a.Id,
                (f, a) => new InterviewFeedbackDto(
                    f.Id, f.InterviewId, f.RecruiterProfileId, a.FullName,
                    f.RecruiterProfileId == recruiterResult.Value.Id,
                    f.TechnicalRating, f.CommunicationRating, f.OverallRating,
                    f.Strengths, f.ImprovementAreas, f.Comments, f.Recommendation,
                    f.CreatedAt, f.UpdatedAt))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<InterviewFeedbackDto>>.Success(feedbacks);
    }

    public async Task<Result<InterviewFeedbackDto>> AddFeedbackAsync(
        Guid userId,
        Guid interviewId,
        UpsertInterviewFeedbackDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewFeedbackDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var ownsInterview = await _dbContext.Interviews
            .AsNoTracking()
            .AnyAsync(i => i.Id == interviewId && i.Application.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (!ownsInterview)
        {
            return Result<InterviewFeedbackDto>.Failure(ErrorType.NotFound, "Interview not found", "Interview not found.");
        }

        var exists = await _dbContext.InterviewFeedbacks
            .AsNoTracking()
            .AnyAsync(f => f.InterviewId == interviewId && f.RecruiterProfileId == recruiter.Id, cancellationToken);

        if (exists)
        {
            return Result<InterviewFeedbackDto>.Failure(ErrorType.Conflict, "Feedback exists", "You have already submitted feedback for this interview.");
        }

        var entity = new InterviewFeedback
        {
            Id = Guid.NewGuid(),
            InterviewId = interviewId,
            RecruiterProfileId = recruiter.Id,
            TechnicalRating = dto.TechnicalRating,
            CommunicationRating = dto.CommunicationRating,
            OverallRating = dto.OverallRating,
            Strengths = dto.Strengths.Trim(),
            ImprovementAreas = dto.ImprovementAreas.Trim(),
            Comments = dto.Comments.Trim(),
            Recommendation = dto.Recommendation,
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.InterviewFeedbacks.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var author = await _userManager.FindByIdAsync(userId.ToString());
        return Result<InterviewFeedbackDto>.Success(MapFeedbackDto(entity, author?.FullName ?? "Recruiter", recruiter.Id));
    }

    public async Task<Result<InterviewFeedbackDto>> UpdateFeedbackAsync(
        Guid userId,
        Guid interviewId,
        Guid feedbackId,
        UpsertInterviewFeedbackDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<InterviewFeedbackDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var entity = await _dbContext.InterviewFeedbacks
            .Include(f => f.Interview).ThenInclude(i => i.Application).ThenInclude(a => a.Job)
            .FirstOrDefaultAsync(f => f.Id == feedbackId && f.InterviewId == interviewId && f.Interview.Application.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (entity is null)
        {
            return Result<InterviewFeedbackDto>.Failure(ErrorType.NotFound, "Feedback not found", "Feedback not found.");
        }

        if (entity.RecruiterProfileId != recruiter.Id)
        {
            return Result<InterviewFeedbackDto>.Failure(ErrorType.Forbidden, "Forbidden", "You can only update your own feedback.");
        }

        entity.TechnicalRating = dto.TechnicalRating;
        entity.CommunicationRating = dto.CommunicationRating;
        entity.OverallRating = dto.OverallRating;
        entity.Strengths = dto.Strengths.Trim();
        entity.ImprovementAreas = dto.ImprovementAreas.Trim();
        entity.Comments = dto.Comments.Trim();
        entity.Recommendation = dto.Recommendation;
        entity.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        var author = await _userManager.FindByIdAsync(userId.ToString());
        return Result<InterviewFeedbackDto>.Success(MapFeedbackDto(entity, author?.FullName ?? "Recruiter", recruiter.Id));
    }

    private async Task<string?> CheckConflictsAsync(
        Guid companyId,
        Guid candidateProfileId,
        string normalizedInterviewerKey,
        DateTime startUtc,
        DateTime endUtc,
        Guid? excludeInterviewId,
        CancellationToken cancellationToken)
    {
        var candidateOverlap = await _dbContext.Interviews
            .AsNoTracking()
            .AnyAsync(i =>
                i.Id != excludeInterviewId &&
                i.Status == InterviewStatus.Scheduled &&
                i.Application.CandidateProfileId == candidateProfileId &&
                i.ScheduledStartAt < endUtc &&
                i.ScheduledEndAt > startUtc,
                cancellationToken);

        if (candidateOverlap)
        {
            return "Candidate already has an overlapping scheduled interview.";
        }

        var interviewerOverlap = await _dbContext.Interviews
            .AsNoTracking()
            .AnyAsync(i =>
                i.Id != excludeInterviewId &&
                i.Status == InterviewStatus.Scheduled &&
                i.Application.Job.CompanyId == companyId &&
                i.NormalizedInterviewerKey == normalizedInterviewerKey &&
                i.ScheduledStartAt < endUtc &&
                i.ScheduledEndAt > startUtc,
                cancellationToken);

        if (interviewerOverlap)
        {
            return "Interviewer already has an overlapping scheduled interview within this company.";
        }

        return null;
    }

    private static string? ValidateInterviewInput(
        DateTime startUtc,
        DateTime endUtc,
        InterviewType type,
        string? meetingUrl,
        string? physicalLocation,
        bool requireFutureStart)
    {
        if (requireFutureStart && startUtc <= DateTime.UtcNow)
        {
            return "Interview start time must be in the future.";
        }

        if (endUtc <= startUtc)
        {
            return "Interview end time must be after start time.";
        }

        var duration = endUtc - startUtc;
        if (duration < TimeSpan.FromMinutes(15) || duration > TimeSpan.FromHours(8))
        {
            return "Interview duration must be between 15 minutes and 8 hours.";
        }

        if (type == InterviewType.Online &&
            (string.IsNullOrWhiteSpace(meetingUrl) || !Uri.TryCreate(meetingUrl, UriKind.Absolute, out _)))
        {
            return "A valid meeting URL is required for online interviews.";
        }

        if (type == InterviewType.OnSite && string.IsNullOrWhiteSpace(physicalLocation))
        {
            return "Physical location is required for on-site interviews.";
        }

        return null;
    }

    private static string NormalizeInterviewerKey(string? email, string name) =>
        !string.IsNullOrWhiteSpace(email)
            ? email.Trim().ToLowerInvariant()
            : name.Trim().ToLowerInvariant();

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
                ErrorType.Forbidden, "Company onboarding required", "Complete company onboarding first.");
        }

        return Result<RecruiterProfile>.Success(recruiter);
    }

    private static InterviewDto MapInterviewDto(
        Interview i,
        ApplicationUser? candidateUser,
        Guid currentRecruiterId,
        IReadOnlyDictionary<Guid, string> authors) =>
        new(
            i.Id,
            i.ApplicationId,
            i.Application.JobId,
            i.Application.Job.Title,
            candidateUser?.FullName ?? "Candidate",
            candidateUser?.Email ?? string.Empty,
            i.InterviewerName,
            i.InterviewerEmail,
            i.RoundName,
            i.RoundNumber,
            i.InterviewType,
            i.ScheduledStartAt,
            i.ScheduledEndAt,
            i.TimeZoneId,
            i.MeetingUrl,
            i.PhysicalLocation,
            i.Instructions,
            i.Status,
            i.CancellationReason,
            i.ConcurrencyStamp,
            i.CreatedAt,
            i.Feedbacks.Select(f => MapFeedbackDto(
                f,
                authors.TryGetValue(f.RecruiterProfileId, out var name) ? name : "Recruiter",
                currentRecruiterId)).ToList());

    private static InterviewFeedbackDto MapFeedbackDto(
        InterviewFeedback f,
        string authorName,
        Guid currentRecruiterId) =>
        new(
            f.Id,
            f.InterviewId,
            f.RecruiterProfileId,
            authorName,
            f.RecruiterProfileId == currentRecruiterId,
            f.TechnicalRating,
            f.CommunicationRating,
            f.OverallRating,
            f.Strengths,
            f.ImprovementAreas,
            f.Comments,
            f.Recommendation,
            f.CreatedAt,
            f.UpdatedAt);
}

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

public sealed class OfferService : IOfferService
{
    private static readonly ConcurrentDictionary<Guid, SemaphoreSlim> HireLocks = new();

    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RecruiterService _recruiterService;

    public OfferService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _recruiterService = new RecruiterService(dbContext, userManager);
    }

    public async Task<Result<OfferDto>> IssueOfferAsync(
        Guid userId,
        Guid applicationId,
        IssueOfferDto dto,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<OfferDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var deadlineUtc = dto.ResponseDeadline.ToUniversalTime();
        if (deadlineUtc <= DateTime.UtcNow)
        {
            return Result<OfferDto>.Failure(ErrorType.Validation, "Invalid deadline", "Offer response deadline must be in the future.");
        }

        if (dto.SalaryAmount.HasValue && !dto.SalaryPeriod.HasValue)
        {
            return Result<OfferDto>.Failure(ErrorType.Validation, "Invalid salary", "Salary period is required when salary amount is provided.");
        }

        var app = await _dbContext.Applications
            .Include(a => a.Job).ThenInclude(j => j.Company)
            .Include(a => a.CandidateProfile)
            .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiter.CompanyId, cancellationToken);

        if (app is null)
        {
            return Result<OfferDto>.Failure(ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        if (app.Job.Company.VerificationStatus == CompanyVerificationStatus.Suspended)
        {
            return Result<OfferDto>.Failure(ErrorType.Forbidden, "Company suspended", "Suspended companies cannot issue offers.");
        }

        var hasActiveOrAcceptedOffer = await _dbContext.Offers
            .AnyAsync(o => o.ApplicationId == app.Id && (o.Status == OfferStatus.Issued || o.Status == OfferStatus.Accepted), cancellationToken);

        if (hasActiveOrAcceptedOffer)
        {
            return Result<OfferDto>.Failure(ErrorType.Conflict, "Active or accepted offer exists", "An active or accepted offer already exists for this application.");
        }

        if (app.Status != ApplicationStatus.InterviewCompleted)
        {
            return Result<OfferDto>.Failure(
                ErrorType.Validation,
                "Ineligible status",
                "Offers can only be issued after interviews are completed.");
        }

        var now = DateTime.UtcNow;
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        var offer = new Offer
        {
            Id = Guid.NewGuid(),
            ApplicationId = app.Id,
            IssuedByRecruiterId = recruiter.Id,
            PositionTitle = dto.PositionTitle.Trim(),
            SalaryAmount = dto.SalaryAmount,
            SalaryCurrency = string.IsNullOrWhiteSpace(dto.SalaryCurrency) ? "INR" : dto.SalaryCurrency.Trim().ToUpperInvariant(),
            SalaryPeriod = dto.SalaryPeriod,
            ProposedJoiningDate = dto.ProposedJoiningDate,
            ResponseDeadline = deadlineUtc,
            OfferMessage = string.IsNullOrWhiteSpace(dto.OfferMessage) ? null : dto.OfferMessage.Trim(),
            Status = OfferStatus.Issued,
            IssuedAt = now,
            CreatedAt = now,
            ConcurrencyStamp = Guid.NewGuid()
        };

        app.Status = ApplicationStatus.OfferIssued;
        app.UpdatedAt = now;
        app.ConcurrencyStamp = Guid.NewGuid();

        _dbContext.Offers.Add(offer);
        _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
        {
            Id = Guid.NewGuid(),
            ApplicationId = app.Id,
            PreviousStatus = ApplicationStatus.InterviewCompleted,
            NewStatus = ApplicationStatus.OfferIssued,
            ChangedByUserId = userId,
            ChangedAt = now,
            PublicMessage = $"Offer issued for {offer.PositionTitle}."
        });

        _dbContext.Notifications.Add(new Notification
        {
            Id = Guid.NewGuid(),
            UserId = app.CandidateProfile.UserId,
            Type = NotificationType.OfferIssued,
            Title = "Job Offer Received",
            Message = $"You have received an offer for {offer.PositionTitle} at {app.Job.Company.Name}.",
            RelatedEntityType = "Offer",
            RelatedEntityId = offer.Id,
            DeduplicationKey = $"offer-issued-{offer.Id}",
            CreatedAt = now
        });

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return await GetOfferByIdAsync(userId, offer.Id, cancellationToken);
    }

    public async Task<Result<IReadOnlyList<OfferDto>>> GetApplicationOffersAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive)
        {
            return Result<IReadOnlyList<OfferDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Account unavailable.");
        }

        var isCandidate = await _userManager.IsInRoleAsync(user, AppRoles.Candidate);
        var isRecruiter = await _userManager.IsInRoleAsync(user, AppRoles.Recruiter);

        var app = await _dbContext.Applications
            .AsNoTracking()
            .Include(a => a.Job).ThenInclude(j => j.Company)
            .Include(a => a.CandidateProfile)
            .FirstOrDefaultAsync(a => a.Id == applicationId, cancellationToken);

        if (app is null)
        {
            return Result<IReadOnlyList<OfferDto>>.Failure(ErrorType.NotFound, "Application not found", "Application not found.");
        }

        if (isCandidate && app.CandidateProfile.UserId != userId)
        {
            return Result<IReadOnlyList<OfferDto>>.Failure(ErrorType.NotFound, "Application not found", "Application not found.");
        }

        if (isRecruiter)
        {
            var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
            if (recruiter.CompanyId != app.Job.CompanyId)
            {
                return Result<IReadOnlyList<OfferDto>>.Failure(ErrorType.NotFound, "Application not found", "Application not found.");
            }
        }

        var offers = await _dbContext.Offers
            .AsNoTracking()
            .Where(o => o.ApplicationId == applicationId)
            .OrderByDescending(o => o.IssuedAt)
            .ToListAsync(cancellationToken);

        var candidateUser = await _userManager.FindByIdAsync(app.CandidateProfile.UserId.ToString());
        var dtos = offers.Select(o => MapOfferDto(o, app, candidateUser?.FullName ?? "Candidate")).ToList();
        return Result<IReadOnlyList<OfferDto>>.Success(dtos);
    }

    public async Task<Result<IReadOnlyList<OfferDto>>> GetCandidateOffersAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive || !await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return Result<IReadOnlyList<OfferDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var offers = await _dbContext.Offers
            .AsNoTracking()
            .Where(o => o.Application.CandidateProfile.UserId == userId)
            .Include(o => o.Application).ThenInclude(a => a.Job).ThenInclude(j => j.Company)
            .OrderByDescending(o => o.IssuedAt)
            .ToListAsync(cancellationToken);

        var dtos = offers.Select(o => MapOfferDto(o, o.Application, user.FullName)).ToList();
        return Result<IReadOnlyList<OfferDto>>.Success(dtos);
    }

    public async Task<Result<OfferDto>> GetOfferByIdAsync(
        Guid userId,
        Guid offerId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive)
        {
            return Result<OfferDto>.Failure(ErrorType.Forbidden, "Forbidden", "Account unavailable.");
        }

        var offer = await _dbContext.Offers
            .AsNoTracking()
            .Include(o => o.Application).ThenInclude(a => a.Job).ThenInclude(j => j.Company)
            .Include(o => o.Application).ThenInclude(a => a.CandidateProfile)
            .FirstOrDefaultAsync(o => o.Id == offerId, cancellationToken);

        if (offer is null)
        {
            return Result<OfferDto>.Failure(ErrorType.NotFound, "Offer not found", "Offer not found.");
        }

        var isCandidate = await _userManager.IsInRoleAsync(user, AppRoles.Candidate);
        if (isCandidate && offer.Application.CandidateProfile.UserId != userId)
        {
            return Result<OfferDto>.Failure(ErrorType.NotFound, "Offer not found", "Offer not found.");
        }

        if (!isCandidate && await _userManager.IsInRoleAsync(user, AppRoles.Recruiter))
        {
            var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
            if (recruiter.CompanyId != offer.Application.Job.CompanyId)
            {
                return Result<OfferDto>.Failure(ErrorType.NotFound, "Offer not found", "Offer not found.");
            }
        }

        var candidateUser = await _userManager.FindByIdAsync(offer.Application.CandidateProfile.UserId.ToString());
        return Result<OfferDto>.Success(MapOfferDto(offer, offer.Application, candidateUser?.FullName ?? "Candidate"));
    }

    public Task<Result<OfferDto>> AcceptOfferAsync(
        Guid userId,
        Guid offerId,
        CancellationToken cancellationToken = default) =>
        RespondToOfferAsync(userId, offerId, OfferStatus.Accepted, cancellationToken);

    public Task<Result<OfferDto>> DeclineOfferAsync(
        Guid userId,
        Guid offerId,
        CancellationToken cancellationToken = default) =>
        RespondToOfferAsync(userId, offerId, OfferStatus.Declined, cancellationToken);

    private async Task<Result<OfferDto>> RespondToOfferAsync(
        Guid userId,
        Guid offerId,
        OfferStatus targetStatus,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive || !await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return Result<OfferDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var offer = await _dbContext.Offers
            .Include(o => o.Application).ThenInclude(a => a.Job).ThenInclude(j => j.Company)
            .Include(o => o.Application).ThenInclude(a => a.CandidateProfile)
            .Include(o => o.IssuedByRecruiter)
            .FirstOrDefaultAsync(o => o.Id == offerId && o.Application.CandidateProfile.UserId == userId, cancellationToken);

        if (offer is null)
        {
            return Result<OfferDto>.Failure(ErrorType.NotFound, "Offer not found", "Offer not found.");
        }

        if (offer.Status != OfferStatus.Issued)
        {
            return Result<OfferDto>.Failure(ErrorType.Validation, "Offer unavailable", $"Offer is already {offer.Status}.");
        }

        var now = DateTime.UtcNow;
        if (offer.ResponseDeadline <= now)
        {
            offer.Status = OfferStatus.Expired;
            offer.UpdatedAt = now;
            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<OfferDto>.Failure(ErrorType.Validation, "Offer expired", "The response deadline for this offer has passed.");
        }

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        offer.Status = targetStatus;
        offer.RespondedAt = now;
        offer.UpdatedAt = now;
        offer.ConcurrencyStamp = Guid.NewGuid();

        if (targetStatus == OfferStatus.Declined && offer.Application.Status == ApplicationStatus.OfferIssued)
        {
            offer.Application.Status = ApplicationStatus.InterviewCompleted;
            offer.Application.UpdatedAt = now;
            offer.Application.ConcurrencyStamp = Guid.NewGuid();

            _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
            {
                Id = Guid.NewGuid(),
                ApplicationId = offer.ApplicationId,
                PreviousStatus = ApplicationStatus.OfferIssued,
                NewStatus = ApplicationStatus.InterviewCompleted,
                ChangedByUserId = userId,
                ChangedAt = now,
                PublicMessage = "Candidate declined the offer."
            });
        }

        _dbContext.Notifications.Add(new Notification
        {
            Id = Guid.NewGuid(),
            UserId = offer.IssuedByRecruiter.UserId,
            Type = targetStatus == OfferStatus.Accepted ? NotificationType.OfferAccepted : NotificationType.OfferDeclined,
            Title = targetStatus == OfferStatus.Accepted ? "Offer Accepted" : "Offer Declined",
            Message = $"{user.FullName} has {targetStatus.ToString().ToLowerInvariant()} the offer for {offer.PositionTitle}.",
            RelatedEntityType = "Application",
            RelatedEntityId = offer.ApplicationId,
            DeduplicationKey = $"offer-response-{offer.Id}",
            CreatedAt = now
        });

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return Result<OfferDto>.Success(MapOfferDto(offer, offer.Application, user.FullName));
    }

    public async Task<Result<OfferDto>> WithdrawOfferAsync(
        Guid userId,
        Guid offerId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<OfferDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var offer = await _dbContext.Offers
            .Include(o => o.Application).ThenInclude(a => a.Job).ThenInclude(j => j.Company)
            .Include(o => o.Application).ThenInclude(a => a.CandidateProfile)
            .FirstOrDefaultAsync(o => o.Id == offerId && o.Application.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (offer is null)
        {
            return Result<OfferDto>.Failure(ErrorType.NotFound, "Offer not found", "Offer not found for your company.");
        }

        if (offer.Status != OfferStatus.Issued)
        {
            return Result<OfferDto>.Failure(ErrorType.Validation, "Cannot withdraw", "Only issued offers can be withdrawn.");
        }

        var now = DateTime.UtcNow;
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        offer.Status = OfferStatus.Withdrawn;
        offer.UpdatedAt = now;
        offer.ConcurrencyStamp = Guid.NewGuid();

        if (offer.Application.Status == ApplicationStatus.OfferIssued)
        {
            offer.Application.Status = ApplicationStatus.InterviewCompleted;
            offer.Application.UpdatedAt = now;
            offer.Application.ConcurrencyStamp = Guid.NewGuid();

            _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
            {
                Id = Guid.NewGuid(),
                ApplicationId = offer.ApplicationId,
                PreviousStatus = ApplicationStatus.OfferIssued,
                NewStatus = ApplicationStatus.InterviewCompleted,
                ChangedByUserId = userId,
                ChangedAt = now,
                PublicMessage = "Offer withdrawn by recruiter."
            });
        }

        _dbContext.Notifications.Add(new Notification
        {
            Id = Guid.NewGuid(),
            UserId = offer.Application.CandidateProfile.UserId,
            Type = NotificationType.OfferWithdrawn,
            Title = "Offer Withdrawn",
            Message = $"The offer for {offer.PositionTitle} at {offer.Application.Job.Company.Name} was withdrawn.",
            RelatedEntityType = "Application",
            RelatedEntityId = offer.ApplicationId,
            DeduplicationKey = $"offer-withdrawn-{offer.Id}",
            CreatedAt = now
        });

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        var candidateUser = await _userManager.FindByIdAsync(offer.Application.CandidateProfile.UserId.ToString());
        return Result<OfferDto>.Success(MapOfferDto(offer, offer.Application, candidateUser?.FullName ?? "Candidate"));
    }

    public async Task<Result<bool>> ConfirmHireAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<bool>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var jobIdForLock = await _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.Id == applicationId && a.Job.CompanyId == recruiterResult.Value.CompanyId)
            .Select(a => (Guid?)a.JobId)
            .FirstOrDefaultAsync(cancellationToken);

        if (jobIdForLock is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Application not found", "Application not found for your company.");
        }

        var gate = HireLocks.GetOrAdd(jobIdForLock.Value, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            var now = DateTime.UtcNow;
            await using var transaction = _dbContext.Database.IsRelational()
                ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
                : null;

            var app = await _dbContext.Applications
                .Include(a => a.Job).ThenInclude(j => j.Company)
                .Include(a => a.CandidateProfile)
                .FirstOrDefaultAsync(a => a.Id == applicationId && a.Job.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

            if (app is null)
            {
                return Result<bool>.Failure(ErrorType.NotFound, "Application not found", "Application not found for your company.");
            }

            if (app.Job.Company.VerificationStatus == CompanyVerificationStatus.Suspended)
            {
                return Result<bool>.Failure(ErrorType.Forbidden, "Company suspended", "Suspended companies cannot confirm hiring.");
            }

            if (app.Status != ApplicationStatus.OfferIssued)
            {
                return Result<bool>.Failure(ErrorType.Validation, "Invalid status", "Hiring can only be confirmed for applications with an accepted offer.");
            }

            var hasAcceptedOffer = await _dbContext.Offers
                .AnyAsync(o => o.ApplicationId == app.Id && o.Status == OfferStatus.Accepted, cancellationToken);

            if (!hasAcceptedOffer)
            {
                return Result<bool>.Failure(ErrorType.Validation, "Offer not accepted", "The candidate must accept the offer before hiring can be confirmed.");
            }

            var hiredCount = await _dbContext.Applications
                .CountAsync(a => a.JobId == app.JobId && a.Status == ApplicationStatus.Hired, cancellationToken);

            if (hiredCount >= app.Job.NumberOfVacancies)
            {
                return Result<bool>.Failure(
                    ErrorType.Conflict,
                    "Vacancies filled",
                    $"All {app.Job.NumberOfVacancies} vacancy/vacancies for this job have already been filled.");
            }

            app.Status = ApplicationStatus.Hired;
            app.UpdatedAt = now;
            app.ConcurrencyStamp = Guid.NewGuid();

            _dbContext.ApplicationStatusHistory.Add(new ApplicationStatusHistory
            {
                Id = Guid.NewGuid(),
                ApplicationId = app.Id,
                PreviousStatus = ApplicationStatus.OfferIssued,
                NewStatus = ApplicationStatus.Hired,
                ChangedByUserId = userId,
                ChangedAt = now,
                PublicMessage = "Hiring confirmed."
            });

            _dbContext.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                UserId = app.CandidateProfile.UserId,
                Type = NotificationType.CandidateHired,
                Title = "Congratulations! Hiring Confirmed",
                Message = $"Your hiring for {app.Job.Title} at {app.Job.Company.Name} has been confirmed.",
                RelatedEntityType = "Application",
                RelatedEntityId = app.Id,
                DeduplicationKey = $"hired-{app.Id}",
                CreatedAt = now
            });

            await _dbContext.SaveChangesAsync(cancellationToken);
            if (transaction is not null)
            {
                await transaction.CommitAsync(cancellationToken);
            }

            return Result<bool>.Success(true);
        }
        finally
        {
            gate.Release();
        }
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
            return Result<RecruiterProfile>.Failure(ErrorType.Forbidden, "Company onboarding required", "Complete company onboarding first.");
        }

        return Result<RecruiterProfile>.Success(recruiter);
    }

    private static OfferDto MapOfferDto(Offer o, JobApplication app, string candidateName) =>
        new(
            o.Id,
            o.ApplicationId,
            app.JobId,
            app.Job.Title,
            app.Job.Company.Name,
            candidateName,
            o.PositionTitle,
            o.SalaryAmount,
            o.SalaryCurrency,
            o.SalaryPeriod,
            o.ProposedJoiningDate,
            o.ResponseDeadline,
            o.OfferMessage,
            o.Status,
            o.ConcurrencyStamp,
            o.IssuedAt,
            o.RespondedAt);
}

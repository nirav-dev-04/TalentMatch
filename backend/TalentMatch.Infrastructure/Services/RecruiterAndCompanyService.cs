using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class RecruiterService : IRecruiterService
{
    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;

    public RecruiterService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
    }

    public async Task<Result<RecruiterProfileDto>> GetMyProfileAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var userResult = await GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess || userResult.Value is null)
        {
            return Result<RecruiterProfileDto>.Failure(
                userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var profile = await GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        return Result<RecruiterProfileDto>.Success(MapProfileDto(profile, userResult.Value));
    }

    public async Task<Result<RecruiterProfileDto>> UpdateMyProfileAsync(
        Guid userId,
        UpdateRecruiterProfileDto dto,
        CancellationToken cancellationToken = default)
    {
        var userResult = await GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess || userResult.Value is null)
        {
            return Result<RecruiterProfileDto>.Failure(
                userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var profile = await GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        profile.Designation = string.IsNullOrWhiteSpace(dto.Designation) ? null : dto.Designation.Trim();
        profile.PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? null : dto.PhoneNumber.Trim();
        profile.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<RecruiterProfileDto>.Success(MapProfileDto(profile, userResult.Value));
    }

    public async Task<Result<RecruiterDashboardDto>> GetDashboardAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var userResult = await GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess)
        {
            return Result<RecruiterDashboardDto>.Failure(
                userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var profile = await GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        if (profile.CompanyId is null || profile.Company is null)
        {
            return Result<RecruiterDashboardDto>.Success(
                new RecruiterDashboardDto(false, null, 0, 0, 0, 0, 0));
        }

        var companyId = profile.CompanyId.Value;
        var counts = await _dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.CompanyId == companyId)
            .GroupBy(j => j.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CountOf(JobStatus status) => counts.FirstOrDefault(c => c.Status == status)?.Count ?? 0;

        var draft = CountOf(JobStatus.Draft);
        var published = CountOf(JobStatus.Published);
        var closed = CountOf(JobStatus.Closed);
        var archived = CountOf(JobStatus.Archived);

        var appCounts = await _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.Job.CompanyId == companyId)
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int AppCountOf(ApplicationStatus status) => appCounts.FirstOrDefault(c => c.Status == status)?.Count ?? 0;

        var recentApps = await _dbContext.Applications
            .AsNoTracking()
            .Where(a => a.Job.CompanyId == companyId)
            .Include(a => a.Job)
            .Include(a => a.CandidateProfile).ThenInclude(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .OrderByDescending(a => a.AppliedAt)
            .Take(5)
            .ToListAsync(cancellationToken);

        var candidateUserIds = recentApps.Select(a => a.CandidateProfile.UserId).Distinct().ToList();
        var candidateUsers = await _dbContext.Users
            .AsNoTracking()
            .Where(u => candidateUserIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var recentSummaries = recentApps.Select(a =>
        {
            candidateUsers.TryGetValue(a.CandidateProfile.UserId, out var u);
            return ApplicationService.MapApplicantSummary(a, u);
        }).ToList();

        var jobCounts = await _dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.CompanyId == companyId)
            .OrderByDescending(j => j.CreatedAt)
            .Select(j => new JobApplicantCountDto(
                j.Id,
                j.Title,
                j.Status,
                _dbContext.Applications.Count(a => a.JobId == j.Id)))
            .Take(10)
            .ToListAsync(cancellationToken);

        var upcomingInterviews = await _dbContext.Interviews
            .AsNoTracking()
            .CountAsync(i => i.Application.Job.CompanyId == companyId &&
                             i.Status == InterviewStatus.Scheduled &&
                             i.ScheduledEndAt >= DateTime.UtcNow, cancellationToken);

        var completedInterviews = await _dbContext.Interviews
            .AsNoTracking()
            .CountAsync(i => i.Application.Job.CompanyId == companyId &&
                             i.Status == InterviewStatus.Completed, cancellationToken);

        var offersIssued = await _dbContext.Offers
            .AsNoTracking()
            .CountAsync(o => o.Application.Job.CompanyId == companyId &&
                             o.Status == OfferStatus.Issued, cancellationToken);

        var hiredCount = AppCountOf(ApplicationStatus.Hired);

        return Result<RecruiterDashboardDto>.Success(
            new RecruiterDashboardDto(
                true,
                profile.Company.VerificationStatus,
                draft + published + closed + archived,
                draft,
                published,
                closed,
                archived,
                appCounts.Sum(c => c.Count),
                AppCountOf(ApplicationStatus.Applied),
                AppCountOf(ApplicationStatus.UnderReview),
                AppCountOf(ApplicationStatus.Shortlisted),
                AppCountOf(ApplicationStatus.Rejected),
                recentSummaries,
                jobCounts,
                upcomingInterviews,
                completedInterviews,
                offersIssued,
                hiredCount));
    }

    internal async Task<Result<ApplicationUser>> GetRecruiterUserAsync(Guid userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<ApplicationUser>.Failure(ErrorType.NotFound, "User not found", "User account not found.");
        }

        if (!user.IsActive)
        {
            return Result<ApplicationUser>.Failure(ErrorType.Forbidden, "Account suspended", "Your account is suspended.");
        }

        if (!await _userManager.IsInRoleAsync(user, AppRoles.Recruiter))
        {
            return Result<ApplicationUser>.Failure(ErrorType.Forbidden, "Forbidden", "Recruiter role is required.");
        }

        return Result<ApplicationUser>.Success(user);
    }

    internal async Task<RecruiterProfile> GetOrCreateRecruiterProfileAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var profile = await _dbContext.RecruiterProfiles
            .Include(r => r.Company)
            .FirstOrDefaultAsync(r => r.UserId == userId, cancellationToken);

        if (profile is null)
        {
            profile = new RecruiterProfile
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                CreatedAt = DateTime.UtcNow
            };
            _dbContext.RecruiterProfiles.Add(profile);
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        return profile;
    }

    internal static CompanyDto MapCompanyDto(Company c) =>
        new(
            c.Id, c.Name, c.Description, c.Industry, c.Website, c.Location,
            c.CompanySize, c.ContactEmail, c.VerificationStatus, c.CreatedAt, c.UpdatedAt);

    private static RecruiterProfileDto MapProfileDto(RecruiterProfile r, ApplicationUser user) =>
        new(
            r.Id, r.UserId, user.FullName, user.Email ?? string.Empty,
            r.CompanyId, r.Designation, r.PhoneNumber,
            r.Company is null ? null : MapCompanyDto(r.Company),
            r.CreatedAt);
}

public sealed class CompanyService : ICompanyService
{
    private readonly AppDbContext _dbContext;
    private readonly RecruiterService _recruiterService;
    private readonly INotificationService _notificationService;
    private readonly IAuditLogService _auditLogService;

    public CompanyService(
        AppDbContext dbContext,
        UserManager<ApplicationUser> userManager,
        INotificationService notificationService,
        IAuditLogService auditLogService)
    {
        _dbContext = dbContext;
        _recruiterService = new RecruiterService(dbContext, userManager);
        _notificationService = notificationService;
        _auditLogService = auditLogService;
    }

    public async Task<Result<CompanyDto>> CreateCompanyAsync(
        Guid userId,
        UpsertCompanyDto dto,
        CancellationToken cancellationToken = default)
    {
        var userResult = await _recruiterService.GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess)
        {
            return Result<CompanyDto>.Failure(userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        if (recruiter.CompanyId.HasValue)
        {
            return Result<CompanyDto>.Failure(
                ErrorType.Conflict,
                "Company already associated",
                "Your recruiter account is already associated with a company.");
        }

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        var company = new Company
        {
            Id = Guid.NewGuid(),
            Name = dto.Name.Trim(),
            Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
            Industry = dto.Industry.Trim(),
            Website = string.IsNullOrWhiteSpace(dto.Website) ? null : dto.Website.Trim(),
            Location = dto.Location.Trim(),
            CompanySize = string.IsNullOrWhiteSpace(dto.CompanySize) ? null : dto.CompanySize.Trim(),
            ContactEmail = dto.ContactEmail.Trim().ToLowerInvariant(),
            VerificationStatus = CompanyVerificationStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Companies.Add(company);
        recruiter.CompanyId = company.Id;
        recruiter.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);

        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return Result<CompanyDto>.Success(RecruiterService.MapCompanyDto(company));
    }

    public async Task<Result<CompanyDto>> GetMyCompanyAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var userResult = await _recruiterService.GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess)
        {
            return Result<CompanyDto>.Failure(userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        if (recruiter.Company is null)
        {
            return Result<CompanyDto>.Failure(ErrorType.NotFound, "Company not found", "Complete company onboarding first.");
        }

        return Result<CompanyDto>.Success(RecruiterService.MapCompanyDto(recruiter.Company));
    }

    public async Task<Result<CompanyDto>> UpdateMyCompanyAsync(
        Guid userId,
        UpsertCompanyDto dto,
        CancellationToken cancellationToken = default)
    {
        var userResult = await _recruiterService.GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess)
        {
            return Result<CompanyDto>.Failure(userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        if (recruiter.Company is null)
        {
            return Result<CompanyDto>.Failure(ErrorType.NotFound, "Company not found", "Complete company onboarding first.");
        }

        var company = recruiter.Company;
        company.Name = dto.Name.Trim();
        company.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
        company.Industry = dto.Industry.Trim();
        company.Website = string.IsNullOrWhiteSpace(dto.Website) ? null : dto.Website.Trim();
        company.Location = dto.Location.Trim();
        company.CompanySize = string.IsNullOrWhiteSpace(dto.CompanySize) ? null : dto.CompanySize.Trim();
        company.ContactEmail = dto.ContactEmail.Trim().ToLowerInvariant();
        company.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<CompanyDto>.Success(RecruiterService.MapCompanyDto(company));
    }

    public async Task<Result<PublicCompanyDto>> GetPublicCompanyAsync(
        Guid companyId,
        CancellationToken cancellationToken = default)
    {
        var company = await _dbContext.Companies
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == companyId && c.VerificationStatus == CompanyVerificationStatus.Verified, cancellationToken);

        if (company is null)
        {
            return Result<PublicCompanyDto>.Failure(ErrorType.NotFound, "Company not found", "Company not found.");
        }

        return Result<PublicCompanyDto>.Success(new PublicCompanyDto(
            company.Id, company.Name, company.Description, company.Industry,
            company.Website, company.Location, company.CompanySize, company.VerificationStatus));
    }

    public async Task<Result<PagedResult<PublicJobDto>>> GetPublicCompanyJobsAsync(
        Guid companyId,
        int page,
        int pageSize,
        Guid? candidateUserId = null,
        CancellationToken cancellationToken = default)
    {
        var exists = await _dbContext.Companies
            .AsNoTracking()
            .AnyAsync(c => c.Id == companyId && c.VerificationStatus == CompanyVerificationStatus.Verified, cancellationToken);

        if (!exists)
        {
            return Result<PagedResult<PublicJobDto>>.Failure(ErrorType.NotFound, "Company not found", "Company not found.");
        }

        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 50);
        var now = DateTime.UtcNow;

        var query = _dbContext.Jobs
            .AsNoTracking()
            .Where(j =>
                j.CompanyId == companyId &&
                j.Status == JobStatus.Published &&
                j.ModerationStatus == JobModerationStatus.Normal &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now));

        var total = await query.CountAsync(cancellationToken);
        var jobs = await query
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .OrderByDescending(j => j.PublishedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync(cancellationToken);

        var savedIds = await JobService.GetSavedJobIdsAsync(_dbContext, candidateUserId, jobs.Select(j => j.Id), cancellationToken);
        var items = jobs.Select(j => JobService.MapPublicJobDto(j, savedIds.Contains(j.Id))).ToList();

        return Result<PagedResult<PublicJobDto>>.Success(new PagedResult<PublicJobDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<CompanyDto>> VerifyCompanyAsync(
        Guid companyId,
        CompanyVerificationStatus status,
        Guid? adminUserId = null,
        string? reason = null,
        CancellationToken cancellationToken = default)
    {
        var company = await _dbContext.Companies
            .FirstOrDefaultAsync(c => c.Id == companyId, cancellationToken);

        if (company is null)
        {
            return Result<CompanyDto>.Failure(ErrorType.NotFound, "Company not found", "Company not found.");
        }

        if (company.VerificationStatus == status)
        {
            return Result<CompanyDto>.Failure(
                ErrorType.Validation,
                "No status change",
                $"Company is already {status}.");
        }

        var isAllowedTransition = (company.VerificationStatus, status) switch
        {
            (CompanyVerificationStatus.Pending, CompanyVerificationStatus.Verified) => true,
            (CompanyVerificationStatus.Pending, CompanyVerificationStatus.Rejected) => true,
            (CompanyVerificationStatus.Pending, CompanyVerificationStatus.Suspended) => true,
            (CompanyVerificationStatus.Verified, CompanyVerificationStatus.Suspended) => true,
            (CompanyVerificationStatus.Rejected, CompanyVerificationStatus.Verified) => true,
            (CompanyVerificationStatus.Rejected, CompanyVerificationStatus.Pending) => true,
            (CompanyVerificationStatus.Suspended, CompanyVerificationStatus.Verified) => true,
            _ => false
        };

        if (!isAllowedTransition)
        {
            return Result<CompanyDto>.Failure(
                ErrorType.Validation,
                "Invalid status transition",
                $"Cannot transition company verification from {company.VerificationStatus} to {status}.");
        }

        var trimmedReason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        if ((status == CompanyVerificationStatus.Rejected || status == CompanyVerificationStatus.Suspended)
            && string.IsNullOrWhiteSpace(trimmedReason))
        {
            return Result<CompanyDto>.Failure(
                ErrorType.Validation,
                "Reason required",
                $"An administrative reason is required when setting company status to {status}.");
        }

        var previous = company.VerificationStatus;
        company.VerificationStatus = status;
        company.UpdatedAt = DateTime.UtcNow;

        var recruiterUserIds = await _dbContext.RecruiterProfiles
            .AsNoTracking()
            .Where(r => r.CompanyId == company.Id)
            .Select(r => r.UserId)
            .ToListAsync(cancellationToken);

        var reasonSuffix = trimmedReason is null ? string.Empty : $" Reason: {trimmedReason}";
        foreach (var recruiterUserId in recruiterUserIds)
        {
            await _notificationService.CreateAsync(
                recruiterUserId,
                NotificationType.CompanyVerificationChanged,
                $"Company Verification: {status}",
                $"Verification status for {company.Name} changed from {previous} to {status}.{reasonSuffix}",
                "Company",
                company.Id,
                cancellationToken: cancellationToken);
        }

        await _auditLogService.RecordAsync(
            adminUserId,
            "CompanyVerificationChanged",
            "Company",
            company.Id,
            $"Company '{company.Name}' verification changed from {previous} to {status}.{reasonSuffix}",
            previous.ToString(),
            status.ToString(),
            cancellationToken: cancellationToken);

        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<CompanyDto>.Success(RecruiterService.MapCompanyDto(company));
    }
}

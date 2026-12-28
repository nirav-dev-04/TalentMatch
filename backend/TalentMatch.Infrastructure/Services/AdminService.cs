using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class AdminService : IAdminService
{
    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IAuditLogService _auditLogService;

    public AdminService(
        AppDbContext dbContext,
        UserManager<ApplicationUser> userManager,
        IAuditLogService auditLogService)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _auditLogService = auditLogService;
    }

    public async Task<Result<AdminDashboardDto>> GetDashboardAsync(CancellationToken cancellationToken = default)
    {
        var userCounts = await _dbContext.Users
            .AsNoTracking()
            .GroupBy(u => u.IsActive)
            .Select(g => new { IsActive = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var activeAccounts = userCounts.FirstOrDefault(x => x.IsActive)?.Count ?? 0;
        var suspendedAccounts = userCounts.FirstOrDefault(x => !x.IsActive)?.Count ?? 0;
        var totalUsers = activeAccounts + suspendedAccounts;

        var roleMap = await (
            from ur in _dbContext.UserRoles.AsNoTracking()
            join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id
            group ur by r.Name into g
            select new { Role = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int RoleCount(string roleName) => roleMap.FirstOrDefault(x => x.Role == roleName)?.Count ?? 0;

        var companyCounts = await _dbContext.Companies
            .AsNoTracking()
            .GroupBy(c => c.VerificationStatus)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        int CompanyCount(CompanyVerificationStatus s) => companyCounts.FirstOrDefault(x => x.Status == s)?.Count ?? 0;

        var totalPublishedJobs = await _dbContext.Jobs
            .AsNoTracking()
            .CountAsync(j => j.Status == JobStatus.Published, cancellationToken);
        var totalApplications = await _dbContext.Applications.AsNoTracking().CountAsync(cancellationToken);
        var totalInterviews = await _dbContext.Interviews.AsNoTracking().CountAsync(cancellationToken);
        var totalHires = await _dbContext.Applications
            .AsNoTracking()
            .CountAsync(a => a.Status == ApplicationStatus.Hired, cancellationToken);

        var reportCounts = await _dbContext.JobReports
            .AsNoTracking()
            .Where(r => r.Status == JobReportStatus.Pending || r.Status == JobReportStatus.UnderReview)
            .GroupBy(r => r.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var pendingReports = reportCounts.FirstOrDefault(x => x.Status == JobReportStatus.Pending)?.Count ?? 0;
        var underReviewReports = reportCounts.FirstOrDefault(x => x.Status == JobReportStatus.UnderReview)?.Count ?? 0;

        return Result<AdminDashboardDto>.Success(new AdminDashboardDto(
            totalUsers,
            RoleCount("Candidate"),
            RoleCount("Recruiter"),
            RoleCount("Admin"),
            activeAccounts,
            suspendedAccounts,
            companyCounts.Sum(x => x.Count),
            CompanyCount(CompanyVerificationStatus.Pending),
            CompanyCount(CompanyVerificationStatus.Verified),
            CompanyCount(CompanyVerificationStatus.Suspended),
            CompanyCount(CompanyVerificationStatus.Rejected),
            totalPublishedJobs,
            totalApplications,
            totalInterviews,
            totalHires,
            pendingReports,
            underReviewReports));
    }

    public async Task<Result<AdminAnalyticsDto>> GetAnalyticsAsync(
        DateTime? startDate,
        DateTime? endDate,
        AnalyticsGroupBy groupBy,
        CancellationToken cancellationToken = default)
    {
        if (startDate.HasValue && endDate.HasValue && startDate.Value.Date > endDate.Value.Date)
        {
            return Result<AdminAnalyticsDto>.Failure(
                ErrorType.Validation, "Invalid date range", "Start date must be on or before end date.");
        }

        DateTime? startUtc = startDate.HasValue ? DateTime.SpecifyKind(startDate.Value.Date, DateTimeKind.Utc) : null;
        DateTime? endExclusive = endDate.HasValue ? DateTime.SpecifyKind(endDate.Value.Date.AddDays(1), DateTimeKind.Utc) : null;

        var userTimestamps = await _dbContext.Users
            .AsNoTracking()
            .Where(u => (!startUtc.HasValue || u.CreatedAt >= startUtc.Value) && (!endExclusive.HasValue || u.CreatedAt < endExclusive.Value))
            .Select(u => u.CreatedAt)
            .ToListAsync(cancellationToken);

        var jobTimestamps = await _dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.PublishedAt.HasValue &&
                (!startUtc.HasValue || j.PublishedAt.Value >= startUtc.Value) &&
                (!endExclusive.HasValue || j.PublishedAt.Value < endExclusive.Value))
            .Select(j => j.PublishedAt!.Value)
            .ToListAsync(cancellationToken);

        var appTimestamps = await _dbContext.Applications
            .AsNoTracking()
            .Where(a => (!startUtc.HasValue || a.AppliedAt >= startUtc.Value) && (!endExclusive.HasValue || a.AppliedAt < endExclusive.Value))
            .Select(a => a.AppliedAt)
            .ToListAsync(cancellationToken);

        var jobsByStatus = await _dbContext.Jobs
            .AsNoTracking()
            .GroupBy(j => j.Status)
            .Select(g => new NamedCountDto(g.Key.ToString(), g.Count()))
            .ToListAsync(cancellationToken);

        var appsByStatus = await _dbContext.Applications
            .AsNoTracking()
            .GroupBy(a => a.Status)
            .Select(g => new NamedCountDto(g.Key.ToString(), g.Count()))
            .ToListAsync(cancellationToken);

        return Result<AdminAnalyticsDto>.Success(new AdminAnalyticsDto(
            RecruiterAnalyticsService.GroupTimestamps(userTimestamps, groupBy),
            RecruiterAnalyticsService.GroupTimestamps(jobTimestamps, groupBy),
            RecruiterAnalyticsService.GroupTimestamps(appTimestamps, groupBy),
            jobsByStatus,
            appsByStatus));
    }

    public async Task<Result<PagedResult<AdminUserSummaryDto>>> GetUsersAsync(
        string? search,
        string? role,
        bool? isActive,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var query =
            from u in _dbContext.Users.AsNoTracking()
            join ur in _dbContext.UserRoles.AsNoTracking() on u.Id equals ur.UserId into urGroup
            from ur in urGroup.DefaultIfEmpty()
            join r in _dbContext.Roles.AsNoTracking() on ur.RoleId equals r.Id into rGroup
            from r in rGroup.DefaultIfEmpty()
            select new
            {
                u.Id,
                u.FullName,
                Email = u.Email ?? string.Empty,
                Role = r != null ? (r.Name ?? "User") : "User",
                u.IsActive,
                u.CreatedAt
            };

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(x => x.FullName.ToLower().Contains(term) || x.Email.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            var roleFilter = role.Trim();
            query = query.Where(x => x.Role == roleFilter);
        }

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(x => x.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .Select(x => new AdminUserSummaryDto(x.Id, x.FullName, x.Email, x.Role, x.IsActive, x.CreatedAt))
            .ToListAsync(cancellationToken);

        return Result<PagedResult<AdminUserSummaryDto>>.Success(
            new PagedResult<AdminUserSummaryDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<AdminUserDetailDto>> GetUserByIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await _dbContext.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is null)
        {
            return Result<AdminUserDetailDto>.Failure(ErrorType.NotFound, "User not found", "User does not exist.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? "User";

        var recruiter = await _dbContext.RecruiterProfiles
            .AsNoTracking()
            .Include(r => r.Company)
            .FirstOrDefaultAsync(r => r.UserId == userId, cancellationToken);

        var now = DateTime.UtcNow;
        var activeTokens = await _dbContext.RefreshTokens
            .AsNoTracking()
            .CountAsync(t => t.UserId == userId && t.RevokedAt == null && t.ExpiresAt > now, cancellationToken);

        return Result<AdminUserDetailDto>.Success(new AdminUserDetailDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            role,
            user.IsActive,
            user.CreatedAt,
            user.UpdatedAt ?? user.CreatedAt,
            recruiter?.CompanyId,
            recruiter?.Company?.Name,
            activeTokens));
    }

    public async Task<Result<AdminUserDetailDto>> UpdateUserStatusAsync(
        Guid adminUserId,
        Guid targetUserId,
        UpdateUserStatusDto dto,
        CancellationToken cancellationToken = default)
    {
        if (adminUserId == targetUserId)
        {
            return Result<AdminUserDetailDto>.Failure(
                ErrorType.Forbidden, "Self-modification forbidden", "Administrators cannot suspend or modify their own account status.");
        }

        var user = await _userManager.FindByIdAsync(targetUserId.ToString());
        if (user is null)
        {
            return Result<AdminUserDetailDto>.Failure(ErrorType.NotFound, "User not found", "User does not exist.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        if (roles.Contains("Admin", StringComparer.OrdinalIgnoreCase))
        {
            return Result<AdminUserDetailDto>.Failure(
                ErrorType.Forbidden, "Protected account", "Administrator accounts cannot be suspended or modified via this endpoint.");
        }

        if (!dto.IsActive && string.IsNullOrWhiteSpace(dto.Reason))
        {
            return Result<AdminUserDetailDto>.Failure(
                ErrorType.Validation, "Reason required", "An administrative reason is required when suspending an account.");
        }

        if (user.IsActive == dto.IsActive)
        {
            return Result<AdminUserDetailDto>.Failure(
                ErrorType.Validation, "No status change", $"Account is already {(dto.IsActive ? "active" : "suspended")}.");
        }

        var now = DateTime.UtcNow;
        var previous = user.IsActive ? "Active" : "Suspended";
        var next = dto.IsActive ? "Active" : "Suspended";

        user.IsActive = dto.IsActive;
        user.UpdatedAt = now;

        if (!dto.IsActive)
        {
            var activeTokens = await _dbContext.RefreshTokens
                .Where(t => t.UserId == user.Id && t.RevokedAt == null)
                .ToListAsync(cancellationToken);

            foreach (var token in activeTokens)
            {
                token.RevokedAt = now;
            }
        }

        var trimmedReason = string.IsNullOrWhiteSpace(dto.Reason) ? null : dto.Reason.Trim();
        var reasonNote = trimmedReason is null ? string.Empty : $" Reason: {trimmedReason}";
        await _auditLogService.RecordAsync(
            adminUserId,
            dto.IsActive ? "UserReactivated" : "UserSuspended",
            "User",
            user.Id,
            $"Account '{user.Email}' status changed from {previous} to {next}.{reasonNote}",
            previous,
            next,
            cancellationToken: cancellationToken);

        await _dbContext.SaveChangesAsync(cancellationToken);

        return await GetUserByIdAsync(user.Id, cancellationToken);
    }

    public async Task<Result<PagedResult<AdminCompanySummaryDto>>> GetCompaniesAsync(
        string? search,
        CompanyVerificationStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.Companies.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(c =>
                c.Name.ToLower().Contains(term) ||
                c.ContactEmail.ToLower().Contains(term) ||
                (c.Industry != null && c.Industry.ToLower().Contains(term)));
        }

        if (status.HasValue)
        {
            query = query.Where(c => c.VerificationStatus == status.Value);
        }

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(c => c.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .Select(c => new AdminCompanySummaryDto(
                c.Id,
                c.Name,
                c.Industry,
                c.Location,
                c.ContactEmail,
                c.VerificationStatus,
                c.Recruiters.Count,
                c.Jobs.Count,
                c.Jobs.Count(j => j.Status == JobStatus.Published),
                c.CreatedAt))
            .ToListAsync(cancellationToken);

        return Result<PagedResult<AdminCompanySummaryDto>>.Success(
            new PagedResult<AdminCompanySummaryDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<AdminCompanyDetailDto>> GetCompanyByIdAsync(
        Guid companyId,
        CancellationToken cancellationToken = default)
    {
        var dto = await _dbContext.Companies
            .AsNoTracking()
            .Where(c => c.Id == companyId)
            .Select(c => new AdminCompanyDetailDto(
                c.Id,
                c.Name,
                c.Description,
                c.Industry,
                c.Website,
                c.Location,
                c.CompanySize,
                c.ContactEmail,
                c.VerificationStatus,
                c.Recruiters.Count,
                c.Jobs.Count,
                c.Jobs.Count(j => j.Status == JobStatus.Published),
                c.CreatedAt,
                c.UpdatedAt ?? c.CreatedAt))
            .FirstOrDefaultAsync(cancellationToken);

        return dto is null
            ? Result<AdminCompanyDetailDto>.Failure(ErrorType.NotFound, "Company not found", "Company does not exist.")
            : Result<AdminCompanyDetailDto>.Success(dto);
    }
}

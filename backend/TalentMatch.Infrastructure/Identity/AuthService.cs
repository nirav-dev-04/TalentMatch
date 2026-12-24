using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Identity;

public sealed class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly AppDbContext _dbContext;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly JwtSettings _jwtSettings;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        AppDbContext dbContext,
        IJwtTokenService jwtTokenService,
        IOptions<JwtSettings> jwtOptions,
        ILogger<AuthService> logger)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _dbContext = dbContext;
        _jwtTokenService = jwtTokenService;
        _jwtSettings = jwtOptions.Value;
        _logger = logger;
    }

    public async Task<Result<AuthSessionResult>> RegisterAsync(
        RegisterRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var normalizedRole = NormalizePublicRole(request.Role);
        if (normalizedRole is null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Validation,
                "Invalid role selection",
                "Public registration is only permitted for Candidate or Recruiter roles.");
        }

        var email = request.Email.Trim().ToLowerInvariant();
        var existingUser = await _userManager.FindByEmailAsync(email);
        if (existingUser is not null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Conflict,
                "Email already registered",
                "An account with this email address already exists.");
        }

        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            FullName = request.FullName.Trim(),
            Email = email,
            UserName = email,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            var errors = createResult.Errors
                .GroupBy(e => e.Code.Contains("Password", StringComparison.OrdinalIgnoreCase) ? "password" : "email")
                .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());

            return Result<AuthSessionResult>.Failure(
                ErrorType.Validation,
                "Registration failed",
                "One or more validation errors occurred.",
                errors);
        }

        var roleResult = await _userManager.AddToRoleAsync(user, normalizedRole);
        if (!roleResult.Succeeded)
        {
            await _userManager.DeleteAsync(user);
            return Result<AuthSessionResult>.Failure(
                ErrorType.Validation,
                "Role assignment failed",
                "Unable to assign the selected role.");
        }

        if (normalizedRole == AppRoles.Candidate)
        {
            _dbContext.CandidateProfiles.Add(new CandidateProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                CreatedAt = DateTime.UtcNow
            });
        }
        else if (normalizedRole == AppRoles.Recruiter)
        {
            _dbContext.RecruiterProfiles.Add(new RecruiterProfile
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                CreatedAt = DateTime.UtcNow
            });
        }

        _logger.LogInformation("Registered new user {UserId} with role {Role}", user.Id, normalizedRole);
        var session = await IssueSessionAsync(user, normalizedRole, cancellationToken);
        return Result<AuthSessionResult>.Success(session);
    }

    public async Task<Result<AuthSessionResult>> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _userManager.FindByEmailAsync(email);
        if (user is null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Authentication failed",
                "Invalid email or password.");
        }

        if (!user.IsActive)
        {
            _logger.LogWarning("Suspended user {UserId} attempted login", user.Id);
            return Result<AuthSessionResult>.Failure(
                ErrorType.Forbidden,
                "Account suspended",
                "Your account has been suspended. Please contact an administrator.");
        }

        var signInResult = await _signInManager.CheckPasswordSignInAsync(
            user,
            request.Password,
            lockoutOnFailure: true);

        if (signInResult.IsLockedOut)
        {
            _logger.LogWarning("User {UserId} locked out after failed login attempts", user.Id);
            return Result<AuthSessionResult>.Failure(
                ErrorType.Locked,
                "Account locked",
                "Your account is temporarily locked due to multiple failed login attempts. Please try again later.");
        }

        if (!signInResult.Succeeded)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Authentication failed",
                "Invalid email or password.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        var primaryRole = roles.FirstOrDefault() ?? AppRoles.Candidate;

        var session = await IssueSessionAsync(user, primaryRole, cancellationToken);
        return Result<AuthSessionResult>.Success(session);
    }

    public async Task<Result<AuthSessionResult>> RefreshTokenAsync(
        string? rawRefreshToken,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Invalid refresh token",
                "Refresh token is missing.");
        }

        var tokenHash = _jwtTokenService.HashToken(rawRefreshToken);
        var storedToken = await _dbContext.RefreshTokens
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

        if (storedToken is null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Invalid refresh token",
                "Refresh token is invalid.");
        }

        if (storedToken.IsRevoked)
        {
            _logger.LogWarning(
                "Refresh token reuse detected for user {UserId}. Revoking all active tokens.",
                storedToken.UserId);

            await RevokeAllUserTokensAsync(storedToken.UserId, "ReuseDetected", cancellationToken);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Refresh token revoked",
                "Refresh token reuse detected. Please log in again.");
        }

        if (storedToken.IsExpired)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Refresh token expired",
                "Your session has expired. Please log in again.");
        }

        var user = await _userManager.FindByIdAsync(storedToken.UserId.ToString());
        if (user is null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "User not found",
                "Unable to validate user session.");
        }

        if (!user.IsActive)
        {
            storedToken.RevokedAt = DateTime.UtcNow;
            storedToken.RevokedReason = "AccountSuspended";
            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<AuthSessionResult>.Failure(
                ErrorType.Forbidden,
                "Account suspended",
                "Your account has been suspended. Please contact an administrator.");
        }

        var newRawRefreshToken = _jwtTokenService.GenerateRefreshToken();
        var newRefreshTokenHash = _jwtTokenService.HashToken(newRawRefreshToken);
        var refreshExpiresAt = DateTime.UtcNow.AddDays(_jwtSettings.RefreshTokenExpirationDays);

        storedToken.RevokedAt = DateTime.UtcNow;
        storedToken.RevokedReason = "Rotated";
        storedToken.ReplacedByTokenHash = newRefreshTokenHash;

        var replacementToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = newRefreshTokenHash,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = refreshExpiresAt
        };

        _dbContext.RefreshTokens.Add(replacementToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var roles = await _userManager.GetRolesAsync(user);
        var primaryRole = roles.FirstOrDefault() ?? AppRoles.Candidate;
        var (accessToken, accessExpiresAt) = _jwtTokenService.GenerateAccessToken(
            user.Id,
            user.Email!,
            user.FullName,
            primaryRole);

        var response = new AuthResponseDto(
            accessToken,
            accessExpiresAt,
            MapUserDto(user, primaryRole));

        return Result<AuthSessionResult>.Success(
            new AuthSessionResult(response, newRawRefreshToken, refreshExpiresAt));
    }

    public async Task<Result<bool>> LogoutAsync(
        string? rawRefreshToken,
        Guid? userId,
        CancellationToken cancellationToken = default)
    {
        if (!string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            var tokenHash = _jwtTokenService.HashToken(rawRefreshToken);
            var storedToken = await _dbContext.RefreshTokens
                .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

            if (storedToken is not null && !storedToken.IsRevoked)
            {
                storedToken.RevokedAt = DateTime.UtcNow;
                storedToken.RevokedReason = "Logout";
                await _dbContext.SaveChangesAsync(cancellationToken);
            }
        }
        else if (userId.HasValue)
        {
            await RevokeAllUserTokensAsync(userId.Value, "Logout", cancellationToken);
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        return Result<bool>.Success(true);
    }

    public async Task<Result<UserDto>> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<UserDto>.Failure(
                ErrorType.NotFound,
                "User not found",
                "Authenticated user account could not be found.");
        }

        if (!user.IsActive)
        {
            return Result<UserDto>.Failure(
                ErrorType.Forbidden,
                "Account suspended",
                "Your account has been suspended.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        var primaryRole = roles.FirstOrDefault() ?? AppRoles.Candidate;
        return Result<UserDto>.Success(MapUserDto(user, primaryRole));
    }

    public async Task<Result<bool>> ChangePasswordAsync(
        Guid userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<bool>.Failure(
                ErrorType.NotFound,
                "User not found",
                "Authenticated user account could not be found.");
        }

        if (!user.IsActive)
        {
            return Result<bool>.Failure(
                ErrorType.Forbidden,
                "Account suspended",
                "Suspended accounts cannot change passwords.");
        }

        var result = await _userManager.ChangePasswordAsync(
            user,
            request.CurrentPassword,
            request.NewPassword);

        if (!result.Succeeded)
        {
            var errors = result.Errors
                .GroupBy(e => e.Code.Contains("Mismatch", StringComparison.OrdinalIgnoreCase) ? "currentPassword" : "newPassword")
                .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());

            return Result<bool>.Failure(
                ErrorType.Validation,
                "Password change failed",
                "Unable to change password.",
                errors);
        }

        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        await RevokeAllUserTokensAsync(user.Id, "PasswordChanged", cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<bool>.Success(true);
    }

    private async Task<AuthSessionResult> IssueSessionAsync(
        ApplicationUser user,
        string role,
        CancellationToken cancellationToken)
    {
        var (accessToken, accessExpiresAt) = _jwtTokenService.GenerateAccessToken(
            user.Id,
            user.Email!,
            user.FullName,
            role);

        var rawRefreshToken = _jwtTokenService.GenerateRefreshToken();
        var refreshTokenHash = _jwtTokenService.HashToken(rawRefreshToken);
        var refreshExpiresAt = DateTime.UtcNow.AddDays(_jwtSettings.RefreshTokenExpirationDays);

        _dbContext.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = refreshTokenHash,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = refreshExpiresAt
        });

        await _dbContext.SaveChangesAsync(cancellationToken);

        var response = new AuthResponseDto(
            accessToken,
            accessExpiresAt,
            MapUserDto(user, role));

        return new AuthSessionResult(response, rawRefreshToken, refreshExpiresAt);
    }

    private async Task RevokeAllUserTokensAsync(
        Guid userId,
        string reason,
        CancellationToken cancellationToken)
    {
        var activeTokens = await _dbContext.RefreshTokens
            .Where(rt => rt.UserId == userId && rt.RevokedAt == null)
            .ToListAsync(cancellationToken);

        var now = DateTime.UtcNow;
        foreach (var token in activeTokens)
        {
            token.RevokedAt = now;
            token.RevokedReason = reason;
        }
    }

    private static string? NormalizePublicRole(string? role)
    {
        if (string.Equals(role, AppRoles.Candidate, StringComparison.OrdinalIgnoreCase))
        {
            return AppRoles.Candidate;
        }

        if (string.Equals(role, AppRoles.Recruiter, StringComparison.OrdinalIgnoreCase))
        {
            return AppRoles.Recruiter;
        }

        return null;
    }

    private static UserDto MapUserDto(ApplicationUser user, string role) =>
        new(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            role,
            user.IsActive,
            user.CreatedAt);
}

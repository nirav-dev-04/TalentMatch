using System.Net;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Email;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Identity;

public sealed class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly AppDbContext _dbContext;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IGoogleTokenValidator _googleTokenValidator;
    private readonly IMemoryCache _cache;
    private readonly JwtSettings _jwtSettings;
    private readonly IEmailSender _emailSender;
    private readonly EmailSettings _emailSettings;
    private readonly ILogger<AuthService> _logger;

    private const string GoogleLoginProvider = "Google";

    public AuthService(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        AppDbContext dbContext,
        IJwtTokenService jwtTokenService,
        IGoogleTokenValidator googleTokenValidator,
        IMemoryCache cache,
        IOptions<JwtSettings> jwtOptions,
        IEmailSender emailSender,
        IOptions<EmailSettings> emailOptions,
        ILogger<AuthService> logger)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _dbContext = dbContext;
        _jwtTokenService = jwtTokenService;
        _googleTokenValidator = googleTokenValidator;
        _cache = cache;
        _jwtSettings = jwtOptions.Value;
        _emailSender = emailSender;
        _emailSettings = emailOptions.Value;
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
        storedToken.ConcurrencyStamp = Guid.NewGuid();

        var replacementToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = newRefreshTokenHash,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = refreshExpiresAt,
            ConcurrencyStamp = Guid.NewGuid()
        };

        _dbContext.RefreshTokens.Add(replacementToken);

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Unauthorized,
                "Refresh token already rotated",
                "Your session token was already refreshed by a concurrent request. Please sign in again.");
        }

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
            await MapUserDtoAsync(user, primaryRole));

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
        return Result<UserDto>.Success(await MapUserDtoAsync(user, primaryRole));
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

    public async Task<Result<bool>> ForgotPasswordAsync(
        ForgotPasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        if (!_emailSender.IsConfigured)
        {
            return Result<bool>.Failure(
                ErrorType.Validation,
                "EMAIL_UNAVAILABLE",
                "Password recovery email delivery is not configured on this server.");
        }

        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _userManager.FindByEmailAsync(email);

        // Return generic success for unknown or suspended accounts to prevent account enumeration.
        if (user is null || !user.IsActive)
        {
            return Result<bool>.Success(true);
        }

        var rawToken = await _userManager.GeneratePasswordResetTokenAsync(user);
        var encodedToken = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(rawToken));
        var baseUrl = (_emailSettings.FrontendBaseUrl ?? "http://localhost:5173").TrimEnd('/');
        var resetUrl = $"{baseUrl}/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}";
        var safeName = WebUtility.HtmlEncode(user.FullName);

        var htmlBody = $"""
            <p>Hello {safeName},</p>
            <p>We received a request to reset your TalentMatch password.</p>
            <p><a href="{resetUrl}">Reset your password</a></p>
            <p>If you did not request this, you can safely ignore this email.</p>
            """;

        var plainBody = $"Hello {user.FullName},\n\nReset your TalentMatch password using this link:\n{resetUrl}\n\nIf you did not request this, please ignore this email.";

        var sendResult = await _emailSender.SendEmailAsync(
            user.Email!,
            "TalentMatch — Password Reset Instructions",
            htmlBody,
            plainBody,
            cancellationToken);

        if (!sendResult.IsSuccess)
        {
            return sendResult;
        }

        _logger.LogInformation("Password reset instructions dispatched for user {UserId}.", user.Id);
        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> ResetPasswordAsync(
        ResetPasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _userManager.FindByEmailAsync(email);
        if (user is null || !user.IsActive)
        {
            return Result<bool>.Failure(
                ErrorType.Validation,
                "INVALID_RESET_TOKEN",
                "The password reset link is invalid or has expired.");
        }

        string decodedToken;
        try
        {
            var tokenBytes = WebEncoders.Base64UrlDecode(request.Token.Trim());
            decodedToken = Encoding.UTF8.GetString(tokenBytes);
        }
        catch (FormatException)
        {
            return Result<bool>.Failure(
                ErrorType.Validation,
                "INVALID_RESET_TOKEN",
                "The password reset link is invalid or has expired.");
        }

        var result = await _userManager.ResetPasswordAsync(user, decodedToken, request.NewPassword);
        if (!result.Succeeded)
        {
            var hasTokenError = result.Errors.Any(e =>
                e.Code.Contains("Token", StringComparison.OrdinalIgnoreCase));

            if (hasTokenError)
            {
                return Result<bool>.Failure(
                    ErrorType.Validation,
                    "INVALID_RESET_TOKEN",
                    "The password reset link is invalid, expired, or has already been used.");
            }

            var errors = new Dictionary<string, string[]>
            {
                ["newPassword"] = result.Errors.Select(e => e.Description).ToArray()
            };

            return Result<bool>.Failure(
                ErrorType.Validation,
                "Password reset failed",
                "Password does not meet security requirements.",
                errors);
        }

        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateSecurityStampAsync(user);
        await RevokeAllUserTokensAsync(user.Id, "PasswordReset", cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Password reset completed for user {UserId}.", user.Id);
        return Result<bool>.Success(true);
    }

    public GoogleNonceResult IssueGoogleNonce()
    {
        var nonceBytes = RandomNumberGenerator.GetBytes(32);
        var nonce = WebEncoders.Base64UrlEncode(nonceBytes);
        var cookieId = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(16));

        _cache.Set($"GoogleNonce:{cookieId}", nonce, TimeSpan.FromMinutes(10));
        return new GoogleNonceResult(
            new GoogleNonceResponseDto(nonce, _googleTokenValidator.IsConfigured),
            cookieId);
    }

    public async Task<Result<AuthSessionResult>> GoogleAuthenticateAsync(
        GoogleAuthRequestDto request,
        string? expectedNonceCookie,
        CancellationToken cancellationToken = default)
    {
        var validationResult = await ValidateGoogleCredentialWithNonceAsync(
            request.IdToken,
            request.Nonce,
            expectedNonceCookie);
        if (!validationResult.IsSuccess || validationResult.Value is null)
        {
            return Result<AuthSessionResult>.Failure(
                validationResult.Error!.Type,
                validationResult.Error.Title,
                validationResult.Error.Detail);
        }

        var payload = validationResult.Value;
        var intent = request.Intent?.Trim().ToLowerInvariant();
        if (intent is not ("login" or "register"))
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Validation,
                "Invalid authentication intent",
                "Authentication intent must be 'login' or 'register'.");
        }

        // Reject Admin role assignment or Admin Google registration outright
        if (!string.IsNullOrWhiteSpace(request.Role) &&
            string.Equals(request.Role.Trim(), AppRoles.Admin, StringComparison.OrdinalIgnoreCase))
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Forbidden,
                "Administrator Google authentication disabled",
                "Administrator accounts must sign in through the dedicated administrator login.");
        }

        var linkedUser = await _userManager.FindByLoginAsync(GoogleLoginProvider, payload.Subject);
        if (linkedUser is not null)
        {
            if (intent == "register")
            {
                return Result<AuthSessionResult>.Failure(
                    ErrorType.Conflict,
                    "Google account already registered",
                    "This Google account is already linked to a TalentMatch account. Please sign in instead.");
            }

            if (!linkedUser.IsActive)
            {
                _logger.LogWarning("Suspended user {UserId} attempted Google login.", linkedUser.Id);
                return Result<AuthSessionResult>.Failure(
                    ErrorType.Forbidden,
                    "Account suspended",
                    "Your account has been suspended. Please contact an administrator.");
            }

            var roles = await _userManager.GetRolesAsync(linkedUser);
            var primaryRole = roles.FirstOrDefault() ?? AppRoles.Candidate;

            if (string.Equals(primaryRole, AppRoles.Admin, StringComparison.OrdinalIgnoreCase))
            {
                return Result<AuthSessionResult>.Failure(
                    ErrorType.Forbidden,
                    "Administrator Google sign-in disabled",
                    "Administrator accounts cannot sign in with Google.");
            }

            if (!string.IsNullOrWhiteSpace(request.Role))
            {
                var requestedRole = NormalizePublicRole(request.Role);
                if (requestedRole is null || !string.Equals(primaryRole, requestedRole, StringComparison.OrdinalIgnoreCase))
                {
                    return Result<AuthSessionResult>.Failure(
                        ErrorType.Forbidden,
                        "Wrong portal for account role",
                        $"This Google account is registered as {primaryRole}. Please sign in through the {primaryRole} portal.");
                }
            }

            // Refresh Google avatar URL without overwriting custom uploaded avatar
            var avatarChanged = !string.Equals(linkedUser.GoogleAvatarUrl, payload.PictureUrl, StringComparison.Ordinal);
            if (avatarChanged || !linkedUser.EmailConfirmed)
            {
                linkedUser.GoogleAvatarUrl = payload.PictureUrl;
                linkedUser.EmailConfirmed = true;
                linkedUser.UpdatedAt = DateTime.UtcNow;
                if (avatarChanged && linkedUser.AvatarPreference == UserAvatarResolver.PrefAuto && string.IsNullOrWhiteSpace(linkedUser.CustomAvatarStorageKey))
                {
                    linkedUser.AvatarUpdatedAt = DateTime.UtcNow;
                }
                await _userManager.UpdateAsync(linkedUser);
            }

            var session = await IssueSessionAsync(linkedUser, primaryRole, cancellationToken);
            return Result<AuthSessionResult>.Success(session);
        }

        // Not linked yet: check email collision first (never silently merge!)
        var emailCollisionUser = await _userManager.FindByEmailAsync(payload.Email);
        if (emailCollisionUser is not null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Conflict,
                "Account already exists",
                "An account with this email already exists. Sign in with your email and password, then connect your Google account in Account Settings.");
        }

        // Unregistered Google account on Login page -> do not silently register
        if (intent == "login")
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.NotFound,
                "Account not registered",
                "No TalentMatch account is linked to this Google account yet. Please register as a Candidate or Recruiter first.");
        }

        // Register new Candidate or Recruiter
        var normalizedRole = NormalizePublicRole(request.Role);
        if (normalizedRole is null)
        {
            return Result<AuthSessionResult>.Failure(
                ErrorType.Validation,
                "Invalid role selection",
                "Public registration is only permitted for Candidate or Recruiter roles.");
        }

        var useTransaction = _dbContext.Database.IsRelational();
        await using var transaction = useTransaction
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        var newUser = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            FullName = payload.FullName,
            Email = payload.Email,
            UserName = payload.Email,
            EmailConfirmed = true,
            IsActive = true,
            GoogleAvatarUrl = payload.PictureUrl,
            AvatarPreference = UserAvatarResolver.PrefAuto,
            AvatarUpdatedAt = payload.PictureUrl is not null ? DateTime.UtcNow : null,
            CreatedAt = DateTime.UtcNow
        };

        var createResult = await _userManager.CreateAsync(newUser);
        if (!createResult.Succeeded)
        {
            if (transaction is not null) await transaction.RollbackAsync(cancellationToken);
            var msg = string.Join(" ", createResult.Errors.Select(e => e.Description));
            return Result<AuthSessionResult>.Failure(
                ErrorType.Conflict,
                "Registration failed",
                string.IsNullOrWhiteSpace(msg) ? "Unable to create Google account." : msg);
        }

        var roleResult = await _userManager.AddToRoleAsync(newUser, normalizedRole);
        if (!roleResult.Succeeded)
        {
            if (transaction is not null) await transaction.RollbackAsync(cancellationToken);
            return Result<AuthSessionResult>.Failure(
                ErrorType.Validation,
                "Role assignment failed",
                "Unable to assign the selected role.");
        }

        var loginResult = await _userManager.AddLoginAsync(
            newUser,
            new UserLoginInfo(GoogleLoginProvider, payload.Subject, GoogleLoginProvider));

        if (!loginResult.Succeeded)
        {
            if (transaction is not null) await transaction.RollbackAsync(cancellationToken);
            return Result<AuthSessionResult>.Failure(
                ErrorType.Conflict,
                "External login link failed",
                "Unable to link Google identity. Please try again.");
        }

        if (normalizedRole == AppRoles.Candidate)
        {
            _dbContext.CandidateProfiles.Add(new CandidateProfile
            {
                Id = Guid.NewGuid(),
                UserId = newUser.Id,
                CreatedAt = DateTime.UtcNow
            });
        }
        else if (normalizedRole == AppRoles.Recruiter)
        {
            _dbContext.RecruiterProfiles.Add(new RecruiterProfile
            {
                Id = Guid.NewGuid(),
                UserId = newUser.Id,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null) await transaction.CommitAsync(cancellationToken);

        _logger.LogInformation("Registered new Google user {UserId} with role {Role}.", newUser.Id, normalizedRole);
        var createdSession = await IssueSessionAsync(newUser, normalizedRole, cancellationToken);
        return Result<AuthSessionResult>.Success(createdSession);
    }

    public async Task<Result<ConnectedAccountsDto>> GetConnectedAccountsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<ConnectedAccountsDto>.Failure(ErrorType.NotFound, "User not found", "User account not found.");
        }

        var logins = await _userManager.GetLoginsAsync(user);
        var googleConnected = logins.Any(l => l.LoginProvider == GoogleLoginProvider);
        var hasPassword = await _userManager.HasPasswordAsync(user);

        return Result<ConnectedAccountsDto>.Success(new ConnectedAccountsDto(
            googleConnected,
            googleConnected ? user.Email : null,
            hasPassword,
            googleConnected && hasPassword,
            user.AvatarPreference,
            user.GoogleAvatarUrl,
            !string.IsNullOrWhiteSpace(user.CustomAvatarStorageKey),
            UserAvatarResolver.ResolveAvatarUrl(user)));
    }

    public async Task<Result<ConnectedAccountsDto>> LinkGoogleAccountAsync(
        Guid userId,
        LinkGoogleAccountRequestDto request,
        string? expectedNonceCookie,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<ConnectedAccountsDto>.Failure(ErrorType.NotFound, "User not found", "User account not found.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        if (roles.Any(r => string.Equals(r, AppRoles.Admin, StringComparison.OrdinalIgnoreCase)))
        {
            return Result<ConnectedAccountsDto>.Failure(
                ErrorType.Forbidden,
                "Administrator linking restricted",
                "Administrator accounts cannot link Google sign-in.");
        }

        var hasPassword = await _userManager.HasPasswordAsync(user);
        if (hasPassword)
        {
            if (string.IsNullOrWhiteSpace(request.CurrentPassword))
            {
                return Result<ConnectedAccountsDto>.Failure(
                    ErrorType.Validation,
                    "Reauthentication required",
                    "Please enter your current password to connect your Google account.");
            }

            var passwordOk = await _userManager.CheckPasswordAsync(user, request.CurrentPassword);
            if (!passwordOk)
            {
                return Result<ConnectedAccountsDto>.Failure(
                    ErrorType.Unauthorized,
                    "Invalid password",
                    "Current password is incorrect.");
            }
        }

        var validationResult = await ValidateGoogleCredentialWithNonceAsync(
            request.IdToken,
            request.Nonce,
            expectedNonceCookie);
        if (!validationResult.IsSuccess || validationResult.Value is null)
        {
            return Result<ConnectedAccountsDto>.Failure(
                validationResult.Error!.Type,
                validationResult.Error.Title,
                validationResult.Error.Detail);
        }

        var payload = validationResult.Value;

        var existingOwner = await _userManager.FindByLoginAsync(GoogleLoginProvider, payload.Subject);
        if (existingOwner is not null)
        {
            if (existingOwner.Id == user.Id)
            {
                return await GetConnectedAccountsAsync(userId, cancellationToken);
            }

            return Result<ConnectedAccountsDto>.Failure(
                ErrorType.Conflict,
                "Google account already linked",
                "This Google account is already connected to another TalentMatch account.");
        }

        var addResult = await _userManager.AddLoginAsync(
            user,
            new UserLoginInfo(GoogleLoginProvider, payload.Subject, GoogleLoginProvider));

        if (!addResult.Succeeded)
        {
            return Result<ConnectedAccountsDto>.Failure(
                ErrorType.Conflict,
                "Unable to connect Google",
                "Failed to associate Google account.");
        }

        user.GoogleAvatarUrl = payload.PictureUrl;
        user.UpdatedAt = DateTime.UtcNow;
        if (string.IsNullOrWhiteSpace(user.CustomAvatarStorageKey))
        {
            user.AvatarUpdatedAt = DateTime.UtcNow;
        }
        await _userManager.UpdateAsync(user);

        _logger.LogInformation("User {UserId} linked Google account.", user.Id);
        return await GetConnectedAccountsAsync(userId, cancellationToken);
    }

    public async Task<Result<ConnectedAccountsDto>> DisconnectGoogleAccountAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<ConnectedAccountsDto>.Failure(ErrorType.NotFound, "User not found", "User account not found.");
        }

        var logins = await _userManager.GetLoginsAsync(user);
        var googleLogin = logins.FirstOrDefault(l => l.LoginProvider == GoogleLoginProvider);
        if (googleLogin is null)
        {
            return await GetConnectedAccountsAsync(userId, cancellationToken);
        }

        var hasPassword = await _userManager.HasPasswordAsync(user);
        if (!hasPassword)
        {
            return Result<ConnectedAccountsDto>.Failure(
                ErrorType.Validation,
                "Cannot disconnect only sign-in method",
                "Set a local password before disconnecting your Google account so you do not lose access.");
        }

        var removeResult = await _userManager.RemoveLoginAsync(user, googleLogin.LoginProvider, googleLogin.ProviderKey);
        if (!removeResult.Succeeded)
        {
            return Result<ConnectedAccountsDto>.Failure(
                ErrorType.Validation,
                "Unable to disconnect Google",
                "Could not remove the Google connection.");
        }

        user.GoogleAvatarUrl = null;
        if (user.AvatarPreference == UserAvatarResolver.PrefGoogle)
        {
            user.AvatarPreference = UserAvatarResolver.PrefAuto;
        }
        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        _logger.LogInformation("User {UserId} disconnected Google account.", user.Id);
        return await GetConnectedAccountsAsync(userId, cancellationToken);
    }

    public async Task<Result<bool>> SetPasswordAsync(
        Guid userId,
        SetPasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "User not found", "User account not found.");
        }

        if (await _userManager.HasPasswordAsync(user))
        {
            return Result<bool>.Failure(
                ErrorType.Validation,
                "Password already exists",
                "Use Change Password to update your existing password.");
        }

        var result = await _userManager.AddPasswordAsync(user, request.NewPassword);
        if (!result.Succeeded)
        {
            var errors = new Dictionary<string, string[]>
            {
                ["newPassword"] = result.Errors.Select(e => e.Description).ToArray()
            };
            return Result<bool>.Failure(
                ErrorType.Validation,
                "Invalid password",
                "Password does not meet security requirements.",
                errors);
        }

        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);
        _logger.LogInformation("Google-only user {UserId} set a local password.", user.Id);
        return Result<bool>.Success(true);
    }

    private async Task<Result<GoogleTokenPayload>> ValidateGoogleCredentialWithNonceAsync(
        string idToken,
        string? requestNonce,
        string? expectedNonceCookie)
    {
        var tokenResult = await _googleTokenValidator.ValidateAsync(idToken);
        if (!tokenResult.IsSuccess || tokenResult.Value is null)
        {
            return tokenResult;
        }

        var payload = tokenResult.Value;

        // Replay protection via JTI
        var jtiKey = $"GoogleJti:{payload.JwtId}";
        if (_cache.TryGetValue(jtiKey, out _))
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Credential already used",
                "This Google sign-in credential has already been used. Please sign in again.");
        }

        // CSRF / Login-CSRF nonce validation
        if (string.IsNullOrWhiteSpace(expectedNonceCookie) ||
            !_cache.TryGetValue<string>($"GoogleNonce:{expectedNonceCookie}", out var cachedNonce) ||
            string.IsNullOrWhiteSpace(cachedNonce) ||
            string.IsNullOrWhiteSpace(payload.Nonce))
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Invalid sign-in session",
                "Your Google sign-in session expired or is invalid. Please try again.");
        }

        var expectedBytes = Encoding.UTF8.GetBytes(cachedNonce);
        var actualBytes = Encoding.UTF8.GetBytes(payload.Nonce);
        if (expectedBytes.Length != actualBytes.Length ||
            !CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes))
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Invalid sign-in nonce",
                "Google sign-in verification failed due to a session mismatch. Please try again.");
        }

        if (!string.IsNullOrWhiteSpace(requestNonce) &&
            !string.Equals(requestNonce, cachedNonce, StringComparison.Ordinal))
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Invalid sign-in nonce",
                "Google sign-in verification failed due to a nonce mismatch.");
        }

        // Consume one-time nonce and record JTI until token expiry
        _cache.Remove($"GoogleNonce:{expectedNonceCookie}");
        var ttl = payload.ExpiresAt > DateTime.UtcNow
            ? payload.ExpiresAt - DateTime.UtcNow
            : TimeSpan.FromMinutes(5);
        _cache.Set(jtiKey, true, ttl);

        return Result<GoogleTokenPayload>.Success(payload);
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
            await MapUserDtoAsync(user, role));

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

    private async Task<UserDto> MapUserDtoAsync(ApplicationUser user, string role)
    {
        var hasPassword = await _userManager.HasPasswordAsync(user);
        var logins = await _userManager.GetLoginsAsync(user);
        var googleConnected = logins.Any(l => l.LoginProvider == GoogleLoginProvider);
        return UserAvatarResolver.ToUserDto(user, role, hasPassword, googleConnected);
    }
}

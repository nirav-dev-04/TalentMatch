using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;

namespace TalentMatch.Application.Interfaces;

public sealed record AuthSessionResult(
    AuthResponseDto Response,
    string RefreshToken,
    DateTime RefreshTokenExpiresAt);

public sealed record GoogleNonceResult(
    GoogleNonceResponseDto Response,
    string NonceCookieId);

public interface IAuthService
{
    Task<Result<AuthSessionResult>> RegisterAsync(
        RegisterRequestDto request,
        CancellationToken cancellationToken = default);

    Task<Result<AuthSessionResult>> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default);

    Task<Result<AuthSessionResult>> RefreshTokenAsync(
        string? rawRefreshToken,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> LogoutAsync(
        string? rawRefreshToken,
        Guid? userId,
        CancellationToken cancellationToken = default);

    Task<Result<UserDto>> GetCurrentUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> ChangePasswordAsync(
        Guid userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> ForgotPasswordAsync(
        ForgotPasswordRequestDto request,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> ResetPasswordAsync(
        ResetPasswordRequestDto request,
        CancellationToken cancellationToken = default);

    GoogleNonceResult IssueGoogleNonce();

    Task<Result<AuthSessionResult>> GoogleAuthenticateAsync(
        GoogleAuthRequestDto request,
        string? expectedNonceCookie,
        CancellationToken cancellationToken = default);

    Task<Result<ConnectedAccountsDto>> GetConnectedAccountsAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<Result<ConnectedAccountsDto>> LinkGoogleAccountAsync(
        Guid userId,
        LinkGoogleAccountRequestDto request,
        string? expectedNonceCookie,
        CancellationToken cancellationToken = default);

    Task<Result<ConnectedAccountsDto>> DisconnectGoogleAccountAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> SetPasswordAsync(
        Guid userId,
        SetPasswordRequestDto request,
        CancellationToken cancellationToken = default);
}

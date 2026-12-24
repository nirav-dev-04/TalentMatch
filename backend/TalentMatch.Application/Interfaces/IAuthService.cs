using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;

namespace TalentMatch.Application.Interfaces;

public sealed record AuthSessionResult(
    AuthResponseDto Response,
    string RefreshToken,
    DateTime RefreshTokenExpiresAt);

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
}

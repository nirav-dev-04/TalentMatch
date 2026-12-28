using TalentMatch.Application.Common;

namespace TalentMatch.Application.Interfaces;

public sealed record GoogleTokenPayload(
    string Subject,
    string Email,
    bool EmailVerified,
    string FullName,
    string? PictureUrl,
    string? Nonce,
    string JwtId,
    DateTime ExpiresAt);

public interface IGoogleTokenValidator
{
    bool IsConfigured { get; }

    Task<Result<GoogleTokenPayload>> ValidateAsync(
        string idToken,
        CancellationToken cancellationToken = default);
}

namespace TalentMatch.Application.Interfaces;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAt) GenerateAccessToken(
        Guid userId,
        string email,
        string fullName,
        string role);

    string GenerateRefreshToken();

    string HashToken(string rawToken);
}

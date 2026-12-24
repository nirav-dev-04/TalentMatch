namespace TalentMatch.Application.DTOs.Auth;

public sealed record UserDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAt);

public sealed record AuthResponseDto(
    string AccessToken,
    DateTime ExpiresAt,
    UserDto User);

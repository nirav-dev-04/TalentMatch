namespace TalentMatch.Application.DTOs.Auth;

public sealed record UserDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAt,
    string? AvatarUrl = null,
    string? GoogleAvatarUrl = null,
    bool HasCustomAvatar = false,
    string AvatarPreference = "Auto",
    bool HasPassword = true,
    bool GoogleConnected = false,
    bool EmailConfirmed = false);

public sealed record AuthResponseDto(
    string AccessToken,
    DateTime ExpiresAt,
    UserDto User);

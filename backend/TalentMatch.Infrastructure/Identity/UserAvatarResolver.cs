using TalentMatch.Application.DTOs.Auth;

namespace TalentMatch.Infrastructure.Identity;

public static class UserAvatarResolver
{
    public const string PrefAuto = "Auto";
    public const string PrefCustom = "Custom";
    public const string PrefGoogle = "Google";
    public const string PrefInitials = "Initials";

    public static string? NormalizePreference(string? preference)
    {
        if (string.Equals(preference, PrefAuto, StringComparison.OrdinalIgnoreCase)) return PrefAuto;
        if (string.Equals(preference, PrefCustom, StringComparison.OrdinalIgnoreCase)) return PrefCustom;
        if (string.Equals(preference, PrefGoogle, StringComparison.OrdinalIgnoreCase)) return PrefGoogle;
        if (string.Equals(preference, PrefInitials, StringComparison.OrdinalIgnoreCase)) return PrefInitials;
        return null;
    }

    public static string? ResolveAvatarUrl(ApplicationUser user)
    {
        var hasCustom = !string.IsNullOrWhiteSpace(user.CustomAvatarStorageKey);
        var hasGoogle = !string.IsNullOrWhiteSpace(user.GoogleAvatarUrl);
        var customUrl = hasCustom
            ? $"/api/profile/avatar/{user.Id}?v={user.AvatarUpdatedAt?.Ticks ?? 0}"
            : null;

        return user.AvatarPreference switch
        {
            PrefCustom => customUrl ?? (hasGoogle ? user.GoogleAvatarUrl : null),
            PrefGoogle => hasGoogle ? user.GoogleAvatarUrl : customUrl,
            PrefInitials => null,
            _ => customUrl ?? (hasGoogle ? user.GoogleAvatarUrl : null),
        };
    }

    public static UserDto ToUserDto(
        ApplicationUser user,
        string role,
        bool hasPassword,
        bool googleConnected)
    {
        var hasCustom = !string.IsNullOrWhiteSpace(user.CustomAvatarStorageKey);
        return new UserDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            role,
            user.IsActive,
            user.CreatedAt,
            ResolveAvatarUrl(user),
            user.GoogleAvatarUrl,
            hasCustom,
            user.AvatarPreference,
            hasPassword,
            googleConnected,
            user.EmailConfirmed);
    }
}

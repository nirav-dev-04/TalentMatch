using System.ComponentModel.DataAnnotations;

namespace TalentMatch.Application.DTOs.Auth;

public sealed record GoogleNonceResponseDto(
    string Nonce,
    bool IsConfigured);

public sealed class GoogleAuthRequestDto
{
    [Required]
    public string IdToken { get; set; } = string.Empty;

    /// <summary>
    /// Explicit user intent: "login" or "register".
    /// </summary>
    [Required]
    public string Intent { get; set; } = "login";

    /// <summary>
    /// Portal role ("Candidate" or "Recruiter"). Required for registration;
    /// used for portal compatibility validation on login.
    /// </summary>
    public string? Role { get; set; }

    public string? Nonce { get; set; }
}

public sealed class LinkGoogleAccountRequestDto
{
    [Required]
    public string IdToken { get; set; } = string.Empty;

    public string? Nonce { get; set; }

    /// <summary>
    /// Required when the user already has a local password (recent reauthentication).
    /// </summary>
    public string? CurrentPassword { get; set; }
}

public sealed class SetPasswordRequestDto
{
    [Required]
    [MinLength(8)]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    [Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
    public string ConfirmNewPassword { get; set; } = string.Empty;
}

public sealed class UpdateAvatarPreferenceDto
{
    [Required]
    public string Preference { get; set; } = "Auto";
}

public sealed record ConnectedAccountsDto(
    bool GoogleConnected,
    string? GoogleEmail,
    bool HasPassword,
    bool CanDisconnectGoogle,
    string AvatarPreference,
    string? GoogleAvatarUrl,
    bool HasCustomAvatar,
    string? AvatarUrl);

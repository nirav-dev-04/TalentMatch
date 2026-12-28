using Microsoft.AspNetCore.Identity;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public string? GoogleAvatarUrl { get; set; }
    public string? CustomAvatarStorageKey { get; set; }
    public string AvatarPreference { get; set; } = "Auto";
    public DateTime? AvatarUpdatedAt { get; set; }

    public ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
}

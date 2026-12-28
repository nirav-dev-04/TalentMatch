using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class ApplicationUserConfiguration : IEntityTypeConfiguration<ApplicationUser>
{
    public void Configure(EntityTypeBuilder<ApplicationUser> builder)
    {
        builder.Property(u => u.FullName)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(u => u.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(u => u.CreatedAt)
            .IsRequired();

        builder.Property(u => u.GoogleAvatarUrl)
            .HasMaxLength(1000);

        builder.Property(u => u.CustomAvatarStorageKey)
            .HasMaxLength(260);

        builder.Property(u => u.AvatarPreference)
            .IsRequired()
            .HasMaxLength(24)
            .HasDefaultValue("Auto");
    }
}

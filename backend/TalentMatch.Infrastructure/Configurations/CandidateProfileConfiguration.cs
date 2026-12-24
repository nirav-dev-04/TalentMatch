using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class CandidateProfileConfiguration : IEntityTypeConfiguration<CandidateProfile>
{
    public void Configure(EntityTypeBuilder<CandidateProfile> builder)
    {
        builder.ToTable("CandidateProfiles");
        builder.HasKey(c => c.Id);

        builder.HasIndex(c => c.UserId).IsUnique();

        builder.Property(c => c.PhoneNumber).HasMaxLength(30);
        builder.Property(c => c.ProfessionalHeadline).HasMaxLength(160);
        builder.Property(c => c.ProfessionalSummary).HasMaxLength(2000);
        builder.Property(c => c.Location).HasMaxLength(120);
        builder.Property(c => c.LinkedInUrl).HasMaxLength(300);
        builder.Property(c => c.GitHubUrl).HasMaxLength(300);
        builder.Property(c => c.PortfolioUrl).HasMaxLength(300);
        builder.Property(c => c.PreferredLocation).HasMaxLength(120);

        builder.Property(c => c.PreferredJobType).HasConversion<string>().HasMaxLength(30);
        builder.Property(c => c.PreferredWorkMode).HasConversion<string>().HasMaxLength(30);
        builder.Property(c => c.ExperienceLevel).HasConversion<string>().HasMaxLength(30);

        builder.HasOne<ApplicationUser>()
            .WithOne()
            .HasForeignKey<CandidateProfile>(c => c.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

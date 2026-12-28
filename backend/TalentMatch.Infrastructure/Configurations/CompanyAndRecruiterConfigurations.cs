using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class CompanyConfiguration : IEntityTypeConfiguration<Company>
{
    public void Configure(EntityTypeBuilder<Company> builder)
    {
        builder.ToTable("Companies");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name).IsRequired().HasMaxLength(160);
        builder.Property(c => c.Description).HasMaxLength(2000);
        builder.Property(c => c.Industry).IsRequired().HasMaxLength(100);
        builder.Property(c => c.Website).HasMaxLength(300);
        builder.Property(c => c.Location).IsRequired().HasMaxLength(120);
        builder.Property(c => c.CompanySize).HasMaxLength(60);
        builder.Property(c => c.ContactEmail).IsRequired().HasMaxLength(256);
        builder.Property(c => c.LogoStoragePath).HasMaxLength(500);
        builder.Property(c => c.VerificationStatus).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(c => c.ConcurrencyStamp).IsRequired().IsConcurrencyToken();

        builder.HasIndex(c => c.Name);
        builder.HasIndex(c => c.VerificationStatus);
    }
}

public sealed class RecruiterProfileConfiguration : IEntityTypeConfiguration<RecruiterProfile>
{
    public void Configure(EntityTypeBuilder<RecruiterProfile> builder)
    {
        builder.ToTable("RecruiterProfiles");
        builder.HasKey(r => r.Id);

        builder.HasIndex(r => r.UserId).IsUnique();
        builder.HasIndex(r => r.CompanyId);

        builder.Property(r => r.Designation).HasMaxLength(120);
        builder.Property(r => r.PhoneNumber).HasMaxLength(30);

        builder.HasOne<ApplicationUser>()
            .WithOne()
            .HasForeignKey<RecruiterProfile>(r => r.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(r => r.Company)
            .WithMany(c => c.Recruiters)
            .HasForeignKey(r => r.CompanyId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

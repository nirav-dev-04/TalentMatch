using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class EducationConfiguration : IEntityTypeConfiguration<Education>
{
    public void Configure(EntityTypeBuilder<Education> builder)
    {
        builder.ToTable("Educations");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Institution).IsRequired().HasMaxLength(160);
        builder.Property(e => e.Degree).IsRequired().HasMaxLength(120);
        builder.Property(e => e.FieldOfStudy).IsRequired().HasMaxLength(120);
        builder.Property(e => e.Grade).HasMaxLength(40);
        builder.Property(e => e.Description).HasMaxLength(1000);

        builder.HasIndex(e => e.CandidateProfileId);

        builder.HasOne(e => e.CandidateProfile)
            .WithMany(c => c.Educations)
            .HasForeignKey(e => e.CandidateProfileId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ExperienceConfiguration : IEntityTypeConfiguration<Experience>
{
    public void Configure(EntityTypeBuilder<Experience> builder)
    {
        builder.ToTable("Experiences");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.CompanyName).IsRequired().HasMaxLength(160);
        builder.Property(e => e.JobTitle).IsRequired().HasMaxLength(120);
        builder.Property(e => e.EmploymentType).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(e => e.Location).HasMaxLength(120);
        builder.Property(e => e.Description).HasMaxLength(2000);

        builder.HasIndex(e => e.CandidateProfileId);

        builder.HasOne(e => e.CandidateProfile)
            .WithMany(c => c.Experiences)
            .HasForeignKey(e => e.CandidateProfileId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

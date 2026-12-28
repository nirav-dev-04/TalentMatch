using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> builder)
    {
        builder.ToTable("Projects");
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Title).IsRequired().HasMaxLength(160);
        builder.Property(p => p.Description).IsRequired().HasMaxLength(2000);
        builder.Property(p => p.Technologies).HasMaxLength(400);
        builder.Property(p => p.GitHubUrl).HasMaxLength(300);
        builder.Property(p => p.LiveUrl).HasMaxLength(300);

        builder.HasIndex(p => p.CandidateProfileId);

        builder.HasOne(p => p.CandidateProfile)
            .WithMany(c => c.Projects)
            .HasForeignKey(p => p.CandidateProfileId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class CertificationConfiguration : IEntityTypeConfiguration<Certification>
{
    public void Configure(EntityTypeBuilder<Certification> builder)
    {
        builder.ToTable("Certifications");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name).IsRequired().HasMaxLength(160);
        builder.Property(c => c.IssuingOrganization).IsRequired().HasMaxLength(160);
        builder.Property(c => c.CredentialId).HasMaxLength(120);
        builder.Property(c => c.CredentialUrl).HasMaxLength(300);

        builder.HasIndex(c => c.CandidateProfileId);

        builder.HasOne(c => c.CandidateProfile)
            .WithMany(p => p.Certifications)
            .HasForeignKey(c => c.CandidateProfileId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class ResumeConfiguration : IEntityTypeConfiguration<Resume>
{
    public void Configure(EntityTypeBuilder<Resume> builder)
    {
        builder.ToTable("Resumes");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.OriginalFileName).IsRequired().HasMaxLength(255);
        builder.Property(r => r.StoredFileName).IsRequired().HasMaxLength(100);
        builder.Property(r => r.StoragePath).IsRequired().HasMaxLength(500);
        builder.Property(r => r.ContentType).IsRequired().HasMaxLength(100);
        builder.Property(r => r.ParsingStatus).IsRequired().HasConversion<string>().HasMaxLength(30);

        builder.HasIndex(r => r.CandidateProfileId);
        builder.HasIndex(r => new { r.CandidateProfileId, r.ContentHash })
            .HasDatabaseName("IX_Resumes_CandidateProfileId_ContentHash");
        builder.HasIndex(r => r.CandidateProfileId)
            .IsUnique()
            .HasFilter("\"IsActive\" = true");

        builder.HasOne(r => r.CandidateProfile)
            .WithMany(c => c.Resumes)
            .HasForeignKey(r => r.CandidateProfileId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

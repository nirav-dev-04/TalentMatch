using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class JobApplicationConfiguration : IEntityTypeConfiguration<JobApplication>
{
    public void Configure(EntityTypeBuilder<JobApplication> builder)
    {
        builder.ToTable("Applications");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.CoverLetter).HasMaxLength(3000);
        builder.Property(a => a.Status).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(a => a.AppliedAt).IsRequired();
        builder.Property(a => a.ConcurrencyStamp).IsRequired().IsConcurrencyToken();

        builder.HasIndex(a => new { a.CandidateProfileId, a.JobId }).IsUnique();
        builder.HasIndex(a => a.JobId);
        builder.HasIndex(a => a.Status);
        builder.HasIndex(a => a.AppliedAt);
        builder.HasIndex(a => new { a.CandidateProfileId, a.AppliedAt })
            .HasDatabaseName("IX_Applications_CandidateProfileId_AppliedAt")
            .IsDescending(false, true);
        builder.HasIndex(a => new { a.JobId, a.Status, a.AppliedAt })
            .HasDatabaseName("IX_Applications_JobId_Status_AppliedAt")
            .IsDescending(false, false, true);

        builder.HasOne(a => a.CandidateProfile)
            .WithMany()
            .HasForeignKey(a => a.CandidateProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Job)
            .WithMany()
            .HasForeignKey(a => a.JobId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Resume)
            .WithMany()
            .HasForeignKey(a => a.ResumeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class ApplicationStatusHistoryConfiguration : IEntityTypeConfiguration<ApplicationStatusHistory>
{
    public void Configure(EntityTypeBuilder<ApplicationStatusHistory> builder)
    {
        builder.ToTable("ApplicationStatusHistory");
        builder.HasKey(h => h.Id);

        builder.Property(h => h.PreviousStatus).HasConversion<string>().HasMaxLength(30);
        builder.Property(h => h.NewStatus).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(h => h.ChangedAt).IsRequired();
        builder.Property(h => h.PublicMessage).HasMaxLength(500);
        builder.Property(h => h.PrivateReason).HasMaxLength(1000);

        builder.HasIndex(h => h.ApplicationId);
        builder.HasIndex(h => h.ChangedAt);
        builder.HasIndex(h => new { h.ApplicationId, h.ChangedAt })
            .HasDatabaseName("IX_ApplicationStatusHistory_ApplicationId_ChangedAt");
        builder.HasIndex(h => new { h.NewStatus, h.ApplicationId })
            .HasDatabaseName("IX_ApplicationStatusHistory_NewStatus_ApplicationId");

        builder.HasOne(h => h.Application)
            .WithMany(a => a.StatusHistory)
            .HasForeignKey(h => h.ApplicationId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class RecruiterNoteConfiguration : IEntityTypeConfiguration<RecruiterNote>
{
    public void Configure(EntityTypeBuilder<RecruiterNote> builder)
    {
        builder.ToTable("RecruiterNotes");
        builder.HasKey(n => n.Id);

        builder.Property(n => n.Content).IsRequired().HasMaxLength(2000);
        builder.Property(n => n.CreatedAt).IsRequired();

        builder.HasIndex(n => n.ApplicationId);
        builder.HasIndex(n => n.RecruiterProfileId);

        builder.HasOne(n => n.Application)
            .WithMany(a => a.RecruiterNotes)
            .HasForeignKey(n => n.ApplicationId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(n => n.RecruiterProfile)
            .WithMany()
            .HasForeignKey(n => n.RecruiterProfileId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

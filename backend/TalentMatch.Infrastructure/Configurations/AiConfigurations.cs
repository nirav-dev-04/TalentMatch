using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class AiProcessingJobConfiguration : IEntityTypeConfiguration<AiProcessingJob>
{
    public void Configure(EntityTypeBuilder<AiProcessingJob> builder)
    {
        builder.ToTable("AiProcessingJobs");
        builder.HasKey(j => j.Id);

        builder.Property(j => j.JobType).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(j => j.Status).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(j => j.SafeErrorCode).HasMaxLength(80);

        builder.HasIndex(j => new { j.Status, j.RetryAfter });
        builder.HasIndex(j => j.ResumeId);
        builder.HasIndex(j => j.JobId);
    }
}

public sealed class AiUsageLogConfiguration : IEntityTypeConfiguration<AiUsageLog>
{
    public void Configure(EntityTypeBuilder<AiUsageLog> builder)
    {
        builder.ToTable("AiUsageLogs");
        builder.HasKey(u => u.Id);

        builder.Property(u => u.ProviderName).IsRequired().HasMaxLength(60);
        builder.Property(u => u.ModelName).IsRequired().HasMaxLength(100);
        builder.Property(u => u.OperationType).IsRequired().HasMaxLength(60);
        builder.Property(u => u.ErrorCode).HasMaxLength(80);

        builder.HasIndex(u => u.RequestedAt);
        builder.HasIndex(u => u.AiProcessingJobId);
    }
}

public sealed class ResumeParseResultConfiguration : IEntityTypeConfiguration<ResumeParseResult>
{
    public void Configure(EntityTypeBuilder<ResumeParseResult> builder)
    {
        builder.ToTable("ResumeParseResults");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.ExtractedDataJson).IsRequired();
        builder.Property(r => r.ProviderName).IsRequired().HasMaxLength(60);
        builder.Property(r => r.ModelName).IsRequired().HasMaxLength(100);
        builder.Property(r => r.ProcessingStatus).IsRequired().HasConversion<string>().HasMaxLength(30);

        builder.HasIndex(r => r.ResumeId);
        builder.HasIndex(r => new { r.ResumeId, r.ApprovedAt })
            .HasDatabaseName("IX_ResumeParseResults_ResumeId_ApprovedAt")
            .IsDescending(false, true);

        builder.HasOne(r => r.Resume)
            .WithMany()
            .HasForeignKey(r => r.ResumeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class MatchResultConfiguration : IEntityTypeConfiguration<MatchResult>
{
    public void Configure(EntityTypeBuilder<MatchResult> builder)
    {
        builder.ToTable("MatchResults");
        builder.HasKey(m => m.Id);

        builder.Property(m => m.Score).HasPrecision(5, 2);
        builder.Property(m => m.ComponentScoresJson).IsRequired();
        builder.Property(m => m.MatchedSkillsJson).IsRequired();
        builder.Property(m => m.UnconfirmedSkillsJson).IsRequired();
        builder.Property(m => m.EvidenceJson).IsRequired();
        builder.Property(m => m.EvidenceCompleteness).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(m => m.Explanation).IsRequired().HasMaxLength(2000);
        builder.Property(m => m.AlgorithmVersion).IsRequired().HasMaxLength(30);

        builder.HasIndex(m => m.ApplicationId);
        builder.HasIndex(m => m.JobId);
        builder.HasIndex(m => new { m.ApplicationId, m.CreatedAt })
            .HasDatabaseName("IX_MatchResults_ApplicationId_CreatedAt")
            .IsDescending(false, true);
        builder.HasIndex(m => new { m.JobId, m.CreatedAt })
            .HasDatabaseName("IX_MatchResults_JobId_CreatedAt")
            .IsDescending(false, true);

        builder.HasOne(m => m.Application)
            .WithMany()
            .HasForeignKey(m => m.ApplicationId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(m => m.Job)
            .WithMany()
            .HasForeignKey(m => m.JobId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(m => m.Resume)
            .WithMany()
            .HasForeignKey(m => m.ResumeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

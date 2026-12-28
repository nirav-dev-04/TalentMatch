using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class JobReportConfiguration : IEntityTypeConfiguration<JobReport>
{
    public void Configure(EntityTypeBuilder<JobReport> builder)
    {
        builder.ToTable("job_reports");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.Reason)
            .HasConversion<string>()
            .HasMaxLength(64)
            .IsRequired();

        builder.Property(r => r.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(r => r.Description)
            .HasMaxLength(2000)
            .IsRequired();

        builder.Property(r => r.ResolutionMessage)
            .HasMaxLength(1000);

        builder.HasIndex(r => r.JobId);
        builder.HasIndex(r => r.ReportedByUserId);
        builder.HasIndex(r => r.Status);
        builder.HasIndex(r => r.CreatedAt);
        builder.HasIndex(r => new { r.Status, r.CreatedAt })
            .HasDatabaseName("IX_job_reports_Status_CreatedAt")
            .IsDescending(false, true);

        builder.HasOne(r => r.Job)
            .WithMany()
            .HasForeignKey(r => r.JobId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_logs");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Action)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(a => a.EntityType)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(a => a.Summary)
            .HasMaxLength(1000)
            .IsRequired();

        builder.Property(a => a.PreviousValue)
            .HasMaxLength(2000);

        builder.Property(a => a.NewValue)
            .HasMaxLength(2000);

        builder.Property(a => a.CorrelationId)
            .HasMaxLength(128);

        builder.HasIndex(a => a.ActorUserId);
        builder.HasIndex(a => a.EntityType);
        builder.HasIndex(a => a.Action);
        builder.HasIndex(a => a.CreatedAt);
        builder.HasIndex(a => new { a.EntityType, a.CreatedAt })
            .HasDatabaseName("IX_audit_logs_EntityType_CreatedAt")
            .IsDescending(false, true);
    }
}

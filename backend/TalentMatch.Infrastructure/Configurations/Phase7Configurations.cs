using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class InterviewConfiguration : IEntityTypeConfiguration<Interview>
{
    public void Configure(EntityTypeBuilder<Interview> builder)
    {
        builder.ToTable("Interviews");
        builder.HasKey(i => i.Id);

        builder.Property(i => i.InterviewerName).IsRequired().HasMaxLength(120);
        builder.Property(i => i.InterviewerEmail).HasMaxLength(256);
        builder.Property(i => i.NormalizedInterviewerKey).IsRequired().HasMaxLength(256);
        builder.Property(i => i.RoundName).IsRequired().HasMaxLength(80);
        builder.Property(i => i.InterviewType).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(i => i.TimeZoneId).IsRequired().HasMaxLength(80);
        builder.Property(i => i.MeetingUrl).HasMaxLength(500);
        builder.Property(i => i.PhysicalLocation).HasMaxLength(300);
        builder.Property(i => i.Instructions).HasMaxLength(2000);
        builder.Property(i => i.Status).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(i => i.CancellationReason).HasMaxLength(500);
        builder.Property(i => i.ConcurrencyStamp).IsRequired().IsConcurrencyToken();

        builder.HasIndex(i => i.ApplicationId);
        builder.HasIndex(i => new { i.Status, i.ScheduledStartAt });
        builder.HasIndex(i => i.NormalizedInterviewerKey);

        builder.HasOne(i => i.Application)
            .WithMany()
            .HasForeignKey(i => i.ApplicationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(i => i.ScheduledByRecruiter)
            .WithMany()
            .HasForeignKey(i => i.ScheduledByRecruiterId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class InterviewFeedbackConfiguration : IEntityTypeConfiguration<InterviewFeedback>
{
    public void Configure(EntityTypeBuilder<InterviewFeedback> builder)
    {
        builder.ToTable("InterviewFeedbacks");
        builder.HasKey(f => f.Id);

        builder.Property(f => f.Strengths).IsRequired().HasMaxLength(2000);
        builder.Property(f => f.ImprovementAreas).IsRequired().HasMaxLength(2000);
        builder.Property(f => f.Comments).IsRequired().HasMaxLength(2000);
        builder.Property(f => f.Recommendation).IsRequired().HasConversion<string>().HasMaxLength(30);

        builder.HasIndex(f => new { f.InterviewId, f.RecruiterProfileId }).IsUnique();

        builder.HasOne(f => f.Interview)
            .WithMany(i => i.Feedbacks)
            .HasForeignKey(f => f.InterviewId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(f => f.RecruiterProfile)
            .WithMany()
            .HasForeignKey(f => f.RecruiterProfileId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class OfferConfiguration : IEntityTypeConfiguration<Offer>
{
    public void Configure(EntityTypeBuilder<Offer> builder)
    {
        builder.ToTable("Offers");
        builder.HasKey(o => o.Id);

        builder.Property(o => o.PositionTitle).IsRequired().HasMaxLength(160);
        builder.Property(o => o.SalaryAmount).HasPrecision(18, 2);
        builder.Property(o => o.SalaryCurrency).IsRequired().HasMaxLength(10);
        builder.Property(o => o.SalaryPeriod).HasConversion<string>().HasMaxLength(20);
        builder.Property(o => o.OfferMessage).HasMaxLength(2000);
        builder.Property(o => o.Status).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(o => o.ConcurrencyStamp).IsRequired().IsConcurrencyToken();

        builder.HasIndex(o => o.ApplicationId);
        builder.HasIndex(o => o.ApplicationId)
            .IsUnique()
            .HasFilter("\"Status\" = 'Issued'");

        builder.HasOne(o => o.Application)
            .WithMany()
            .HasForeignKey(o => o.ApplicationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(o => o.IssuedByRecruiter)
            .WithMany()
            .HasForeignKey(o => o.IssuedByRecruiterId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.ToTable("Notifications");
        builder.HasKey(n => n.Id);

        builder.Property(n => n.Type).IsRequired().HasConversion<string>().HasMaxLength(50);
        builder.Property(n => n.Title).IsRequired().HasMaxLength(160);
        builder.Property(n => n.Message).IsRequired().HasMaxLength(1000);
        builder.Property(n => n.RelatedEntityType).HasMaxLength(60);
        builder.Property(n => n.DeduplicationKey).HasMaxLength(160);

        builder.HasIndex(n => new { n.UserId, n.IsRead, n.CreatedAt });
        builder.HasIndex(n => new { n.UserId, n.DeduplicationKey })
            .IsUnique()
            .HasFilter("\"DeduplicationKey\" IS NOT NULL");

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(n => n.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class JobConfiguration : IEntityTypeConfiguration<Job>
{
    public void Configure(EntityTypeBuilder<Job> builder)
    {
        builder.ToTable("Jobs");
        builder.HasKey(j => j.Id);

        builder.Property(j => j.Title).IsRequired().HasMaxLength(160);
        builder.Property(j => j.Department).HasMaxLength(100);
        builder.Property(j => j.Description).IsRequired().HasMaxLength(5000);
        builder.Property(j => j.Responsibilities).HasMaxLength(4000);
        builder.Property(j => j.Qualifications).HasMaxLength(3000);
        builder.Property(j => j.JobType).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(j => j.WorkMode).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(j => j.ExperienceLevel).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(j => j.Location).IsRequired().HasMaxLength(120);
        builder.Property(j => j.MinimumSalary).HasPrecision(18, 2);
        builder.Property(j => j.MaximumSalary).HasPrecision(18, 2);
        builder.Property(j => j.SalaryCurrency).IsRequired().HasMaxLength(10);
        builder.Property(j => j.SalaryPeriod).HasConversion<string>().HasMaxLength(20);
        builder.Property(j => j.Status).IsRequired().HasConversion<string>().HasMaxLength(30);
        builder.Property(j => j.ConcurrencyStamp).IsRequired().IsConcurrencyToken();

        builder.HasIndex(j => j.CompanyId);
        builder.HasIndex(j => j.Status);
        builder.HasIndex(j => j.PublishedAt);
        builder.HasIndex(j => j.Location);
        builder.HasIndex(j => new { j.PublishedAt, j.CompanyId })
            .HasDatabaseName("IX_Jobs_Public_PublishedAt_CompanyId")
            .IsDescending(true, false)
            .HasFilter("\"Status\" = 'Published' AND \"ModerationStatus\" = 0");
        builder.HasIndex(j => new { j.CompanyId, j.Status, j.CreatedAt })
            .HasDatabaseName("IX_Jobs_CompanyId_Status_CreatedAt")
            .IsDescending(false, false, true);

        builder.HasOne(j => j.Company)
            .WithMany(c => c.Jobs)
            .HasForeignKey(j => j.CompanyId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(j => j.CreatedByRecruiter)
            .WithMany(r => r.CreatedJobs)
            .HasForeignKey(j => j.CreatedByRecruiterId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class JobSkillConfiguration : IEntityTypeConfiguration<JobSkill>
{
    public void Configure(EntityTypeBuilder<JobSkill> builder)
    {
        builder.ToTable("JobSkills");
        builder.HasKey(js => new { js.JobId, js.SkillId });

        builder.HasOne(js => js.Job)
            .WithMany(j => j.JobSkills)
            .HasForeignKey(js => js.JobId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(js => js.Skill)
            .WithMany()
            .HasForeignKey(js => js.SkillId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class SavedJobConfiguration : IEntityTypeConfiguration<SavedJob>
{
    public void Configure(EntityTypeBuilder<SavedJob> builder)
    {
        builder.ToTable("SavedJobs");
        builder.HasKey(sj => new { sj.CandidateProfileId, sj.JobId });

        builder.HasIndex(sj => sj.SavedAt);

        builder.HasOne(sj => sj.CandidateProfile)
            .WithMany()
            .HasForeignKey(sj => sj.CandidateProfileId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(sj => sj.Job)
            .WithMany(j => j.SavedByCandidates)
            .HasForeignKey(sj => sj.JobId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

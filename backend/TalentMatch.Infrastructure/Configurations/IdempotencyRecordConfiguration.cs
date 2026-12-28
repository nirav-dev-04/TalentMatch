using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TalentMatch.Domain.Entities;

namespace TalentMatch.Infrastructure.Configurations;

public sealed class IdempotencyRecordConfiguration : IEntityTypeConfiguration<IdempotencyRecord>
{
    public void Configure(EntityTypeBuilder<IdempotencyRecord> builder)
    {
        builder.ToTable("IdempotencyRecords");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.Operation).IsRequired().HasMaxLength(120);
        builder.Property(r => r.IdempotencyKey).IsRequired().HasMaxLength(128);
        builder.Property(r => r.RequestHash).IsRequired().HasMaxLength(64);
        builder.Property(r => r.Status).IsRequired().HasConversion<string>().HasMaxLength(24);
        builder.Property(r => r.ExpiresAt).IsRequired();

        builder.HasIndex(r => new { r.UserId, r.Operation, r.IdempotencyKey }).IsUnique();
        builder.HasIndex(r => r.ExpiresAt);
    }
}

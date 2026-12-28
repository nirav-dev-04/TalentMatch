using Microsoft.EntityFrameworkCore;
using Npgsql;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class IdempotencyService : IIdempotencyService
{
    private static readonly TimeSpan DefaultTtl = TimeSpan.FromHours(24);
    private readonly AppDbContext _dbContext;

    public IdempotencyService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IdempotencyStartResult> BeginAsync(
        Guid userId,
        string operation,
        string idempotencyKey,
        string requestHash,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var existing = await _dbContext.IdempotencyRecords
            .FirstOrDefaultAsync(r =>
                r.UserId == userId &&
                r.Operation == operation &&
                r.IdempotencyKey == idempotencyKey,
                cancellationToken);

        if (existing is not null)
        {
            return await HandleExistingAsync(existing, requestHash, now, cancellationToken);
        }

        var record = new IdempotencyRecord
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Operation = operation,
            IdempotencyKey = idempotencyKey,
            RequestHash = requestHash,
            Status = IdempotencyStatus.Processing,
            CreatedAt = now,
            ExpiresAt = now.Add(DefaultTtl)
        };

        _dbContext.IdempotencyRecords.Add(record);

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
            return new IdempotencyStartResult(IdempotencyStartOutcome.Started, RecordId: record.Id);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            _dbContext.Entry(record).State = EntityState.Detached;
            var concurrent = await _dbContext.IdempotencyRecords
                .FirstOrDefaultAsync(r =>
                    r.UserId == userId &&
                    r.Operation == operation &&
                    r.IdempotencyKey == idempotencyKey,
                    cancellationToken);

            if (concurrent is null)
            {
                return new IdempotencyStartResult(
                    IdempotencyStartOutcome.Conflict,
                    ConflictTitle: "Idempotency conflict",
                    ConflictDetail: "A concurrent request with the same Idempotency-Key is in progress.");
            }

            return await HandleExistingAsync(concurrent, requestHash, now, cancellationToken);
        }
    }

    public async Task CompleteAsync(
        Guid recordId,
        int statusCode,
        string? responseBodyJson,
        Guid? resourceId = null,
        CancellationToken cancellationToken = default)
    {
        var record = await _dbContext.IdempotencyRecords
            .FirstOrDefaultAsync(r => r.Id == recordId, cancellationToken);
        if (record is null) return;

        record.Status = IdempotencyStatus.Completed;
        record.StatusCode = statusCode;
        record.ResponseBodyJson = responseBodyJson;
        record.ResourceId = resourceId;
        record.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    public async Task FailAsync(
        Guid recordId,
        CancellationToken cancellationToken = default)
    {
        var record = await _dbContext.IdempotencyRecords
            .FirstOrDefaultAsync(r => r.Id == recordId, cancellationToken);
        if (record is null) return;

        record.Status = IdempotencyStatus.Failed;
        record.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);
    }

    private async Task<IdempotencyStartResult> HandleExistingAsync(
        IdempotencyRecord existing,
        string requestHash,
        DateTime now,
        CancellationToken cancellationToken)
    {
        if (!string.Equals(existing.RequestHash, requestHash, StringComparison.Ordinal))
        {
            return new IdempotencyStartResult(
                IdempotencyStartOutcome.Conflict,
                ConflictTitle: "Idempotency key mismatch",
                ConflictDetail: "This Idempotency-Key was already used with a different request payload.");
        }

        if (existing.Status == IdempotencyStatus.Completed && existing.ExpiresAt > now)
        {
            return new IdempotencyStartResult(
                IdempotencyStartOutcome.Replay,
                RecordId: existing.Id,
                StatusCode: existing.StatusCode ?? 200,
                ResponseBodyJson: existing.ResponseBodyJson);
        }

        if (existing.Status == IdempotencyStatus.Processing && existing.ExpiresAt > now)
        {
            return new IdempotencyStartResult(
                IdempotencyStartOutcome.Conflict,
                ConflictTitle: "Request in progress",
                ConflictDetail: "A request with this Idempotency-Key is currently being processed.");
        }

        // Failed or expired: allow safe retry
        existing.Status = IdempotencyStatus.Processing;
        existing.StatusCode = null;
        existing.ResponseBodyJson = null;
        existing.UpdatedAt = now;
        existing.ExpiresAt = now.Add(DefaultTtl);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new IdempotencyStartResult(IdempotencyStartOutcome.Started, RecordId: existing.Id);
    }

    private static bool IsUniqueViolation(DbUpdateException ex) =>
        ex.InnerException is PostgresException pg && pg.SqlState == PostgresErrorCodes.UniqueViolation;
}

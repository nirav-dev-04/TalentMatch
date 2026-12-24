using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class AuditLogService : IAuditLogService
{
    private readonly AppDbContext _dbContext;

    public AuditLogService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task RecordAsync(
        Guid? actorUserId,
        string action,
        string entityType,
        Guid? entityId,
        string summary,
        string? previousValue = null,
        string? newValue = null,
        string? correlationId = null,
        CancellationToken cancellationToken = default)
    {
        var entry = new AuditLog
        {
            Id = Guid.NewGuid(),
            ActorUserId = actorUserId,
            Action = action.Trim(),
            EntityType = entityType.Trim(),
            EntityId = entityId,
            Summary = summary.Length > 1000 ? summary[..1000] : summary,
            PreviousValue = previousValue is null ? null : (previousValue.Length > 2000 ? previousValue[..2000] : previousValue),
            NewValue = newValue is null ? null : (newValue.Length > 2000 ? newValue[..2000] : newValue),
            CorrelationId = correlationId,
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.AuditLogs.Add(entry);
        return Task.CompletedTask;
    }

    public async Task<Result<PagedResult<AuditLogDto>>> GetAuditLogsAsync(
        string? action,
        string? entityType,
        Guid? actorUserId,
        DateTime? startDate,
        DateTime? endDate,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        if (startDate.HasValue && endDate.HasValue && startDate.Value > endDate.Value)
        {
            return Result<PagedResult<AuditLogDto>>.Failure(
                ErrorType.Validation, "Invalid date range", "Start date must be on or before end date.");
        }

        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.AuditLogs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(action))
        {
            var act = action.Trim();
            query = query.Where(a => a.Action == act);
        }

        if (!string.IsNullOrWhiteSpace(entityType))
        {
            var ent = entityType.Trim();
            query = query.Where(a => a.EntityType == ent);
        }

        if (actorUserId.HasValue)
        {
            query = query.Where(a => a.ActorUserId == actorUserId.Value);
        }

        if (startDate.HasValue)
        {
            var startUtc = DateTime.SpecifyKind(startDate.Value.Date, DateTimeKind.Utc);
            query = query.Where(a => a.CreatedAt >= startUtc);
        }

        if (endDate.HasValue)
        {
            var endExclusive = DateTime.SpecifyKind(endDate.Value.Date.AddDays(1), DateTimeKind.Utc);
            query = query.Where(a => a.CreatedAt < endExclusive);
        }

        var total = await query.CountAsync(cancellationToken);
        var rows = await query
            .OrderByDescending(a => a.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync(cancellationToken);

        var actorIds = rows.Where(r => r.ActorUserId.HasValue).Select(r => r.ActorUserId!.Value).Distinct().ToList();
        var actorEmails = actorIds.Count == 0
            ? new Dictionary<Guid, string?>()
            : await _dbContext.Users
                .AsNoTracking()
                .Where(u => actorIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.Email, cancellationToken);

        var items = rows.Select(a => new AuditLogDto(
            a.Id,
            a.ActorUserId,
            a.ActorUserId.HasValue && actorEmails.TryGetValue(a.ActorUserId.Value, out var email) ? email : null,
            a.Action,
            a.EntityType,
            a.EntityId,
            a.Summary,
            a.PreviousValue,
            a.NewValue,
            a.CreatedAt,
            a.CorrelationId)).ToList();

        return Result<PagedResult<AuditLogDto>>.Success(new PagedResult<AuditLogDto>(items, safePage, safeSize, total));
    }
}

namespace TalentMatch.Application.Interfaces;

public enum IdempotencyStartOutcome
{
    Started,
    Replay,
    Conflict
}

public sealed record IdempotencyStartResult(
    IdempotencyStartOutcome Outcome,
    Guid? RecordId = null,
    int? StatusCode = null,
    string? ResponseBodyJson = null,
    string? ConflictTitle = null,
    string? ConflictDetail = null);

public interface IIdempotencyService
{
    Task<IdempotencyStartResult> BeginAsync(
        Guid userId,
        string operation,
        string idempotencyKey,
        string requestHash,
        CancellationToken cancellationToken = default);

    Task CompleteAsync(
        Guid recordId,
        int statusCode,
        string? responseBodyJson,
        Guid? resourceId = null,
        CancellationToken cancellationToken = default);

    Task FailAsync(
        Guid recordId,
        CancellationToken cancellationToken = default);
}

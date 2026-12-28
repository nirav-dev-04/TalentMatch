using TalentMatch.Application.Common;

namespace TalentMatch.Application.Interfaces;

public sealed record StoredAvatarResult(
    string StorageKey,
    string ContentType);

public interface IAvatarStorageService
{
    Task<Result<StoredAvatarResult>> SaveAvatarAsync(
        Stream content,
        string originalFileName,
        long length,
        CancellationToken cancellationToken = default);

    Task<Result<(byte[] Bytes, string ContentType)>> ReadAvatarAsync(
        string storageKey,
        CancellationToken cancellationToken = default);

    Task DeleteAvatarAsync(
        string? storageKey,
        CancellationToken cancellationToken = default);
}

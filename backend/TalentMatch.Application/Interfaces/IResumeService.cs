using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Candidate;

namespace TalentMatch.Application.Interfaces;

public interface ISkillService
{
    Task<IReadOnlyList<SkillDto>> SearchSkillsAsync(string? query, CancellationToken cancellationToken = default);
}

public interface IResumeService
{
    Task<Result<IReadOnlyList<ResumeDto>>> GetMyResumesAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<ResumeDto>> UploadResumeAsync(
        Guid userId,
        string originalFileName,
        string contentType,
        long fileSize,
        Stream fileStream,
        CancellationToken cancellationToken = default);
    Task<Result<ResumeFileResult>> GetResumeFileAsync(Guid userId, Guid resumeId, CancellationToken cancellationToken = default);
    Task<Result<ResumeDto>> ActivateResumeAsync(Guid userId, Guid resumeId, CancellationToken cancellationToken = default);
    Task<Result<bool>> DeleteResumeAsync(Guid userId, Guid resumeId, CancellationToken cancellationToken = default);
}

public interface IFileStorageService
{
    Task<(string StoredFileName, string StoragePath)> SaveResumeAsync(
        Guid candidateProfileId,
        Stream content,
        CancellationToken cancellationToken = default);

    Task<Stream?> OpenReadAsync(string storagePath, CancellationToken cancellationToken = default);

    Task DeleteAsync(string storagePath, CancellationToken cancellationToken = default);
}

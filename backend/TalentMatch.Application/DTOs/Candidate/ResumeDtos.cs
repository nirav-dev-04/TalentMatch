using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record ResumeDto(
    Guid Id,
    string OriginalFileName,
    string ContentType,
    long FileSize,
    bool IsActive,
    ResumeParsingStatus ParsingStatus,
    DateTime UploadedAt);

public sealed record ResumeFileResult(
    Stream Content,
    string OriginalFileName,
    string ContentType);

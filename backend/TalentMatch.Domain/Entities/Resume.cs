using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class Resume : BaseEntity
{
    public Guid CandidateProfileId { get; set; }
    public string OriginalFileName { get; set; } = string.Empty;
    public string StoredFileName { get; set; } = string.Empty;
    public string StoragePath { get; set; } = string.Empty;
    public string ContentType { get; set; } = "application/pdf";
    public long FileSize { get; set; }
    public string? ContentHash { get; set; }
    public bool IsActive { get; set; }
    public ResumeParsingStatus ParsingStatus { get; set; } = ResumeParsingStatus.Pending;
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

    public CandidateProfile CandidateProfile { get; set; } = null!;
}

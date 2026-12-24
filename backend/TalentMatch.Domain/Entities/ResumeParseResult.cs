using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class ResumeParseResult : BaseEntity
{
    public Guid ResumeId { get; set; }
    public string ExtractedDataJson { get; set; } = "{}";
    public string ProviderName { get; set; } = string.Empty;
    public string ModelName { get; set; } = string.Empty;
    public ResumeParsingStatus ProcessingStatus { get; set; } = ResumeParsingStatus.Pending;
    public DateTime? ReviewedAt { get; set; }
    public DateTime? ApprovedAt { get; set; }

    public Resume Resume { get; set; } = null!;
}

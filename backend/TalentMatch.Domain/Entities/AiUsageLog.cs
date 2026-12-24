using TalentMatch.Domain.Common;

namespace TalentMatch.Domain.Entities;

public class AiUsageLog : BaseEntity
{
    public Guid? AiProcessingJobId { get; set; }
    public string ProviderName { get; set; } = string.Empty;
    public string ModelName { get; set; } = string.Empty;
    public string OperationType { get; set; } = string.Empty;
    public int PromptTokens { get; set; }
    public int CompletionTokens { get; set; }
    public int TotalTokens { get; set; }
    public long DurationMs { get; set; }
    public bool Success { get; set; }
    public string? ErrorCode { get; set; }
    public int AttemptNumber { get; set; } = 1;
    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime CompletedAt { get; set; } = DateTime.UtcNow;
}

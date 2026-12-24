using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class AiProcessingJob : BaseEntity
{
    public Guid? ResumeId { get; set; }
    public Guid? JobId { get; set; }
    public AiProcessingJobType JobType { get; set; }
    public AiProcessingJobStatus Status { get; set; } = AiProcessingJobStatus.Pending;
    public int AttemptCount { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string? SafeErrorCode { get; set; }
    public DateTime? RetryAfter { get; set; }
}

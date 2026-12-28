using TalentMatch.Domain.Common;

namespace TalentMatch.Domain.Entities;

public enum IdempotencyStatus
{
    Processing = 0,
    Completed = 1,
    Failed = 2
}

public class IdempotencyRecord : BaseEntity
{
    public Guid UserId { get; set; }
    public string Operation { get; set; } = string.Empty;
    public string IdempotencyKey { get; set; } = string.Empty;
    public string RequestHash { get; set; } = string.Empty;
    public IdempotencyStatus Status { get; set; } = IdempotencyStatus.Processing;
    public int? StatusCode { get; set; }
    public string? ResponseBodyJson { get; set; }
    public Guid? ResourceId { get; set; }
    public DateTime ExpiresAt { get; set; }
}

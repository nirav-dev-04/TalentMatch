using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class ApplicationStatusHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ApplicationId { get; set; }
    public ApplicationStatus? PreviousStatus { get; set; }
    public ApplicationStatus NewStatus { get; set; }
    public Guid ChangedByUserId { get; set; }
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
    public string? PublicMessage { get; set; }
    public string? PrivateReason { get; set; }

    public JobApplication Application { get; set; } = null!;
}

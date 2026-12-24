using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class JobReport : BaseEntity
{
    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public Guid ReportedByUserId { get; set; }
    public JobReportReason Reason { get; set; }
    public string Description { get; set; } = string.Empty;
    public JobReportStatus Status { get; set; } = JobReportStatus.Pending;

    public Guid? ReviewedByAdminId { get; set; }
    public string? ResolutionMessage { get; set; }
    public DateTime? ResolvedAt { get; set; }
}

using TalentMatch.Domain.Common;

namespace TalentMatch.Domain.Entities;

public class RecruiterNote : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Guid RecruiterProfileId { get; set; }
    public string Content { get; set; } = string.Empty;

    public JobApplication Application { get; set; } = null!;
    public RecruiterProfile RecruiterProfile { get; set; } = null!;
}

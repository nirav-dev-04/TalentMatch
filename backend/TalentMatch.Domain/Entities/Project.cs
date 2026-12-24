using TalentMatch.Domain.Common;

namespace TalentMatch.Domain.Entities;

public class Project : BaseEntity
{
    public Guid CandidateProfileId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? Technologies { get; set; }
    public string? GitHubUrl { get; set; }
    public string? LiveUrl { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }

    public CandidateProfile CandidateProfile { get; set; } = null!;
}

namespace TalentMatch.Domain.Entities;

public class SavedJob
{
    public Guid CandidateProfileId { get; set; }
    public Guid JobId { get; set; }
    public DateTime SavedAt { get; set; } = DateTime.UtcNow;

    public CandidateProfile CandidateProfile { get; set; } = null!;
    public Job Job { get; set; } = null!;
}

namespace TalentMatch.Domain.Entities;

public class CandidateSkill
{
    public Guid CandidateProfileId { get; set; }
    public Guid SkillId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public CandidateProfile CandidateProfile { get; set; } = null!;
    public Skill Skill { get; set; } = null!;
}

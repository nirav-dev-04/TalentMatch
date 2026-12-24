using TalentMatch.Domain.Common;

namespace TalentMatch.Domain.Entities;

public class Education : BaseEntity
{
    public Guid CandidateProfileId { get; set; }
    public string Institution { get; set; } = string.Empty;
    public string Degree { get; set; } = string.Empty;
    public string FieldOfStudy { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public bool IsCurrentlyStudying { get; set; }
    public string? Grade { get; set; }
    public string? Description { get; set; }

    public CandidateProfile CandidateProfile { get; set; } = null!;
}

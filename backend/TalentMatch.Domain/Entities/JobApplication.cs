using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class JobApplication : BaseEntity
{
    public Guid CandidateProfileId { get; set; }
    public Guid JobId { get; set; }
    public Guid ResumeId { get; set; }
    public string? CoverLetter { get; set; }
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Applied;
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
    public DateTime? WithdrawnAt { get; set; }
    public Guid ConcurrencyStamp { get; set; } = Guid.NewGuid();

    public CandidateProfile CandidateProfile { get; set; } = null!;
    public Job Job { get; set; } = null!;
    public Resume Resume { get; set; } = null!;
    public ICollection<ApplicationStatusHistory> StatusHistory { get; set; } = new List<ApplicationStatusHistory>();
    public ICollection<RecruiterNote> RecruiterNotes { get; set; } = new List<RecruiterNote>();
}

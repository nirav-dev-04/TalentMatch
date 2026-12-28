using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class Job : BaseEntity
{
    public Guid CompanyId { get; set; }
    public Guid CreatedByRecruiterId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Department { get; set; }
    public string Description { get; set; } = string.Empty;
    public string? Responsibilities { get; set; }
    public string? Qualifications { get; set; }
    public JobType JobType { get; set; }
    public WorkMode WorkMode { get; set; }
    public ExperienceLevel ExperienceLevel { get; set; }
    public int? MinimumExperienceYears { get; set; }
    public int? MaximumExperienceYears { get; set; }
    public string Location { get; set; } = string.Empty;
    public decimal? MinimumSalary { get; set; }
    public decimal? MaximumSalary { get; set; }
    public string SalaryCurrency { get; set; } = "INR";
    public SalaryPeriod? SalaryPeriod { get; set; }
    public int NumberOfVacancies { get; set; } = 1;
    public DateTime? ApplicationDeadline { get; set; }
    public JobStatus Status { get; set; } = JobStatus.Draft;
    public JobModerationStatus ModerationStatus { get; set; } = JobModerationStatus.Normal;
    public string? ModerationReason { get; set; }
    public DateTime? ModeratedAt { get; set; }
    public Guid? ModeratedByUserId { get; set; }
    public DateTime? PublishedAt { get; set; }
    public int RequirementsVersion { get; set; } = 1;
    public Guid ConcurrencyStamp { get; set; } = Guid.NewGuid();

    public Company Company { get; set; } = null!;
    public RecruiterProfile CreatedByRecruiter { get; set; } = null!;
    public ICollection<JobSkill> JobSkills { get; set; } = new List<JobSkill>();
    public ICollection<SavedJob> SavedByCandidates { get; set; } = new List<SavedJob>();
}

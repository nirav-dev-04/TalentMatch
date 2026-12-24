using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class CandidateProfile : BaseEntity
{
    public Guid UserId { get; set; }
    public string? PhoneNumber { get; set; }
    public string? ProfessionalHeadline { get; set; }
    public string? ProfessionalSummary { get; set; }
    public string? Location { get; set; }
    public string? LinkedInUrl { get; set; }
    public string? GitHubUrl { get; set; }
    public string? PortfolioUrl { get; set; }
    public JobType? PreferredJobType { get; set; }
    public WorkMode? PreferredWorkMode { get; set; }
    public string? PreferredLocation { get; set; }
    public ExperienceLevel? ExperienceLevel { get; set; }

    public ICollection<Education> Educations { get; set; } = new List<Education>();
    public ICollection<Experience> Experiences { get; set; } = new List<Experience>();
    public ICollection<CandidateSkill> CandidateSkills { get; set; } = new List<CandidateSkill>();
    public ICollection<Project> Projects { get; set; } = new List<Project>();
    public ICollection<Certification> Certifications { get; set; } = new List<Certification>();
    public ICollection<Resume> Resumes { get; set; } = new List<Resume>();
}

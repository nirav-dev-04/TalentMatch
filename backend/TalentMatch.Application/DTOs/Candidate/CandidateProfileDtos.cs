using System.ComponentModel.DataAnnotations;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record ProfileCompletionDto(
    int Percentage,
    IReadOnlyList<string> CompletedSections,
    IReadOnlyList<string> MissingSections);

public sealed record CandidateProfileDto(
    Guid Id,
    Guid UserId,
    string FullName,
    string Email,
    string? PhoneNumber,
    string? ProfessionalHeadline,
    string? ProfessionalSummary,
    string? Location,
    string? LinkedInUrl,
    string? GitHubUrl,
    string? PortfolioUrl,
    JobType? PreferredJobType,
    WorkMode? PreferredWorkMode,
    string? PreferredLocation,
    ExperienceLevel? ExperienceLevel,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    ProfileCompletionDto Completion,
    IReadOnlyList<SkillDto> Skills,
    IReadOnlyList<EducationDto> Educations,
    IReadOnlyList<ExperienceDto> Experiences,
    IReadOnlyList<ProjectDto> Projects,
    IReadOnlyList<CertificationDto> Certifications,
    IReadOnlyList<ResumeDto> Resumes);

public sealed class UpdateCandidateProfileDto
{
    [StringLength(30, ErrorMessage = "Phone number cannot exceed 30 characters.")]
    public string? PhoneNumber { get; set; }

    [StringLength(160, ErrorMessage = "Professional headline cannot exceed 160 characters.")]
    public string? ProfessionalHeadline { get; set; }

    [StringLength(2000, ErrorMessage = "Professional summary cannot exceed 2000 characters.")]
    public string? ProfessionalSummary { get; set; }

    [StringLength(120, ErrorMessage = "Location cannot exceed 120 characters.")]
    public string? Location { get; set; }

    [Url(ErrorMessage = "LinkedIn URL must be a valid URL.")]
    [StringLength(300)]
    public string? LinkedInUrl { get; set; }

    [Url(ErrorMessage = "GitHub URL must be a valid URL.")]
    [StringLength(300)]
    public string? GitHubUrl { get; set; }

    [Url(ErrorMessage = "Portfolio URL must be a valid URL.")]
    [StringLength(300)]
    public string? PortfolioUrl { get; set; }

    public JobType? PreferredJobType { get; set; }
    public WorkMode? PreferredWorkMode { get; set; }

    [StringLength(120, ErrorMessage = "Preferred location cannot exceed 120 characters.")]
    public string? PreferredLocation { get; set; }

    public ExperienceLevel? ExperienceLevel { get; set; }
}

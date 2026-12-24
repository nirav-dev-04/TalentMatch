using System.ComponentModel.DataAnnotations;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Applications;

public sealed class ApplyJobDto
{
    [Required(ErrorMessage = "Please select a resume.")]
    public Guid ResumeId { get; set; }

    [StringLength(3000, ErrorMessage = "Cover letter cannot exceed 3000 characters.")]
    public string? CoverLetter { get; set; }
}

public sealed class ReapplyDto
{
    public Guid? ResumeId { get; set; }

    [StringLength(3000, ErrorMessage = "Cover letter cannot exceed 3000 characters.")]
    public string? CoverLetter { get; set; }
}

public sealed class UpdateApplicationStatusDto
{
    [Required]
    public ApplicationStatus NewStatus { get; set; }

    [StringLength(500)]
    public string? PublicMessage { get; set; }

    [StringLength(1000)]
    public string? PrivateReason { get; set; }

    public Guid? ExpectedConcurrencyStamp { get; set; }
}

public sealed class UpsertRecruiterNoteDto
{
    [Required(ErrorMessage = "Note content is required.")]
    [StringLength(2000, MinimumLength = 1, ErrorMessage = "Note must be between 1 and 2000 characters.")]
    public string Content { get; set; } = string.Empty;
}

public sealed record CandidateStatusHistoryDto(
    Guid Id,
    ApplicationStatus? PreviousStatus,
    ApplicationStatus NewStatus,
    DateTime ChangedAt,
    string? PublicMessage);

public sealed record RecruiterStatusHistoryDto(
    Guid Id,
    ApplicationStatus? PreviousStatus,
    ApplicationStatus NewStatus,
    Guid ChangedByUserId,
    DateTime ChangedAt,
    string? PublicMessage,
    string? PrivateReason);

public sealed record CandidateApplicationSummaryDto(
    Guid Id,
    Guid JobId,
    string JobTitle,
    Guid CompanyId,
    string CompanyName,
    string JobLocation,
    JobType JobType,
    WorkMode WorkMode,
    Guid ResumeId,
    string ResumeFileName,
    ApplicationStatus Status,
    DateTime AppliedAt,
    DateTime? WithdrawnAt,
    bool CanReapply = false);

public sealed record CandidateApplicationDetailsDto(
    Guid Id,
    Guid JobId,
    string JobTitle,
    Guid CompanyId,
    string CompanyName,
    string JobLocation,
    JobType JobType,
    WorkMode WorkMode,
    Guid ResumeId,
    string ResumeFileName,
    string? CoverLetter,
    ApplicationStatus Status,
    bool CanWithdraw,
    DateTime AppliedAt,
    DateTime? UpdatedAt,
    DateTime? WithdrawnAt,
    IReadOnlyList<CandidateStatusHistoryDto> History,
    bool CanReapply = false);

public sealed record RecruiterNoteDto(
    Guid Id,
    Guid ApplicationId,
    Guid RecruiterProfileId,
    string AuthorName,
    string Content,
    bool IsOwnNote,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed record RecruiterApplicantSummaryDto(
    Guid Id,
    Guid JobId,
    string JobTitle,
    Guid CandidateProfileId,
    string CandidateName,
    string CandidateEmail,
    string? CandidateHeadline,
    string? CandidateLocation,
    ExperienceLevel? ExperienceLevel,
    IReadOnlyList<string> Skills,
    ApplicationStatus Status,
    DateTime AppliedAt,
    Guid ConcurrencyStamp);

public sealed record RecruiterApplicationDetailsDto(
    Guid Id,
    Guid JobId,
    string JobTitle,
    Guid CandidateProfileId,
    string CandidateName,
    string CandidateEmail,
    string? PhoneNumber,
    string? ProfessionalHeadline,
    string? ProfessionalSummary,
    string? Location,
    string? LinkedInUrl,
    string? GitHubUrl,
    string? PortfolioUrl,
    ExperienceLevel? ExperienceLevel,
    Guid ResumeId,
    string ResumeFileName,
    long ResumeFileSize,
    string? CoverLetter,
    ApplicationStatus Status,
    Guid ConcurrencyStamp,
    IReadOnlyList<ApplicationStatus> AllowedNextStatuses,
    DateTime AppliedAt,
    DateTime? UpdatedAt,
    DateTime? WithdrawnAt,
    IReadOnlyList<SkillDto> Skills,
    IReadOnlyList<EducationDto> Educations,
    IReadOnlyList<ExperienceDto> Experiences,
    IReadOnlyList<ProjectDto> Projects,
    IReadOnlyList<CertificationDto> Certifications,
    IReadOnlyList<RecruiterStatusHistoryDto> History,
    IReadOnlyList<RecruiterNoteDto> Notes);

public sealed record PipelineStageGroupDto(
    ApplicationStatus Status,
    int Count,
    IReadOnlyList<RecruiterApplicantSummaryDto> Applications);

public sealed record RecruiterPipelineDto(
    Guid? SelectedJobId,
    int TotalApplications,
    IReadOnlyList<PipelineStageGroupDto> Stages);

public sealed record CandidateDashboardSummaryDto(
    int TotalApplications,
    int UnderReviewApplications,
    int ShortlistedApplications,
    int RejectedApplications,
    IReadOnlyList<CandidateApplicationSummaryDto> RecentApplications,
    int UpcomingInterviews = 0,
    int CompletedInterviews = 0,
    int ReceivedOffers = 0);

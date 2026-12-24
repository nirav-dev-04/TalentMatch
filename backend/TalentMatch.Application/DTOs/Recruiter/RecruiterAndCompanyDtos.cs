using System.ComponentModel.DataAnnotations;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Recruiter;

public sealed record CompanyDto(
    Guid Id,
    string Name,
    string? Description,
    string Industry,
    string? Website,
    string Location,
    string? CompanySize,
    string ContactEmail,
    CompanyVerificationStatus VerificationStatus,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed record PublicCompanyDto(
    Guid Id,
    string Name,
    string? Description,
    string Industry,
    string? Website,
    string Location,
    string? CompanySize,
    CompanyVerificationStatus VerificationStatus);

public sealed class UpsertCompanyDto
{
    [Required(ErrorMessage = "Company name is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [StringLength(2000)]
    public string? Description { get; set; }

    [Required(ErrorMessage = "Industry is required.")]
    [StringLength(100, MinimumLength = 2)]
    public string Industry { get; set; } = string.Empty;

    [Url(ErrorMessage = "Website must be a valid URL.")]
    [StringLength(300)]
    public string? Website { get; set; }

    [Required(ErrorMessage = "Location is required.")]
    [StringLength(120, MinimumLength = 2)]
    public string Location { get; set; } = string.Empty;

    [StringLength(60)]
    public string? CompanySize { get; set; }

    [Required(ErrorMessage = "Contact email is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid contact email.")]
    [StringLength(256)]
    public string ContactEmail { get; set; } = string.Empty;
}

public sealed class UpdateCompanyVerificationDto
{
    [Required]
    public CompanyVerificationStatus VerificationStatus { get; set; }

    [StringLength(1000)]
    public string? Reason { get; set; }
}

public sealed record RecruiterProfileDto(
    Guid Id,
    Guid UserId,
    string FullName,
    string Email,
    Guid? CompanyId,
    string? Designation,
    string? PhoneNumber,
    CompanyDto? Company,
    DateTime CreatedAt);

public sealed class UpdateRecruiterProfileDto
{
    [StringLength(120)]
    public string? Designation { get; set; }

    [StringLength(30)]
    public string? PhoneNumber { get; set; }
}

public sealed record JobApplicantCountDto(
    Guid JobId,
    string JobTitle,
    JobStatus Status,
    int ApplicantCount);

public sealed record RecruiterDashboardDto(
    bool HasCompany,
    CompanyVerificationStatus? CompanyVerificationStatus,
    int TotalJobs,
    int DraftJobs,
    int PublishedJobs,
    int ClosedJobs,
    int ArchivedJobs,
    int TotalApplicants = 0,
    int NewApplications = 0,
    int UnderReviewApplications = 0,
    int ShortlistedApplications = 0,
    int RejectedApplications = 0,
    IReadOnlyList<RecruiterApplicantSummaryDto>? RecentApplications = null,
    IReadOnlyList<JobApplicantCountDto>? JobApplicantCounts = null,
    int UpcomingInterviews = 0,
    int CompletedInterviews = 0,
    int OffersIssued = 0,
    int HiredCandidates = 0);

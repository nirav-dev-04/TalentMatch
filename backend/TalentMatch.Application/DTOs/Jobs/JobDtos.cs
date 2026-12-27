using System.ComponentModel.DataAnnotations;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Jobs;

public sealed record JobSkillDto(
    Guid SkillId,
    string Name,
    string NormalizedName,
    string Category,
    bool IsRequired);

public sealed class JobSkillInputDto
{
    public Guid? SkillId { get; set; }

    [StringLength(80)]
    public string? SkillName { get; set; }

    public bool IsRequired { get; set; } = true;
}

public sealed record RecruiterJobDto(
    Guid Id,
    Guid CompanyId,
    string CompanyName,
    string Title,
    string? Department,
    string Description,
    string? Responsibilities,
    string? Qualifications,
    JobType JobType,
    WorkMode WorkMode,
    ExperienceLevel ExperienceLevel,
    int? MinimumExperienceYears,
    int? MaximumExperienceYears,
    string Location,
    decimal? MinimumSalary,
    decimal? MaximumSalary,
    string SalaryCurrency,
    SalaryPeriod? SalaryPeriod,
    int NumberOfVacancies,
    DateTime? ApplicationDeadline,
    JobStatus Status,
    DateTime? PublishedAt,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    IReadOnlyList<JobSkillDto> Skills);

public sealed record PublicJobDto(
    Guid Id,
    Guid CompanyId,
    string CompanyName,
    string CompanyIndustry,
    string CompanyLocation,
    string? CompanyWebsite,
    string Title,
    string? Department,
    string Description,
    string? Responsibilities,
    string? Qualifications,
    JobType JobType,
    WorkMode WorkMode,
    ExperienceLevel ExperienceLevel,
    int? MinimumExperienceYears,
    int? MaximumExperienceYears,
    string Location,
    decimal? MinimumSalary,
    decimal? MaximumSalary,
    string SalaryCurrency,
    SalaryPeriod? SalaryPeriod,
    int NumberOfVacancies,
    DateTime? ApplicationDeadline,
    DateTime? PublishedAt,
    IReadOnlyList<JobSkillDto> Skills,
    bool IsSaved,
    bool HasApplied = false,
    Guid? ExistingApplicationId = null,
    ApplicationStatus? ExistingApplicationStatus = null);

public sealed class UpsertJobDto
{
    [Required(ErrorMessage = "Job title is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Department { get; set; }

    [Required(ErrorMessage = "Job description is required.")]
    [StringLength(5000, MinimumLength = 10)]
    public string Description { get; set; } = string.Empty;

    [StringLength(4000)]
    public string? Responsibilities { get; set; }

    [StringLength(3000)]
    public string? Qualifications { get; set; }

    [Required]
    public JobType JobType { get; set; } = JobType.FullTime;

    [Required]
    public WorkMode WorkMode { get; set; } = WorkMode.OnSite;

    [Required]
    public ExperienceLevel ExperienceLevel { get; set; } = ExperienceLevel.Junior;

    [Range(0, 50)]
    public int? MinimumExperienceYears { get; set; }

    [Range(0, 50)]
    public int? MaximumExperienceYears { get; set; }

    [Required(ErrorMessage = "Location is required.")]
    [StringLength(120, MinimumLength = 2)]
    public string Location { get; set; } = string.Empty;

    [Range(0, double.MaxValue)]
    public decimal? MinimumSalary { get; set; }

    [Range(0, double.MaxValue)]
    public decimal? MaximumSalary { get; set; }

    [StringLength(10)]
    public string SalaryCurrency { get; set; } = "INR";

    public SalaryPeriod? SalaryPeriod { get; set; }

    [Range(1, 1000, ErrorMessage = "Number of vacancies must be at least 1.")]
    public int NumberOfVacancies { get; set; } = 1;

    public DateTime? ApplicationDeadline { get; set; }

    public List<JobSkillInputDto> Skills { get; set; } = new();
}

public sealed class PublicJobSearchQuery
{
    public string? Q { get; set; }
    public string? Company { get; set; }
    public string? Skills { get; set; }
    public string? Location { get; set; }
    public JobType? JobType { get; set; }
    public string? JobTypes { get; set; }
    public WorkMode? WorkMode { get; set; }
    public string? WorkModes { get; set; }
    public ExperienceLevel? ExperienceLevel { get; set; }
    public string? ExperienceLevels { get; set; }
    public int? PostedWithinDays { get; set; }
    public decimal? MinSalary { get; set; }
    public decimal? MaxSalary { get; set; }
    public SalaryPeriod? SalaryPeriod { get; set; }
    public string? SortBy { get; set; } = "latest";
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 12;
}

public sealed record PublicJobSuggestionsDto(
    IReadOnlyList<string> JobTitles,
    IReadOnlyList<string> Skills,
    IReadOnlyList<string> Companies,
    IReadOnlyList<string> Locations);

public sealed record SavedJobDto(
    Guid JobId,
    DateTime SavedAt,
    bool IsAvailable,
    JobStatus Status,
    PublicJobDto Job);

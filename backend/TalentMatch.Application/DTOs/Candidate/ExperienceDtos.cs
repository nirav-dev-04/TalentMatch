using System.ComponentModel.DataAnnotations;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record ExperienceDto(
    Guid Id,
    string CompanyName,
    string JobTitle,
    JobType EmploymentType,
    string? Location,
    DateOnly StartDate,
    DateOnly? EndDate,
    bool IsCurrentlyWorking,
    string? Description);

public sealed class UpsertExperienceDto
{
    [Required(ErrorMessage = "Company name is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string CompanyName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Job title is required.")]
    [StringLength(120, MinimumLength = 2)]
    public string JobTitle { get; set; } = string.Empty;

    [Required(ErrorMessage = "Employment type is required.")]
    public JobType EmploymentType { get; set; }

    [StringLength(120)]
    public string? Location { get; set; }

    [Required(ErrorMessage = "Start date is required.")]
    public DateOnly StartDate { get; set; }

    public DateOnly? EndDate { get; set; }
    public bool IsCurrentlyWorking { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }
}

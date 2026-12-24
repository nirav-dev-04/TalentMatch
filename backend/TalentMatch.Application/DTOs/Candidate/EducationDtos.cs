using System.ComponentModel.DataAnnotations;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record EducationDto(
    Guid Id,
    string Institution,
    string Degree,
    string FieldOfStudy,
    DateOnly StartDate,
    DateOnly? EndDate,
    bool IsCurrentlyStudying,
    string? Grade,
    string? Description);

public sealed class UpsertEducationDto
{
    [Required(ErrorMessage = "Institution is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string Institution { get; set; } = string.Empty;

    [Required(ErrorMessage = "Degree is required.")]
    [StringLength(120, MinimumLength = 2)]
    public string Degree { get; set; } = string.Empty;

    [Required(ErrorMessage = "Field of study is required.")]
    [StringLength(120, MinimumLength = 2)]
    public string FieldOfStudy { get; set; } = string.Empty;

    [Required(ErrorMessage = "Start date is required.")]
    public DateOnly StartDate { get; set; }

    public DateOnly? EndDate { get; set; }
    public bool IsCurrentlyStudying { get; set; }

    [StringLength(40)]
    public string? Grade { get; set; }

    [StringLength(1000)]
    public string? Description { get; set; }
}

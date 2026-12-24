using System.ComponentModel.DataAnnotations;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record ProjectDto(
    Guid Id,
    string Title,
    string Description,
    string? Technologies,
    string? GitHubUrl,
    string? LiveUrl,
    DateOnly? StartDate,
    DateOnly? EndDate);

public sealed class UpsertProjectDto
{
    [Required(ErrorMessage = "Project title is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Project description is required.")]
    [StringLength(2000, MinimumLength = 5)]
    public string Description { get; set; } = string.Empty;

    [StringLength(400)]
    public string? Technologies { get; set; }

    [Url(ErrorMessage = "GitHub URL must be a valid URL.")]
    [StringLength(300)]
    public string? GitHubUrl { get; set; }

    [Url(ErrorMessage = "Live URL must be a valid URL.")]
    [StringLength(300)]
    public string? LiveUrl { get; set; }

    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}

using System.ComponentModel.DataAnnotations;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record SkillDto(
    Guid Id,
    string Name,
    string NormalizedName,
    string Category);

public sealed class AddCandidateSkillDto
{
    public Guid? SkillId { get; set; }

    [StringLength(80, MinimumLength = 1)]
    public string? SkillName { get; set; }

    [StringLength(60)]
    public string? Category { get; set; }
}

using System.ComponentModel.DataAnnotations;

namespace TalentMatch.Application.DTOs.Candidate;

public sealed record CertificationDto(
    Guid Id,
    string Name,
    string IssuingOrganization,
    DateOnly? IssueDate,
    DateOnly? ExpiryDate,
    string? CredentialId,
    string? CredentialUrl);

public sealed class UpsertCertificationDto
{
    [Required(ErrorMessage = "Certification name is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Issuing organization is required.")]
    [StringLength(160, MinimumLength = 2)]
    public string IssuingOrganization { get; set; } = string.Empty;

    public DateOnly? IssueDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }

    [StringLength(120)]
    public string? CredentialId { get; set; }

    [Url(ErrorMessage = "Credential URL must be a valid URL.")]
    [StringLength(300)]
    public string? CredentialUrl { get; set; }
}

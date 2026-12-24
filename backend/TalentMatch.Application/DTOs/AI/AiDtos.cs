using System.ComponentModel.DataAnnotations;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.AI;

public sealed record PdfExtractionResult(
    bool IsSuccess,
    string Text,
    int PageCount,
    string? ErrorCode = null,
    string? ErrorMessage = null);

public sealed class ParsedEducationItemDto
{
    public string Degree { get; set; } = string.Empty;
    public string Institution { get; set; } = string.Empty;
    public string? FieldOfStudy { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
}

public sealed class ParsedExperienceItemDto
{
    public string CompanyName { get; set; } = string.Empty;
    public string JobTitle { get; set; } = string.Empty;
    public string? EmploymentType { get; set; }
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
    public string? Description { get; set; }
}

public sealed class ParsedProjectItemDto
{
    public string Title { get; set; } = string.Empty;
    public List<string> Technologies { get; set; } = new();
    public string? Description { get; set; }
}

public sealed class ParsedCertificationItemDto
{
    public string Name { get; set; } = string.Empty;
    public string? IssuingOrganization { get; set; }
}

public sealed class ParsedResumeDataDto
{
    public string? ProfessionalSummary { get; set; }
    public List<string> Skills { get; set; } = new();
    public List<ParsedEducationItemDto> Education { get; set; } = new();
    public List<ParsedExperienceItemDto> Experiences { get; set; } = new();
    public List<ParsedProjectItemDto> Projects { get; set; } = new();
    public List<ParsedCertificationItemDto> Certifications { get; set; } = new();
}

public sealed record ResumeProcessingStatusDto(
    Guid ResumeId,
    ResumeParsingStatus ParsingStatus,
    AiProcessingJobStatus? QueueStatus,
    int AttemptCount,
    string? SafeErrorCode,
    DateTime? StartedAt,
    DateTime? CompletedAt,
    DateTime? RetryAfter = null);

public sealed record ResumeParseResultDto(
    Guid Id,
    Guid ResumeId,
    ResumeParsingStatus ProcessingStatus,
    string ProviderName,
    string ModelName,
    ParsedResumeDataDto ExtractedData,
    DateTime CreatedAt,
    DateTime? ReviewedAt,
    DateTime? ApprovedAt);

public sealed class ParseResumeRequestDto
{
    public bool ConsentToExternalProcessing { get; set; } = true;
}

public sealed class ApproveParsedResumeDto
{
    public bool AcceptSummary { get; set; } = true;
    public bool AcceptSkills { get; set; } = true;
    public bool AcceptEducation { get; set; } = true;
    public bool AcceptExperiences { get; set; } = true;
    public bool AcceptProjects { get; set; } = true;
    public bool AcceptCertifications { get; set; } = true;
    public ParsedResumeDataDto EditedData { get; set; } = new();
}

public sealed class GenerateJobDescriptionRequestDto
{
    [Required]
    [StringLength(160, MinimumLength = 2)]
    public string JobTitle { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Department { get; set; }

    public List<string> RequiredSkills { get; set; } = new();
    public List<string> PreferredSkills { get; set; } = new();

    [Required]
    public ExperienceLevel ExperienceLevel { get; set; } = ExperienceLevel.Junior;

    [Required]
    public WorkMode WorkMode { get; set; } = WorkMode.Hybrid;

    [StringLength(1000)]
    public string? AdditionalRequirements { get; set; }
}

public sealed class GeneratedJobDescriptionDto
{
    public string Description { get; set; } = string.Empty;
    public string Responsibilities { get; set; } = string.Empty;
    public string Qualifications { get; set; } = string.Empty;
    public List<string> SuggestedSkills { get; set; } = new();
    public string ProviderName { get; set; } = string.Empty;
    public string ModelName { get; set; } = string.Empty;
}

public sealed class ExtractJobRequirementsRequestDto
{
    [StringLength(5000)]
    public string? DescriptionOverride { get; set; }
}

public sealed class ExtractedJobRequirementsDto
{
    public List<string> RequiredSkills { get; set; } = new();
    public List<string> PreferredSkills { get; set; } = new();
    public int? MinimumExperienceYears { get; set; }
    public string Responsibilities { get; set; } = string.Empty;
    public string Qualifications { get; set; } = string.Empty;
    public string ProviderName { get; set; } = string.Empty;
    public string ModelName { get; set; } = string.Empty;
}

public sealed record AiCompletionRequest(
    string SystemPrompt,
    string UserPrompt,
    string? JsonSchemaName = null,
    object? JsonSchema = null,
    int? MaxCompletionTokens = null);

public sealed record AiCompletionResult(
    string Content,
    int PromptTokens,
    int CompletionTokens,
    int TotalTokens,
    long DurationMs,
    int? ProviderRemainingRequests = null,
    int? ProviderRemainingTokens = null,
    int? RetryAfterSeconds = null);

public sealed record AiQuotaDecision(
    bool Allowed,
    DateTime? RetryAfterUtc = null,
    string? Reason = null);

public sealed record ComponentScoreDto(
    string Criterion,
    decimal WeightPercent,
    decimal? ScorePercent,
    string Status,
    string Detail);

public sealed record MatchResultDto(
    Guid Id,
    Guid ApplicationId,
    Guid JobId,
    Guid ResumeId,
    string CandidateName,
    string JobTitle,
    decimal? Score,
    EvidenceCompleteness EvidenceCompleteness,
    IReadOnlyList<ComponentScoreDto> ComponentScores,
    IReadOnlyList<string> MatchedRequiredSkills,
    IReadOnlyList<string> UnconfirmedRequiredSkills,
    IReadOnlyList<string> MatchedPreferredSkills,
    IReadOnlyList<string> EvidenceItems,
    string Explanation,
    string AlgorithmVersion,
    int JobRequirementsVersion,
    int CurrentJobRequirementsVersion,
    bool IsStale,
    DateTime CreatedAt);

public sealed record JobMatchingOverviewDto(
    Guid JobId,
    string JobTitle,
    int CurrentJobRequirementsVersion,
    AiProcessingJobStatus? BulkJobStatus,
    IReadOnlyList<MatchResultDto> Results);

public sealed record JobRecommendationDto(
    Guid JobId,
    string Title,
    Guid CompanyId,
    string CompanyName,
    string Location,
    JobType JobType,
    WorkMode WorkMode,
    ExperienceLevel ExperienceLevel,
    decimal? RelevanceScore,
    EvidenceCompleteness EvidenceCompleteness,
    IReadOnlyList<string> MatchingSkills,
    IReadOnlyList<string> UnconfirmedSkills,
    string Reason,
    DateTime? PublishedAt);

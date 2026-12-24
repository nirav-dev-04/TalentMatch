using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.Interfaces;

public interface IAiProvider
{
    bool IsConfigured { get; }
    string ProviderName { get; }
    string ModelName { get; }

    Task<Result<string>> GenerateStructuredJsonAsync(
        string systemPrompt,
        string userPrompt,
        CancellationToken cancellationToken = default);

    Task<Result<AiCompletionResult>> GenerateCompletionAsync(
        AiCompletionRequest request,
        CancellationToken cancellationToken = default);
}

public interface IAiQuotaCoordinator
{
    Task<AiQuotaDecision> TryAcquireAsync(
        int estimatedTokens,
        CancellationToken cancellationToken = default);

    void RecordUsage(
        int promptTokens,
        int completionTokens,
        int totalTokens,
        int? providerRemainingRequests = null,
        int? providerRemainingTokens = null);

    void RecordRateLimit(int? retryAfterSeconds);

    (int RequestsUsedToday, int TokensUsedToday, int EstimatedRemainingDailyRequests, int EstimatedRemainingDailyTokens) GetDailyBudgetSnapshot();
}

public interface IPdfTextExtractor
{
    Task<PdfExtractionResult> ExtractTextAsync(
        Stream pdfStream,
        CancellationToken cancellationToken = default);
}

public interface IResumeParser
{
    Task<Result<ResumeProcessingStatusDto>> QueueResumeParsingAsync(
        Guid userId,
        Guid resumeId,
        bool consentToExternalProcessing,
        CancellationToken cancellationToken = default);

    Task<Result<ResumeProcessingStatusDto>> GetResumeStatusAsync(
        Guid userId,
        Guid resumeId,
        CancellationToken cancellationToken = default);

    Task<Result<ResumeParseResultDto>> GetParseResultAsync(
        Guid userId,
        Guid resumeId,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> ApproveParsedDataAsync(
        Guid userId,
        Guid resumeId,
        ApproveParsedResumeDto dto,
        CancellationToken cancellationToken = default);

    Task ProcessQueuedResumeAsync(
        Guid aiJobId,
        CancellationToken cancellationToken = default);
}

public interface IJobDescriptionGenerator
{
    Task<Result<GeneratedJobDescriptionDto>> GenerateAsync(
        Guid userId,
        GenerateJobDescriptionRequestDto request,
        CancellationToken cancellationToken = default);
}

public interface IJobDescriptionParser
{
    Task<Result<ExtractedJobRequirementsDto>> ExtractRequirementsAsync(
        Guid userId,
        Guid jobId,
        ExtractJobRequirementsRequestDto request,
        CancellationToken cancellationToken = default);
}

public interface IMatchingService
{
    Task<Result<MatchResultDto>> MatchApplicationAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<AiProcessingJobStatus>> QueueBulkJobMatchingAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default);

    Task<Result<JobMatchingOverviewDto>> GetJobMatchingResultsAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default);

    Task<Result<MatchResultDto>> GetApplicationMatchDetailsAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task ProcessBulkMatchingJobAsync(
        Guid aiJobId,
        CancellationToken cancellationToken = default);
}

public interface IJobRecommendationService
{
    Task<Result<PagedResult<JobRecommendationDto>>> GetRecommendationsAsync(
        Guid userId,
        string? location,
        JobType? jobType,
        WorkMode? workMode,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
}

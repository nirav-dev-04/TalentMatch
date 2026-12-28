using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.API.Extensions;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;

namespace TalentMatch.API.Controllers;

[ApiController]
public class AiController : ApiControllerBase
{
    private readonly IResumeParser _resumeParser;
    private readonly IJobDescriptionGenerator _jdGenerator;
    private readonly IJobDescriptionParser _jdParser;
    private readonly IMatchingService _matchingService;
    private readonly IJobRecommendationService _recommendationService;
    private readonly IIdempotencyService _idempotencyService;

    public AiController(
        IResumeParser resumeParser,
        IJobDescriptionGenerator jdGenerator,
        IJobDescriptionParser jdParser,
        IMatchingService matchingService,
        IJobRecommendationService recommendationService,
        IIdempotencyService idempotencyService)
    {
        _resumeParser = resumeParser;
        _jdGenerator = jdGenerator;
        _jdParser = jdParser;
        _matchingService = matchingService;
        _recommendationService = recommendationService;
        _idempotencyService = idempotencyService;
    }

    [HttpPost("api/resumes/{id:guid}/parse")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(ResumeProcessingStatusDto), StatusCodes.Status202Accepted)]
    public async Task<IActionResult> ParseResume(
        Guid id,
        [FromBody] ParseResumeRequestDto? request,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var consent = request?.ConsentToExternalProcessing ?? true;
        var result = await _resumeParser.QueueResumeParsingAsync(userId.Value, id, consent, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);

        return Accepted(result.Value);
    }

    [HttpGet("api/resumes/{id:guid}/status")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(ResumeProcessingStatusDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetResumeStatus(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _resumeParser.GetResumeStatusAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/resumes/{id:guid}/parse-result")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(ResumeParseResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetParseResult(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _resumeParser.GetParseResultAsync(userId.Value, id, cancellationToken));
    }

    [HttpPost("api/resumes/{id:guid}/approve-parsed-data")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ApproveParsedData(
        Guid id,
        [FromBody] ApproveParsedResumeDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _resumeParser.ApproveParsedDataAsync(userId.Value, id, dto, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpPost("api/ai/generate-job-description")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(GeneratedJobDescriptionDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GenerateJobDescription(
        [FromBody] GenerateJobDescriptionRequestDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jdGenerator.GenerateAsync(userId.Value, dto, cancellationToken));
    }

    [HttpPost("api/jobs/{id:guid}/extract-requirements")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(ExtractedJobRequirementsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ExtractRequirements(
        Guid id,
        [FromBody] ExtractJobRequirementsRequestDto? dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jdParser.ExtractRequirementsAsync(
            userId.Value, id, dto ?? new ExtractJobRequirementsRequestDto(), cancellationToken));
    }

    [HttpPost("api/applications/{id:guid}/match")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(MatchResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> MatchApplication(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _matchingService.MatchApplicationAsync(userId.Value, id, cancellationToken));
    }

    [HttpPost("api/jobs/{id:guid}/matching/run")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    public async Task<IActionResult> RunBulkMatching(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return await this.ExecuteIdempotentAsync(
            _idempotencyService,
            userId.Value,
            $"POST:/api/jobs/{id}/matching/run",
            new { jobId = id },
            async () =>
            {
                var result = await _matchingService.QueueBulkJobMatchingAsync(userId.Value, id, cancellationToken);
                if (!result.IsSuccess)
                {
                    return (ToProblemResult(result.Error!), null, (int)result.Error!.Type, null);
                }

                var body = new { jobId = id, status = result.Value };
                return (Accepted(body), body, StatusCodes.Status202Accepted, id);
            },
            cancellationToken);
    }

    [HttpGet("api/jobs/{id:guid}/matching/results")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(JobMatchingOverviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetJobMatchingResults(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _matchingService.GetJobMatchingResultsAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/applications/{id:guid}/match-details")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(MatchResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetApplicationMatchDetails(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _matchingService.GetApplicationMatchDetailsAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/candidates/me/recommendations")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(PagedResult<JobRecommendationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecommendations(
        [FromQuery] string? location,
        [FromQuery] JobType? jobType,
        [FromQuery] WorkMode? workMode,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _recommendationService.GetRecommendationsAsync(
            userId.Value, location, jobType, workMode, page, pageSize, cancellationToken));
    }
}

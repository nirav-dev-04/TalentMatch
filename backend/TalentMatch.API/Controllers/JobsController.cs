using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;

namespace TalentMatch.API.Controllers;

[ApiController]
public class JobsController : ApiControllerBase
{
    private readonly IJobService _jobService;

    public JobsController(IJobService jobService)
    {
        _jobService = jobService;
    }

    [HttpPost("api/jobs")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterJobDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateDraftJob(
        [FromBody] UpsertJobDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _jobService.CreateDraftJobAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        return CreatedAtAction(nameof(GetRecruiterJobById), new { id = result.Value.Id }, result.Value);
    }

    [HttpPut("api/jobs/{id:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateJob(
        Guid id,
        [FromBody] UpsertJobDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jobService.UpdateJobAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpPatch("api/jobs/{id:guid}/publish")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> PublishJob(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jobService.PublishJobAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/jobs/{id:guid}/close")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> CloseJob(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jobService.CloseJobAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/jobs/{id:guid}/archive")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ArchiveJob(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jobService.ArchiveJobAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/recruiter/jobs")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(PagedResult<RecruiterJobDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecruiterJobs(
        [FromQuery] string? search,
        [FromQuery] JobStatus? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jobService.GetRecruiterJobsAsync(
            userId.Value, search, status, page, pageSize, cancellationToken));
    }

    [HttpGet("api/recruiter/jobs/{id:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecruiterJobById(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _jobService.GetRecruiterJobByIdAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/jobs")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(PagedResult<PublicJobDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchPublicJobs(
        [FromQuery] PublicJobSearchQuery query,
        CancellationToken cancellationToken)
    {
        var result = await _jobService.SearchPublicJobsAsync(query, TryGetUserId(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("api/jobs/suggestions")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(PublicJobSuggestionsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPublicJobSuggestions(
        [FromQuery] string? q,
        [FromQuery] int limit = 8,
        CancellationToken cancellationToken = default)
    {
        var result = await _jobService.GetPublicJobSuggestionsAsync(q, limit, cancellationToken);
        return Ok(result);
    }

    [HttpGet("api/jobs/{id:guid}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(PublicJobDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPublicJobById(Guid id, CancellationToken cancellationToken)
    {
        return FromResult(await _jobService.GetPublicJobByIdAsync(id, TryGetUserId(), cancellationToken));
    }
}

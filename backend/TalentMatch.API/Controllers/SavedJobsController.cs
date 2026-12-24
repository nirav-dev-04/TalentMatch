using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/candidates/me/saved-jobs")]
[Authorize(Policy = "RequireCandidate")]
public class SavedJobsController : ApiControllerBase
{
    private readonly ISavedJobService _savedJobService;

    public SavedJobsController(ISavedJobService savedJobService)
    {
        _savedJobService = savedJobService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<SavedJobDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSavedJobs(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _savedJobService.GetSavedJobsAsync(userId.Value, cancellationToken));
    }

    [HttpPost("{jobId:guid}")]
    [ProducesResponseType(typeof(SavedJobDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> SaveJob(Guid jobId, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _savedJobService.SaveJobAsync(userId.Value, jobId, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetSavedJobs), result.Value);
    }

    [HttpDelete("{jobId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveSavedJob(Guid jobId, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _savedJobService.RemoveSavedJobAsync(userId.Value, jobId, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }
}

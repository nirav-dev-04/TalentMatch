using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.API.Extensions;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;

namespace TalentMatch.API.Controllers;

[ApiController]
public class ApplicationsController : ApiControllerBase
{
    private readonly IApplicationService _applicationService;
    private readonly IIdempotencyService _idempotencyService;

    public ApplicationsController(
        IApplicationService applicationService,
        IIdempotencyService idempotencyService)
    {
        _applicationService = applicationService;
        _idempotencyService = idempotencyService;
    }

    [HttpPost("api/jobs/{jobId:guid}/apply")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(CandidateApplicationDetailsDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Apply(
        Guid jobId,
        [FromBody] ApplyJobDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return await this.ExecuteIdempotentAsync(
            _idempotencyService,
            userId.Value,
            $"POST:/api/jobs/{jobId}/apply",
            dto,
            async () =>
            {
                var result = await _applicationService.ApplyAsync(userId.Value, jobId, dto, cancellationToken);
                if (!result.IsSuccess || result.Value is null)
                {
                    return (ToProblemResult(result.Error!), null, (int)result.Error!.Type, null);
                }

                var created = CreatedAtAction(nameof(GetCandidateApplicationById), new { id = result.Value.Id }, result.Value);
                return (created, result.Value, StatusCodes.Status201Created, result.Value.Id);
            },
            cancellationToken);
    }

    [HttpGet("api/applications/me")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(PagedResult<CandidateApplicationSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyApplications(
        [FromQuery] string? search,
        [FromQuery] ApplicationStatus? status,
        [FromQuery] string? sortBy = "latest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetCandidateApplicationsAsync(
            userId.Value, search, status, sortBy, page, pageSize, cancellationToken));
    }

    [HttpGet("api/applications/{id:guid}")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(CandidateApplicationDetailsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCandidateApplicationById(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetCandidateApplicationByIdAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/applications/{id:guid}/history")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(IReadOnlyList<CandidateStatusHistoryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCandidateApplicationHistory(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetCandidateApplicationHistoryAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/applications/{id:guid}/withdraw")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(CandidateApplicationDetailsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Withdraw(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.WithdrawAsync(userId.Value, id, cancellationToken));
    }

    [HttpPost("api/applications/{id:guid}/reapply")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(CandidateApplicationDetailsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Reapply(
        Guid id,
        [FromBody] ReapplyDto? dto = null,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return await this.ExecuteIdempotentAsync(
            _idempotencyService,
            userId.Value,
            $"POST:/api/applications/{id}/reapply",
            dto,
            async () =>
            {
                var result = await _applicationService.ReapplyAsync(userId.Value, id, dto, cancellationToken);
                if (!result.IsSuccess || result.Value is null)
                {
                    return (ToProblemResult(result.Error!), null, (int)result.Error!.Type, null);
                }

                return (Ok(result.Value), result.Value, StatusCodes.Status200OK, result.Value.Id);
            },
            cancellationToken);
    }

    [HttpGet("api/recruiter/applications")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(PagedResult<RecruiterApplicantSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecruiterApplications(
        [FromQuery] Guid? jobId,
        [FromQuery] string? search,
        [FromQuery] ApplicationStatus? status,
        [FromQuery] string? skill,
        [FromQuery] string? sortBy = "latest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetRecruiterApplicationsAsync(
            userId.Value, jobId, search, status, skill, sortBy, page, pageSize, cancellationToken));
    }

    [HttpGet("api/jobs/{jobId:guid}/applicants")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(PagedResult<RecruiterApplicantSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetJobApplicants(
        Guid jobId,
        [FromQuery] string? search,
        [FromQuery] ApplicationStatus? status,
        [FromQuery] string? skill,
        [FromQuery] string? sortBy = "latest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetRecruiterApplicationsAsync(
            userId.Value, jobId, search, status, skill, sortBy, page, pageSize, cancellationToken));
    }

    [HttpGet("api/recruiter/applications/{id:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterApplicationDetailsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecruiterApplicationById(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetRecruiterApplicationByIdAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/applications/{id:guid}/status")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterApplicationDetailsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateStatus(
        Guid id,
        [FromBody] UpdateApplicationStatusDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.UpdateStatusAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpGet("api/applications/{id:guid}/resume/download")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> DownloadSubmittedResume(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _applicationService.GetSubmittedResumeFileAsync(userId.Value, id, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        return File(result.Value.Content, result.Value.ContentType, result.Value.OriginalFileName);
    }

    [HttpGet("api/applications/{id:guid}/resume/preview")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> PreviewSubmittedResume(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _applicationService.GetSubmittedResumeFileAsync(userId.Value, id, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        Response.Headers.ContentDisposition = $"inline; filename=\"{Uri.EscapeDataString(result.Value.OriginalFileName)}\"";
        return File(result.Value.Content, result.Value.ContentType);
    }

    [HttpGet("api/applications/{id:guid}/notes")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(IReadOnlyList<RecruiterNoteDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetNotes(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetNotesAsync(userId.Value, id, cancellationToken));
    }

    [HttpPost("api/applications/{id:guid}/notes")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterNoteDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddNote(
        Guid id,
        [FromBody] UpsertRecruiterNoteDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _applicationService.AddNoteAsync(userId.Value, id, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetNotes), new { id }, result.Value);
    }

    [HttpPut("api/applications/{id:guid}/notes/{noteId:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterNoteDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateNote(
        Guid id,
        Guid noteId,
        [FromBody] UpsertRecruiterNoteDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.UpdateNoteAsync(userId.Value, id, noteId, dto, cancellationToken));
    }

    [HttpDelete("api/applications/{id:guid}/notes/{noteId:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteNote(Guid id, Guid noteId, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _applicationService.DeleteNoteAsync(userId.Value, id, noteId, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpGet("api/recruiter/pipeline")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(RecruiterPipelineDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPipeline(
        [FromQuery] Guid? jobId,
        [FromQuery] ApplicationStatus? status,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetPipelineAsync(userId.Value, jobId, status, cancellationToken));
    }
}

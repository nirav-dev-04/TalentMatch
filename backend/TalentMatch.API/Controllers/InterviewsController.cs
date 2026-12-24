using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;

namespace TalentMatch.API.Controllers;

[ApiController]
public class InterviewsController : ApiControllerBase
{
    private readonly IInterviewService _interviewService;

    public InterviewsController(IInterviewService interviewService)
    {
        _interviewService = interviewService;
    }

    [HttpPost("api/applications/{id:guid}/interviews")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> Schedule(
        Guid id,
        [FromBody] ScheduleInterviewDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _interviewService.ScheduleAsync(userId.Value, id, dto, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        return CreatedAtAction(nameof(GetById), new { id = result.Value.Id }, result.Value);
    }

    [HttpGet("api/recruiter/interviews")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(PagedResult<InterviewDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecruiterInterviews(
        [FromQuery] Guid? jobId,
        [FromQuery] InterviewStatus? status,
        [FromQuery] bool? upcomingOnly,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.GetRecruiterInterviewsAsync(
            userId.Value, jobId, status, upcomingOnly, page, pageSize, cancellationToken));
    }

    [HttpGet("api/interviews/{id:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.GetInterviewByIdAsync(userId.Value, id, cancellationToken));
    }

    [HttpPut("api/interviews/{id:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Reschedule(
        Guid id,
        [FromBody] RescheduleInterviewDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.RescheduleAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpPatch("api/interviews/{id:guid}/cancel")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Cancel(
        Guid id,
        [FromBody] CancelInterviewDto? dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.CancelAsync(
            userId.Value, id, dto ?? new CancelInterviewDto(), cancellationToken));
    }

    [HttpPatch("api/interviews/{id:guid}/complete")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkCompleted(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.MarkCompletedAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/interviews/{id:guid}/no-show")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkNoShow(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.MarkNoShowAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/candidates/me/interviews")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(IReadOnlyList<CandidateInterviewDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCandidateInterviews(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.GetCandidateInterviewsAsync(userId.Value, cancellationToken));
    }

    [HttpGet("api/interviews/{id:guid}/feedback")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(IReadOnlyList<InterviewFeedbackDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFeedbacks(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.GetFeedbacksAsync(userId.Value, id, cancellationToken));
    }

    [HttpPost("api/interviews/{id:guid}/feedback")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewFeedbackDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddFeedback(
        Guid id,
        [FromBody] UpsertInterviewFeedbackDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _interviewService.AddFeedbackAsync(userId.Value, id, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);

        return CreatedAtAction(nameof(GetFeedbacks), new { id }, result.Value);
    }

    [HttpPut("api/interviews/{id:guid}/feedback/{feedbackId:guid}")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(InterviewFeedbackDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateFeedback(
        Guid id,
        Guid feedbackId,
        [FromBody] UpsertInterviewFeedbackDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _interviewService.UpdateFeedbackAsync(userId.Value, id, feedbackId, dto, cancellationToken));
    }
}

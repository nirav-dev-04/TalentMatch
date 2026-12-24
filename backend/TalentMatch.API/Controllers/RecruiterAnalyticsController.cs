using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/recruiter/analytics")]
[Authorize(Policy = "RequireRecruiter")]
public sealed class RecruiterAnalyticsController : ApiControllerBase
{
    private readonly IRecruiterAnalyticsService _analyticsService;

    public RecruiterAnalyticsController(IRecruiterAnalyticsService analyticsService)
    {
        _analyticsService = analyticsService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(RecruiterAnalyticsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOverview(
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        [FromQuery] Guid? jobId = null,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _analyticsService.GetOverviewAsync(
            userId.Value, startDate, endDate, jobId, cancellationToken));
    }

    [HttpGet("applications-over-time")]
    [ProducesResponseType(typeof(IReadOnlyList<TimeSeriesPointDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetApplicationsOverTime(
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        [FromQuery] Guid? jobId = null,
        [FromQuery] AnalyticsGroupBy groupBy = AnalyticsGroupBy.Day,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _analyticsService.GetApplicationsOverTimeAsync(
            userId.Value, startDate, endDate, jobId, groupBy, cancellationToken));
    }

    [HttpGet("funnel")]
    [ProducesResponseType(typeof(RecruitmentFunnelDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFunnel(
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        [FromQuery] Guid? jobId = null,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _analyticsService.GetFunnelAsync(
            userId.Value, startDate, endDate, jobId, cancellationToken));
    }

    [HttpGet("job-performance")]
    [ProducesResponseType(typeof(IReadOnlyList<JobPerformanceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetJobPerformance(
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _analyticsService.GetJobPerformanceAsync(
            userId.Value, startDate, endDate, cancellationToken));
    }
}

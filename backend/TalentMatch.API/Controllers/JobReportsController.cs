using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TalentMatch.Application.DTOs.Phase8;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
public sealed class JobReportsController : ApiControllerBase
{
    private readonly IJobReportService _jobReportService;

    public JobReportsController(IJobReportService jobReportService)
    {
        _jobReportService = jobReportService;
    }

    [HttpPost("api/jobs/{id:guid}/report")]
    [Authorize]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(typeof(JobReportSubmittedDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> SubmitReport(
        Guid id,
        [FromBody] CreateJobReportDto dto,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _jobReportService.SubmitReportAsync(userId.Value, id, dto, cancellationToken);
        if (!result.IsSuccess || result.Value is null)
        {
            return ToProblemResult(result.Error!);
        }

        return Created($"/api/admin/reports/{result.Value.Id}", result.Value);
    }
}

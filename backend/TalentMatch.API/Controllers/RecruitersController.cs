using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Authorize(Policy = "RequireRecruiter")]
public class RecruitersController : ApiControllerBase
{
    private readonly IRecruiterService _recruiterService;

    public RecruitersController(IRecruiterService recruiterService)
    {
        _recruiterService = recruiterService;
    }

    [HttpGet("api/recruiters/me")]
    [ProducesResponseType(typeof(RecruiterProfileDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyProfile(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _recruiterService.GetMyProfileAsync(userId.Value, cancellationToken));
    }

    [HttpPut("api/recruiters/me")]
    [ProducesResponseType(typeof(RecruiterProfileDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateMyProfile(
        [FromBody] UpdateRecruiterProfileDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _recruiterService.UpdateMyProfileAsync(userId.Value, dto, cancellationToken));
    }

    [HttpGet("api/recruiter/dashboard")]
    [ProducesResponseType(typeof(RecruiterDashboardDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _recruiterService.GetDashboardAsync(userId.Value, cancellationToken));
    }
}

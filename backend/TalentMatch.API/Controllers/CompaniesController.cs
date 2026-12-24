using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
public class CompaniesController : ApiControllerBase
{
    private readonly ICompanyService _companyService;

    public CompaniesController(ICompanyService companyService)
    {
        _companyService = companyService;
    }

    [HttpPost("api/companies")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(CompanyDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateCompany(
        [FromBody] UpsertCompanyDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _companyService.CreateCompanyAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);

        return CreatedAtAction(nameof(GetMyCompany), result.Value);
    }

    [HttpGet("api/companies/me")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(CompanyDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyCompany(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _companyService.GetMyCompanyAsync(userId.Value, cancellationToken));
    }

    [HttpPut("api/companies/me")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(CompanyDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateMyCompany(
        [FromBody] UpsertCompanyDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _companyService.UpdateMyCompanyAsync(userId.Value, dto, cancellationToken));
    }

    [HttpGet("api/companies/{id:guid}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(PublicCompanyDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPublicCompany(Guid id, CancellationToken cancellationToken)
    {
        return FromResult(await _companyService.GetPublicCompanyAsync(id, cancellationToken));
    }

    [HttpGet("api/companies/{id:guid}/jobs")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(PagedResult<PublicJobDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPublicCompanyJobs(
        Guid id,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        CancellationToken cancellationToken = default)
    {
        return FromResult(await _companyService.GetPublicCompanyJobsAsync(
            id, page, pageSize, TryGetUserId(), cancellationToken));
    }

    [HttpPatch("api/admin/companies/{id:guid}/verification")]
    [Authorize(Policy = "RequireAdmin")]
    [ProducesResponseType(typeof(CompanyDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> VerifyCompany(
        Guid id,
        [FromBody] UpdateCompanyVerificationDto dto,
        CancellationToken cancellationToken)
    {
        var adminUserId = TryGetUserId();
        if (adminUserId is null)
        {
            return Unauthorized();
        }

        return FromResult(await _companyService.VerifyCompanyAsync(
            id, dto.VerificationStatus, adminUserId, dto.Reason, cancellationToken));
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
public class OffersController : ApiControllerBase
{
    private readonly IOfferService _offerService;

    public OffersController(IOfferService offerService)
    {
        _offerService = offerService;
    }

    [HttpPost("api/applications/{id:guid}/offers")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(OfferDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> IssueOffer(
        Guid id,
        [FromBody] IssueOfferDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _offerService.IssueOfferAsync(userId.Value, id, dto, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        return CreatedAtAction(nameof(GetById), new { id = result.Value.Id }, result.Value);
    }

    [HttpGet("api/applications/{id:guid}/offers")]
    [Authorize]
    [ProducesResponseType(typeof(IReadOnlyList<OfferDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetApplicationOffers(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _offerService.GetApplicationOffersAsync(userId.Value, id, cancellationToken));
    }

    [HttpGet("api/candidates/me/offers")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(IReadOnlyList<OfferDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCandidateOffers(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _offerService.GetCandidateOffersAsync(userId.Value, cancellationToken));
    }

    [HttpGet("api/offers/{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(OfferDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _offerService.GetOfferByIdAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/offers/{id:guid}/accept")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(OfferDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Accept(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _offerService.AcceptOfferAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/offers/{id:guid}/decline")]
    [Authorize(Policy = "RequireCandidate")]
    [ProducesResponseType(typeof(OfferDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Decline(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _offerService.DeclineOfferAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/offers/{id:guid}/withdraw")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(typeof(OfferDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Withdraw(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _offerService.WithdrawOfferAsync(userId.Value, id, cancellationToken));
    }

    [HttpPatch("api/applications/{id:guid}/confirm-hire")]
    [Authorize(Policy = "RequireRecruiter")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ConfirmHire(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _offerService.ConfirmHireAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? Ok(new { hired = true }) : ToProblemResult(result.Error!);
    }
}

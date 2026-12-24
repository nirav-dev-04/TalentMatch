using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Authorize(Policy = "RequireCandidate")]
public class ResumesController : ApiControllerBase
{
    private readonly IResumeService _resumeService;

    public ResumesController(IResumeService resumeService)
    {
        _resumeService = resumeService;
    }

    [HttpGet("api/candidates/me/resumes")]
    [ProducesResponseType(typeof(IReadOnlyList<ResumeDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyResumes(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _resumeService.GetMyResumesAsync(userId.Value, cancellationToken));
    }

    [HttpPost("api/candidates/me/resumes")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    [ProducesResponseType(typeof(ResumeDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadResume(
        IFormFile? file,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        if (file is null || file.Length == 0)
        {
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid file",
                detail: "Please select a PDF file to upload.",
                instance: HttpContext.Request.Path);
        }

        await using var stream = file.OpenReadStream();
        var result = await _resumeService.UploadResumeAsync(
            userId.Value,
            file.FileName,
            file.ContentType,
            file.Length,
            stream,
            cancellationToken);

        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetMyResumes), result.Value);
    }

    [HttpGet("api/resumes/{id:guid}/download")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Download(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _resumeService.GetResumeFileAsync(userId.Value, id, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        return File(result.Value.Content, result.Value.ContentType, result.Value.OriginalFileName);
    }

    [HttpGet("api/resumes/{id:guid}/preview")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Preview(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _resumeService.GetResumeFileAsync(userId.Value, id, cancellationToken);
        if (!result.IsSuccess || result.Value is null) return ToProblemResult(result.Error!);

        Response.Headers.ContentDisposition = $"inline; filename=\"{Uri.EscapeDataString(result.Value.OriginalFileName)}\"";
        return File(result.Value.Content, result.Value.ContentType);
    }

    [HttpPatch("api/resumes/{id:guid}/activate")]
    [ProducesResponseType(typeof(ResumeDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Activate(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _resumeService.ActivateResumeAsync(userId.Value, id, cancellationToken));
    }

    [HttpDelete("api/resumes/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _resumeService.DeleteResumeAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/candidates/me")]
[Authorize(Policy = "RequireCandidate")]
public class CandidateController : ApiControllerBase
{
    private readonly ICandidateProfileService _profileService;
    private readonly IApplicationService _applicationService;

    public CandidateController(
        ICandidateProfileService profileService,
        IApplicationService applicationService)
    {
        _profileService = profileService;
        _applicationService = applicationService;
    }

    [HttpGet("dashboard")]
    [ProducesResponseType(typeof(CandidateDashboardSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDashboardSummary(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _applicationService.GetCandidateDashboardSummaryAsync(userId.Value, cancellationToken));
    }

    [HttpGet]
    [ProducesResponseType(typeof(CandidateProfileDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyProfile(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetMyProfileAsync(userId.Value, cancellationToken));
    }

    [HttpPut]
    [ProducesResponseType(typeof(CandidateProfileDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateMyProfile(
        [FromBody] UpdateCandidateProfileDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.UpdateMyProfileAsync(userId.Value, dto, cancellationToken));
    }

    [HttpGet("completion")]
    [ProducesResponseType(typeof(ProfileCompletionDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCompletion(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetProfileCompletionAsync(userId.Value, cancellationToken));
    }

    [HttpGet("educations")]
    [ProducesResponseType(typeof(IReadOnlyList<EducationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEducations(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetEducationsAsync(userId.Value, cancellationToken));
    }

    [HttpPost("educations")]
    [ProducesResponseType(typeof(EducationDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddEducation(
        [FromBody] UpsertEducationDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.AddEducationAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetEducations), result.Value);
    }

    [HttpPut("educations/{id:guid}")]
    [ProducesResponseType(typeof(EducationDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateEducation(
        Guid id,
        [FromBody] UpsertEducationDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.UpdateEducationAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpDelete("educations/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteEducation(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.DeleteEducationAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpGet("experiences")]
    [ProducesResponseType(typeof(IReadOnlyList<ExperienceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExperiences(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetExperiencesAsync(userId.Value, cancellationToken));
    }

    [HttpPost("experiences")]
    [ProducesResponseType(typeof(ExperienceDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddExperience(
        [FromBody] UpsertExperienceDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.AddExperienceAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetExperiences), result.Value);
    }

    [HttpPut("experiences/{id:guid}")]
    [ProducesResponseType(typeof(ExperienceDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateExperience(
        Guid id,
        [FromBody] UpsertExperienceDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.UpdateExperienceAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpDelete("experiences/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteExperience(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.DeleteExperienceAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpGet("skills")]
    [ProducesResponseType(typeof(IReadOnlyList<SkillDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSkills(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetCandidateSkillsAsync(userId.Value, cancellationToken));
    }

    [HttpPost("skills")]
    [ProducesResponseType(typeof(SkillDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddSkill(
        [FromBody] AddCandidateSkillDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.AddCandidateSkillAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetSkills), result.Value);
    }

    [HttpDelete("skills/{skillId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveSkill(Guid skillId, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.RemoveCandidateSkillAsync(userId.Value, skillId, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpGet("projects")]
    [ProducesResponseType(typeof(IReadOnlyList<ProjectDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetProjects(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetProjectsAsync(userId.Value, cancellationToken));
    }

    [HttpPost("projects")]
    [ProducesResponseType(typeof(ProjectDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddProject(
        [FromBody] UpsertProjectDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.AddProjectAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetProjects), result.Value);
    }

    [HttpPut("projects/{id:guid}")]
    [ProducesResponseType(typeof(ProjectDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateProject(
        Guid id,
        [FromBody] UpsertProjectDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.UpdateProjectAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpDelete("projects/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteProject(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.DeleteProjectAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpGet("certifications")]
    [ProducesResponseType(typeof(IReadOnlyList<CertificationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCertifications(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.GetCertificationsAsync(userId.Value, cancellationToken));
    }

    [HttpPost("certifications")]
    [ProducesResponseType(typeof(CertificationDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddCertification(
        [FromBody] UpsertCertificationDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.AddCertificationAsync(userId.Value, dto, cancellationToken);
        if (!result.IsSuccess) return ToProblemResult(result.Error!);
        return CreatedAtAction(nameof(GetCertifications), result.Value);
    }

    [HttpPut("certifications/{id:guid}")]
    [ProducesResponseType(typeof(CertificationDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateCertification(
        Guid id,
        [FromBody] UpsertCertificationDto dto,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _profileService.UpdateCertificationAsync(userId.Value, id, dto, cancellationToken));
    }

    [HttpDelete("certifications/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteCertification(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _profileService.DeleteCertificationAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }
}

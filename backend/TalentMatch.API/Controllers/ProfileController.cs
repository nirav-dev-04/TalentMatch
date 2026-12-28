using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IAvatarStorageService _avatarStorage;

    public ProfileController(
        UserManager<ApplicationUser> userManager,
        IAvatarStorageService avatarStorage)
    {
        _userManager = userManager;
        _avatarStorage = avatarStorage;
    }

    [HttpGet("avatar/{userId:guid}")]
    [AllowAnonymous]
    [ResponseCache(Duration = 3600, Location = ResponseCacheLocation.Any)]
    public async Task<IActionResult> GetAvatar(Guid userId, CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || string.IsNullOrWhiteSpace(user.CustomAvatarStorageKey))
        {
            return NotFound();
        }

        var readResult = await _avatarStorage.ReadAvatarAsync(user.CustomAvatarStorageKey, cancellationToken);
        if (!readResult.IsSuccess)
        {
            return NotFound();
        }

        return File(readResult.Value.Bytes, readResult.Value.ContentType);
    }

    [HttpPost("avatar")]
    [Authorize]
    [RequestSizeLimit(5 * 1024 * 1024)]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadAvatar(IFormFile? file, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        if (file is null || file.Length == 0)
        {
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Missing image file",
                detail: "Please select a JPEG, PNG, or WebP image up to 5 MB.");
        }

        var user = await _userManager.FindByIdAsync(userId.Value.ToString());
        if (user is null) return Unauthorized();

        await using var stream = file.OpenReadStream();
        var saveResult = await _avatarStorage.SaveAvatarAsync(
            stream,
            file.FileName,
            file.Length,
            cancellationToken);

        if (!saveResult.IsSuccess || saveResult.Value is null)
        {
            return Problem(
                statusCode: (int)saveResult.Error!.Type,
                title: saveResult.Error.Title,
                detail: saveResult.Error.Detail);
        }

        var previousKey = user.CustomAvatarStorageKey;
        user.CustomAvatarStorageKey = saveResult.Value.StorageKey;
        user.AvatarPreference = UserAvatarResolver.PrefCustom;
        user.AvatarUpdatedAt = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;

        var updateResult = await _userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
        {
            await _avatarStorage.DeleteAvatarAsync(saveResult.Value.StorageKey, cancellationToken);
            return Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: "Avatar update failed",
                detail: "Unable to save profile photo.");
        }

        if (!string.IsNullOrWhiteSpace(previousKey))
        {
            await _avatarStorage.DeleteAvatarAsync(previousKey, cancellationToken);
        }

        return Ok(await BuildUserDtoAsync(user));
    }

    [HttpDelete("avatar")]
    [Authorize]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteAvatar(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId.Value.ToString());
        if (user is null) return Unauthorized();

        var previousKey = user.CustomAvatarStorageKey;
        user.CustomAvatarStorageKey = null;
        if (user.AvatarPreference == UserAvatarResolver.PrefCustom)
        {
            user.AvatarPreference = UserAvatarResolver.PrefAuto;
        }
        user.AvatarUpdatedAt = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;

        await _userManager.UpdateAsync(user);
        if (!string.IsNullOrWhiteSpace(previousKey))
        {
            await _avatarStorage.DeleteAvatarAsync(previousKey, cancellationToken);
        }

        return Ok(await BuildUserDtoAsync(user));
    }

    [HttpPut("avatar-preference")]
    [Authorize]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateAvatarPreference(
        [FromBody] UpdateAvatarPreferenceDto request)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var normalized = UserAvatarResolver.NormalizePreference(request.Preference);
        if (normalized is null)
        {
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid avatar preference",
                detail: "Preference must be Auto, Custom, Google, or Initials.");
        }

        var user = await _userManager.FindByIdAsync(userId.Value.ToString());
        if (user is null) return Unauthorized();

        user.AvatarPreference = normalized;
        user.AvatarUpdatedAt = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        return Ok(await BuildUserDtoAsync(user));
    }

    private Guid? TryGetUserId()
    {
        var claimValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claimValue, out var userId) ? userId : null;
    }

    private async Task<UserDto> BuildUserDtoAsync(ApplicationUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? AppRoles.Candidate;
        var hasPassword = await _userManager.HasPasswordAsync(user);
        var logins = await _userManager.GetLoginsAsync(user);
        var googleConnected = logins.Any(l => l.LoginProvider == "Google");
        return UserAvatarResolver.ToUserDto(user, role, hasPassword, googleConnected);
    }
}

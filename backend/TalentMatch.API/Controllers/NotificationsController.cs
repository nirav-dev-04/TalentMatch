using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ApiControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<NotificationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetNotifications(
        [FromQuery] bool? unreadOnly,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        return FromResult(await _notificationService.GetMyNotificationsAsync(
            userId.Value, unreadOnly, page, pageSize, cancellationToken));
    }

    [HttpGet("unread-count")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUnreadCount(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _notificationService.GetUnreadCountAsync(userId.Value, cancellationToken);
        return result.IsSuccess ? Ok(new { unreadCount = result.Value }) : ToProblemResult(result.Error!);
    }

    [HttpPatch("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> MarkAsRead(Guid id, CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _notificationService.MarkAsReadAsync(userId.Value, id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    [HttpPatch("read-all")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _notificationService.MarkAllAsReadAsync(userId.Value, cancellationToken);
        return result.IsSuccess ? Ok(new { markedCount = result.Value }) : ToProblemResult(result.Error!);
    }
}

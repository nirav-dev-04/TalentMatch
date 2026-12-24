using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Common;

namespace TalentMatch.API.Controllers;

public abstract class ApiControllerBase : ControllerBase
{
    protected Guid? TryGetUserId()
    {
        var claimValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claimValue, out var userId) ? userId : null;
    }

    protected IActionResult ToProblemResult(ServiceError error)
    {
        var statusCode = (int)error.Type;

        if (error.Errors is not null && error.Errors.Count > 0)
        {
            var validationDetails = new ValidationProblemDetails(error.Errors)
            {
                Status = statusCode,
                Title = error.Title,
                Detail = error.Detail,
                Instance = HttpContext.Request.Path
            };
            return StatusCode(statusCode, validationDetails);
        }

        return Problem(
            statusCode: statusCode,
            title: error.Title,
            detail: error.Detail,
            instance: HttpContext.Request.Path);
    }

    protected IActionResult FromResult<T>(Result<T> result)
    {
        if (!result.IsSuccess)
        {
            return ToProblemResult(result.Error!);
        }

        return Ok(result.Value);
    }
}

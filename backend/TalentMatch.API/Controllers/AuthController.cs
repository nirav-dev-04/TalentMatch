using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TalentMatch.API.Extensions;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private const string RefreshTokenCookieName = "talentmatch_refresh_token";
    private const string GoogleNonceCookieName = "talentmatch_google_nonce";

    private readonly IAuthService _authService;
    private readonly IHostEnvironment _environment;

    public AuthController(IAuthService authService, IHostEnvironment environment)
    {
        _authService = authService;
        _environment = environment;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequestDto request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.RegisterAsync(request, cancellationToken);
        if (!result.IsSuccess || result.Value is null)
        {
            return ToProblemResult(result.Error!);
        }

        SetRefreshTokenCookie(result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        return CreatedAtAction(nameof(Me), result.Value.Response);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status423Locked)]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequestDto request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.LoginAsync(request, cancellationToken);
        if (!result.IsSuccess || result.Value is null)
        {
            return ToProblemResult(result.Error!);
        }

        SetRefreshTokenCookie(result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        return Ok(result.Value.Response);
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Refresh(CancellationToken cancellationToken)
    {
        Request.Cookies.TryGetValue(RefreshTokenCookieName, out var rawRefreshToken);

        var result = await _authService.RefreshTokenAsync(rawRefreshToken, cancellationToken);
        if (!result.IsSuccess || result.Value is null)
        {
            ClearRefreshTokenCookie();
            return ToProblemResult(result.Error!);
        }

        SetRefreshTokenCookie(result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        return Ok(result.Value.Response);
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        Request.Cookies.TryGetValue(RefreshTokenCookieName, out var rawRefreshToken);
        Guid? userId = TryGetUserId();

        await _authService.LogoutAsync(rawRefreshToken, userId, cancellationToken);
        ClearRefreshTokenCookie();

        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Me(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _authService.GetCurrentUserAsync(userId.Value, cancellationToken);
        if (!result.IsSuccess || result.Value is null)
        {
            return ToProblemResult(result.Error!);
        }

        return Ok(result.Value);
    }

    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequestDto request,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _authService.ChangePasswordAsync(userId.Value, request, cancellationToken);
        if (!result.IsSuccess)
        {
            return ToProblemResult(result.Error!);
        }

        ClearRefreshTokenCookie();
        return NoContent();
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ForgotPassword(
        [FromBody] ForgotPasswordRequestDto request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.ForgotPasswordAsync(request, cancellationToken);
        if (!result.IsSuccess)
        {
            return ToProblemResult(result.Error!);
        }

        return Ok(new
        {
            message = "If an account exists for this email address, password reset instructions will be sent."
        });
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ResetPassword(
        [FromBody] ResetPasswordRequestDto request,
        CancellationToken cancellationToken)
    {
        var result = await _authService.ResetPasswordAsync(request, cancellationToken);
        if (!result.IsSuccess)
        {
            return ToProblemResult(result.Error!);
        }

        ClearRefreshTokenCookie();
        return Ok(new { message = "Password has been reset successfully." });
    }

    [HttpGet("google/nonce")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(GoogleNonceResponseDto), StatusCodes.Status200OK)]
    public IActionResult GetGoogleNonce()
    {
        var result = _authService.IssueGoogleNonce();
        var isSecure = Request.IsHttps || !_environment.IsDevelopment();
        Response.Cookies.Append(GoogleNonceCookieName, result.NonceCookieId, new CookieOptions
        {
            HttpOnly = true,
            Secure = isSecure,
            SameSite = _environment.IsDevelopment() ? SameSiteMode.Lax : SameSiteMode.Strict,
            Expires = DateTimeOffset.UtcNow.AddMinutes(10),
            Path = "/api/auth"
        });
        return Ok(result.Response);
    }

    [HttpPost("google")]
    [AllowAnonymous]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> GoogleAuth(
        [FromBody] GoogleAuthRequestDto request,
        CancellationToken cancellationToken)
    {
        Request.Cookies.TryGetValue(GoogleNonceCookieName, out var expectedNonceCookie);
        var result = await _authService.GoogleAuthenticateAsync(request, expectedNonceCookie, cancellationToken);
        Response.Cookies.Delete(GoogleNonceCookieName, new CookieOptions { Path = "/api/auth" });

        if (!result.IsSuccess || result.Value is null)
        {
            return ToProblemResult(result.Error!);
        }

        SetRefreshTokenCookie(result.Value.RefreshToken, result.Value.RefreshTokenExpiresAt);
        return Ok(result.Value.Response);
    }

    [HttpGet("connected-accounts")]
    [Authorize]
    [ProducesResponseType(typeof(ConnectedAccountsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetConnectedAccounts(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _authService.GetConnectedAccountsAsync(userId.Value, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : ToProblemResult(result.Error!);
    }

    [HttpPost("google/link")]
    [Authorize]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(typeof(ConnectedAccountsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> LinkGoogleAccount(
        [FromBody] LinkGoogleAccountRequestDto request,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        Request.Cookies.TryGetValue(GoogleNonceCookieName, out var expectedNonceCookie);
        var result = await _authService.LinkGoogleAccountAsync(userId.Value, request, expectedNonceCookie, cancellationToken);
        Response.Cookies.Delete(GoogleNonceCookieName, new CookieOptions { Path = "/api/auth" });

        return result.IsSuccess ? Ok(result.Value) : ToProblemResult(result.Error!);
    }

    [HttpPost("google/disconnect")]
    [Authorize]
    [ProducesResponseType(typeof(ConnectedAccountsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DisconnectGoogleAccount(CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _authService.DisconnectGoogleAccountAsync(userId.Value, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : ToProblemResult(result.Error!);
    }

    [HttpPost("set-password")]
    [Authorize]
    [EnableRateLimiting(ServiceCollectionExtensions.AuthRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SetPassword(
        [FromBody] SetPasswordRequestDto request,
        CancellationToken cancellationToken)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized();

        var result = await _authService.SetPasswordAsync(userId.Value, request, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblemResult(result.Error!);
    }

    private Guid? TryGetUserId()
    {
        var claimValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claimValue, out var userId) ? userId : null;
    }

    private void SetRefreshTokenCookie(string token, DateTime expiresAt)
    {
        var isSecure = Request.IsHttps || !_environment.IsDevelopment();

        Response.Cookies.Append(RefreshTokenCookieName, token, new CookieOptions
        {
            HttpOnly = true,
            Secure = isSecure,
            SameSite = _environment.IsDevelopment() ? SameSiteMode.Lax : SameSiteMode.Strict,
            Expires = expiresAt,
            Path = "/api/auth"
        });
    }

    private void ClearRefreshTokenCookie()
    {
        var isSecure = Request.IsHttps || !_environment.IsDevelopment();

        Response.Cookies.Delete(RefreshTokenCookieName, new CookieOptions
        {
            HttpOnly = true,
            Secure = isSecure,
            SameSite = _environment.IsDevelopment() ? SameSiteMode.Lax : SameSiteMode.Strict,
            Path = "/api/auth"
        });
    }

    private IActionResult ToProblemResult(ServiceError error)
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
}

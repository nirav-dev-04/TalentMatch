using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using TalentMatch.Application.Common;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.Infrastructure.Identity;

public sealed class GoogleAuthSettings
{
    public const string SectionName = "Authentication:Google";
    public string ClientId { get; set; } = string.Empty;
}

public sealed class GoogleTokenValidator : IGoogleTokenValidator
{
    private const string GoogleCertsUrl = "https://www.googleapis.com/oauth2/v3/certs";
    private const string JwksCacheKey = "GoogleOAuth:Jwks";
    private static readonly string[] ValidIssuers =
    [
        "https://accounts.google.com",
        "accounts.google.com"
    ];

    private readonly GoogleAuthSettings _settings;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IMemoryCache _cache;
    private readonly ILogger<GoogleTokenValidator> _logger;

    public GoogleTokenValidator(
        IOptions<GoogleAuthSettings> options,
        IHttpClientFactory httpClientFactory,
        IMemoryCache cache,
        ILogger<GoogleTokenValidator> logger)
    {
        _settings = options.Value;
        _httpClientFactory = httpClientFactory;
        _cache = cache;
        _logger = logger;
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_settings.ClientId);

    public async Task<Result<GoogleTokenPayload>> ValidateAsync(
        string idToken,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.ServiceUnavailable,
                "Google authentication unavailable",
                "Google sign-in is not configured on this server.");
        }

        if (string.IsNullOrWhiteSpace(idToken))
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Validation,
                "Invalid Google credential",
                "A Google ID token is required.");
        }

        JsonWebKeySet? jwks;
        try
        {
            jwks = await GetJwksAsync(forceRefresh: false, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve Google OAuth public keys.");
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.ServiceUnavailable,
                "Google verification unavailable",
                "Unable to verify Google credentials right now. Please try again.");
        }

        var handler = new JwtSecurityTokenHandler
        {
            MapInboundClaims = false
        };

        var validationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuers = ValidIssuers,
            ValidateAudience = true,
            ValidAudience = _settings.ClientId.Trim(),
            ValidateLifetime = true,
            RequireExpirationTime = true,
            RequireSignedTokens = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKeys = jwks.GetSigningKeys(),
            ClockSkew = TimeSpan.FromMinutes(2)
        };

        ClaimsPrincipal principal;
        SecurityToken validatedToken;
        try
        {
            principal = handler.ValidateToken(idToken, validationParameters, out validatedToken);
        }
        catch (SecurityTokenInvalidSignatureException)
        {
            // Retry once with refreshed JWKS in case Google rotated keys
            try
            {
                jwks = await GetJwksAsync(forceRefresh: true, cancellationToken);
                validationParameters.IssuerSigningKeys = jwks.GetSigningKeys();
                principal = handler.ValidateToken(idToken, validationParameters, out validatedToken);
            }
            catch (Exception retryEx)
            {
                _logger.LogWarning(retryEx, "Google ID token signature validation failed.");
                return Result<GoogleTokenPayload>.Failure(
                    ErrorType.Unauthorized,
                    "Invalid Google credential",
                    "The Google sign-in token signature could not be verified.");
            }
        }
        catch (SecurityTokenExpiredException)
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Expired Google credential",
                "Your Google sign-in session expired. Please try again.");
        }
        catch (SecurityTokenException ex)
        {
            _logger.LogWarning(ex, "Google ID token validation failed.");
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Invalid Google credential",
                "The Google sign-in token failed validation.");
        }

        var sub = principal.FindFirstValue("sub");
        var email = principal.FindFirstValue("email");
        var emailVerifiedRaw = principal.FindFirstValue("email_verified");
        var emailVerified = string.Equals(emailVerifiedRaw, "true", StringComparison.OrdinalIgnoreCase);

        if (string.IsNullOrWhiteSpace(sub) || string.IsNullOrWhiteSpace(email))
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized,
                "Incomplete Google identity",
                "The Google credential is missing required identity claims.");
        }

        if (!emailVerified)
        {
            return Result<GoogleTokenPayload>.Failure(
                ErrorType.Forbidden,
                "Unverified Google email",
                "Your Google email address must be verified before signing in.");
        }

        var fullName = principal.FindFirstValue("name")?.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
        {
            fullName = email.Split('@')[0];
        }

        var picture = principal.FindFirstValue("picture")?.Trim();
        if (!string.IsNullOrWhiteSpace(picture) &&
            (!Uri.TryCreate(picture, UriKind.Absolute, out var picUri) ||
             picUri.Scheme != Uri.UriSchemeHttps))
        {
            picture = null;
        }

        var nonce = principal.FindFirstValue("nonce");
        var jti = principal.FindFirstValue("jti") ?? validatedToken.Id ?? Guid.NewGuid().ToString("N");
        var expiresAt = validatedToken.ValidTo == DateTime.MinValue
            ? DateTime.UtcNow.AddMinutes(15)
            : DateTime.SpecifyKind(validatedToken.ValidTo, DateTimeKind.Utc);

        return Result<GoogleTokenPayload>.Success(new GoogleTokenPayload(
            sub,
            email.Trim().ToLowerInvariant(),
            emailVerified,
            fullName,
            picture,
            nonce,
            jti,
            expiresAt));
    }

    private async Task<JsonWebKeySet> GetJwksAsync(bool forceRefresh, CancellationToken cancellationToken)
    {
        if (!forceRefresh && _cache.TryGetValue<JsonWebKeySet>(JwksCacheKey, out var cached) && cached is not null)
        {
            return cached;
        }

        var client = _httpClientFactory.CreateClient("GoogleOAuth");
        var json = await client.GetStringAsync(GoogleCertsUrl, cancellationToken);
        var jwks = new JsonWebKeySet(json);
        _cache.Set(JwksCacheKey, jwks, TimeSpan.FromHours(6));
        return jwks;
    }
}

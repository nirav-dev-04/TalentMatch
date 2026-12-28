using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Tests;

/// <summary>
/// Controlled test double for Google ID token validation.
/// Token format: "valid:{sub}:{email}:{name}:{pictureUrl}" or error keywords ("invalid", "expired", "wrong_issuer", "wrong_audience", "missing_claims", "unverified_email").
/// </summary>
public sealed class FakeGoogleTokenValidator : IGoogleTokenValidator
{
    public bool IsConfigured => true;
    public Func<string, string?>? NonceResolver { get; set; }

    public Task<Result<GoogleTokenPayload>> ValidateAsync(
        string idToken,
        CancellationToken cancellationToken = default)
    {
        if (idToken == "invalid")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized, "Invalid Google credential", "Signature failed."));
        }
        if (idToken == "expired")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized, "Expired Google credential", "Token expired."));
        }
        if (idToken == "wrong_issuer")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized, "Invalid Google credential", "Issuer mismatch."));
        }
        if (idToken == "wrong_audience")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized, "Invalid Google credential", "Audience mismatch."));
        }
        if (idToken == "missing_claims")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized, "Incomplete Google identity", "Missing sub or email."));
        }
        if (idToken == "unverified_email")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Forbidden, "Unverified Google email", "Email not verified."));
        }

        // Format: valid|sub|email|name|picture|nonce|jti
        var parts = idToken.Split('|');
        if (parts.Length < 7 || parts[0] != "valid")
        {
            return Task.FromResult(Result<GoogleTokenPayload>.Failure(
                ErrorType.Unauthorized, "Invalid Google credential", "Malformed test token."));
        }

        var picture = string.IsNullOrWhiteSpace(parts[4]) ? null : parts[4];
        return Task.FromResult(Result<GoogleTokenPayload>.Success(new GoogleTokenPayload(
            parts[1],
            parts[2],
            true,
            parts[3],
            picture,
            parts[5],
            parts[6],
            DateTime.UtcNow.AddMinutes(10))));
    }
}

public class GoogleAuthTestFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"TalentMatchGoogleTests_{Guid.NewGuid()}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = "Host=localhost;Port=5432;Database=talentmatch_test;Username=postgres;Password=test",
                ["Jwt:SecretKey"] = "TestOnlySigningKey_MustBeAtLeast32CharactersLong_123456",
                ["Jwt:Issuer"] = "TalentMatch.API",
                ["Jwt:Audience"] = "TalentMatch.Client",
                ["Jwt:AccessTokenExpirationMinutes"] = "15",
                ["Jwt:RefreshTokenExpirationDays"] = "7",
                ["Storage:ResumePath"] = Path.Combine(Path.GetTempPath(), "TalentMatchTestResumes", _dbName),
                ["Storage:AvatarPath"] = Path.Combine(Path.GetTempPath(), "TalentMatchTestAvatars", _dbName),
                ["Authentication:Google:ClientId"] = "test-google-client-id.apps.googleusercontent.com"
            });
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_dbName));

            services.RemoveAll<IGoogleTokenValidator>();
            services.AddSingleton<IGoogleTokenValidator, FakeGoogleTokenValidator>();
        });
    }
}

public class GoogleAuthAndAvatarTests : IClassFixture<GoogleAuthTestFactory>
{
    private readonly GoogleAuthTestFactory _factory;

    public GoogleAuthAndAvatarTests(GoogleAuthTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithCookies() =>
        _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

    private static async Task<string> GetNonceAsync(HttpClient client)
    {
        var resp = await client.GetAsync("/api/auth/google/nonce");
        resp.EnsureSuccessStatusCode();
        var dto = await resp.Content.ReadFromJsonAsync<GoogleNonceResponseDto>();
        Assert.NotNull(dto);
        Assert.True(dto.IsConfigured);
        return dto.Nonce;
    }

    private static byte[] CreateValidPngBytes()
    {
        // Minimal valid 64x64 PNG header (magic + IHDR with width=64, height=64)
        var bytes = new byte[32];
        byte[] sig = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
        sig.CopyTo(bytes, 0);
        // IHDR length 13
        bytes[11] = 13;
        bytes[12] = (byte)'I'; bytes[13] = (byte)'H'; bytes[14] = (byte)'D'; bytes[15] = (byte)'R';
        // width = 64
        bytes[19] = 64;
        // height = 64
        bytes[23] = 64;
        return bytes;
    }

    [Fact]
    public async Task GoogleRegister_Candidate_And_ReturningLogin_Succeeds_WithRealAvatarUrl()
    {
        using var client = CreateClientWithCookies();
        var sub = $"google-cand-{Guid.NewGuid():N}";
        var email = $"g_cand_{Guid.NewGuid():N}@example.com";
        var pic = "https://lh3.googleusercontent.com/a/test-photo=s96-c";

        var nonce1 = await GetNonceAsync(client);
        var regResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Aarav Shah|{pic}|{nonce1}|jti-{Guid.NewGuid():N}",
            Intent = "register",
            Role = AppRoles.Candidate,
            Nonce = nonce1
        });

        Assert.Equal(HttpStatusCode.OK, regResp.StatusCode);
        var auth = await regResp.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        Assert.Equal(AppRoles.Candidate, auth.User.Role);
        Assert.Equal(pic, auth.User.AvatarUrl);
        Assert.True(auth.User.GoogleConnected);
        Assert.False(auth.User.HasPassword);

        // Duplicate registration with same Google account is rejected
        var nonceDup = await GetNonceAsync(client);
        var dupResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Aarav Shah|{pic}|{nonceDup}|jti-{Guid.NewGuid():N}",
            Intent = "register",
            Role = AppRoles.Candidate,
            Nonce = nonceDup
        });
        Assert.Equal(HttpStatusCode.Conflict, dupResp.StatusCode);

        // Wrong-role portal login is rejected
        var nonceWrong = await GetNonceAsync(client);
        var wrongRoleResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Aarav Shah|{pic}|{nonceWrong}|jti-{Guid.NewGuid():N}",
            Intent = "login",
            Role = AppRoles.Recruiter,
            Nonce = nonceWrong
        });
        Assert.Equal(HttpStatusCode.Forbidden, wrongRoleResp.StatusCode);

        // Returning login on Candidate portal succeeds
        var nonceLogin = await GetNonceAsync(client);
        var loginResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Aarav Shah|{pic}|{nonceLogin}|jti-{Guid.NewGuid():N}",
            Intent = "login",
            Role = AppRoles.Candidate,
            Nonce = nonceLogin
        });
        Assert.Equal(HttpStatusCode.OK, loginResp.StatusCode);
    }

    [Fact]
    public async Task GoogleRegister_Recruiter_And_AdminRejection_Enforced()
    {
        using var client = CreateClientWithCookies();
        var sub = $"google-rec-{Guid.NewGuid():N}";
        var email = $"g_rec_{Guid.NewGuid():N}@example.com";

        var nonce1 = await GetNonceAsync(client);
        var regResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Priya Mehta||{nonce1}|jti-{Guid.NewGuid():N}",
            Intent = "register",
            Role = AppRoles.Recruiter,
            Nonce = nonce1
        });
        Assert.Equal(HttpStatusCode.OK, regResp.StatusCode);
        var auth = await regResp.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        Assert.Equal(AppRoles.Recruiter, auth.User.Role);
        Assert.Null(auth.User.AvatarUrl); // Fallback to initials when Google photo missing

        // Admin registration via Google is always rejected
        var nonceAdmin = await GetNonceAsync(client);
        var adminResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|sub-admin-{Guid.NewGuid():N}|admin_try@example.com|Hacker||{nonceAdmin}|jti-{Guid.NewGuid():N}",
            Intent = "register",
            Role = AppRoles.Admin,
            Nonce = nonceAdmin
        });
        Assert.Equal(HttpStatusCode.Forbidden, adminResp.StatusCode);
    }

    [Fact]
    public async Task GoogleAuth_Rejects_InvalidExpiredIssuerAudience_Replay_And_UnregisteredLogin()
    {
        using var isolatedFactory = new GoogleAuthTestFactory();
        using var client = isolatedFactory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });

        foreach (var badToken in new[] { "invalid", "expired", "wrong_issuer", "wrong_audience", "missing_claims" })
        {
            var nonce = await GetNonceAsync(client);
            var resp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
            {
                IdToken = badToken,
                Intent = "login",
                Role = AppRoles.Candidate,
                Nonce = nonce
            });
            Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
        }

        // Replay protection: reuse same JTI
        var nonceA = await GetNonceAsync(client);
        var jti = $"jti-replay-{Guid.NewGuid():N}";
        var sub = $"sub-replay-{Guid.NewGuid():N}";
        var email = $"replay_{Guid.NewGuid():N}@example.com";

        var first = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Replay User||{nonceA}|{jti}",
            Intent = "register",
            Role = AppRoles.Candidate,
            Nonce = nonceA
        });
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);

        var nonceB = await GetNonceAsync(client);
        var replay = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Replay User||{nonceB}|{jti}",
            Intent = "login",
            Role = AppRoles.Candidate,
            Nonce = nonceB
        });
        Assert.Equal(HttpStatusCode.Unauthorized, replay.StatusCode);

        // Unregistered Google login returns NotFound (does not silently create account)
        var nonceC = await GetNonceAsync(client);
        var unreg = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|unreg-{Guid.NewGuid():N}|unreg_{Guid.NewGuid():N}@example.com|New User||{nonceC}|jti-{Guid.NewGuid():N}",
            Intent = "login",
            Role = AppRoles.Candidate,
            Nonce = nonceC
        });
        Assert.Equal(HttpStatusCode.NotFound, unreg.StatusCode);
    }

    [Fact]
    public async Task EmailCollision_Requires_Explicit_Linking_With_Password_And_Guards_Disconnect()
    {
        using var client = CreateClientWithCookies();
        var email = $"existing_{Guid.NewGuid():N}@example.com";
        const string password = "Password@123";

        var reg = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Existing User",
            Email = email,
            Password = password,
            ConfirmPassword = password,
            Role = AppRoles.Candidate
        });
        Assert.Equal(HttpStatusCode.Created, reg.StatusCode);
        var auth = await reg.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);

        // Unlinked Google sign-in with matching email must NOT silently merge
        var sub = $"sub-link-{Guid.NewGuid():N}";
        var nonce1 = await GetNonceAsync(client);
        var collision = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Existing User|https://lh3.googleusercontent.com/pic|{nonce1}|jti-{Guid.NewGuid():N}",
            Intent = "login",
            Role = AppRoles.Candidate,
            Nonce = nonce1
        });
        Assert.Equal(HttpStatusCode.Conflict, collision.StatusCode);

        // Authenticated linking requires current password
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var nonce2 = await GetNonceAsync(client);
        var linkNoPwd = await client.PostAsJsonAsync("/api/auth/google/link", new LinkGoogleAccountRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Existing User|https://lh3.googleusercontent.com/pic|{nonce2}|jti-{Guid.NewGuid():N}",
            Nonce = nonce2
        });
        Assert.Equal(HttpStatusCode.BadRequest, linkNoPwd.StatusCode);

        // Successful link with valid password
        var nonce3 = await GetNonceAsync(client);
        var linkOk = await client.PostAsJsonAsync("/api/auth/google/link", new LinkGoogleAccountRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Existing User|https://lh3.googleusercontent.com/pic|{nonce3}|jti-{Guid.NewGuid():N}",
            Nonce = nonce3,
            CurrentPassword = password
        });
        Assert.Equal(HttpStatusCode.OK, linkOk.StatusCode);
        var connected = await linkOk.Content.ReadFromJsonAsync<ConnectedAccountsDto>();
        Assert.NotNull(connected);
        Assert.True(connected.GoogleConnected);
        Assert.True(connected.CanDisconnectGoogle);

        // Safe disconnect succeeds because user has password
        var disc = await client.PostAsync("/api/auth/google/disconnect", null);
        Assert.Equal(HttpStatusCode.OK, disc.StatusCode);
        var afterDisc = await disc.Content.ReadFromJsonAsync<ConnectedAccountsDto>();
        Assert.NotNull(afterDisc);
        Assert.False(afterDisc.GoogleConnected);
    }

    [Fact]
    public async Task GoogleOnlyUser_CannotDisconnectOnlyMethod_UntilPasswordIsSet()
    {
        using var client = CreateClientWithCookies();
        var sub = $"sub-only-{Guid.NewGuid():N}";
        var email = $"gonly_{Guid.NewGuid():N}@example.com";

        var nonce = await GetNonceAsync(client);
        var regResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Google Only||{nonce}|jti-{Guid.NewGuid():N}",
            Intent = "register",
            Role = AppRoles.Candidate,
            Nonce = nonce
        });
        var auth = await regResp.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);

        var discFail = await client.PostAsync("/api/auth/google/disconnect", null);
        Assert.Equal(HttpStatusCode.BadRequest, discFail.StatusCode);

        var setPwd = await client.PostAsJsonAsync("/api/auth/set-password", new SetPasswordRequestDto
        {
            NewPassword = "Password@123",
            ConfirmNewPassword = "Password@123"
        });
        Assert.Equal(HttpStatusCode.NoContent, setPwd.StatusCode);

        var discOk = await client.PostAsync("/api/auth/google/disconnect", null);
        Assert.Equal(HttpStatusCode.OK, discOk.StatusCode);
    }

    [Fact]
    public async Task AvatarUpload_ValidatesImage_OverridesGoogle_And_FallsBackOnDelete()
    {
        using var client = CreateClientWithCookies();
        var sub = $"sub-av-{Guid.NewGuid():N}";
        var email = $"avatar_{Guid.NewGuid():N}@example.com";
        var googlePic = "https://lh3.googleusercontent.com/a/avatar-pic";

        var nonce = await GetNonceAsync(client);
        var regResp = await client.PostAsJsonAsync("/api/auth/google", new GoogleAuthRequestDto
        {
            IdToken = $"valid|{sub}|{email}|Avatar Tester|{googlePic}|{nonce}|jti-{Guid.NewGuid():N}",
            Intent = "register",
            Role = AppRoles.Candidate,
            Nonce = nonce
        });
        var auth = await regResp.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);

        // Reject non-image file
        using var badContent = new MultipartFormDataContent();
        badContent.Add(new ByteArrayContent("not-an-image"u8.ToArray()), "file", "fake.png");
        var badUpload = await client.PostAsync("/api/profile/avatar", badContent);
        Assert.Equal(HttpStatusCode.BadRequest, badUpload.StatusCode);

        // Upload valid PNG -> custom avatar takes priority
        using var pngContent = new MultipartFormDataContent();
        pngContent.Add(new ByteArrayContent(CreateValidPngBytes()), "file", "photo.png");
        var goodUpload = await client.PostAsync("/api/profile/avatar", pngContent);
        Assert.Equal(HttpStatusCode.OK, goodUpload.StatusCode);
        var updated = await goodUpload.Content.ReadFromJsonAsync<UserDto>();
        Assert.NotNull(updated);
        Assert.True(updated.HasCustomAvatar);
        Assert.StartsWith($"/api/profile/avatar/{auth.User.Id}", updated.AvatarUrl);

        // Fetch uploaded avatar
        var fetchResp = await client.GetAsync(updated.AvatarUrl);
        Assert.Equal(HttpStatusCode.OK, fetchResp.StatusCode);

        // Delete custom avatar -> falls back to Google photo
        var delResp = await client.DeleteAsync("/api/profile/avatar");
        Assert.Equal(HttpStatusCode.OK, delResp.StatusCode);
        var afterDelete = await delResp.Content.ReadFromJsonAsync<UserDto>();
        Assert.NotNull(afterDelete);
        Assert.False(afterDelete.HasCustomAvatar);
        Assert.Equal(googlePic, afterDelete.AvatarUrl);
    }
}

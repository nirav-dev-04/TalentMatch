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
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Tests;

public class TalentMatchApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"TalentMatchTests_{Guid.NewGuid()}";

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
                ["Storage:ResumePath"] = Path.Combine(Path.GetTempPath(), "TalentMatchTestResumes", _dbName)
            });
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.RemoveAll<DbContextOptions<AppDbContext>>();

            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_dbName));
        });
    }
}

public class AuthIntegrationTests : IClassFixture<TalentMatchApiFactory>
{
    private readonly TalentMatchApiFactory _factory;

    public AuthIntegrationTests(TalentMatchApiFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithCookies() =>
        _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = true
        });

    [Fact]
    public async Task Register_Candidate_ReturnsCreatedAndValidJwt()
    {
        using var client = CreateClientWithCookies();
        var email = $"candidate_{Guid.NewGuid():N}@example.com";

        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Rahul Patel",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        Assert.False(string.IsNullOrWhiteSpace(auth.AccessToken));
        Assert.Equal(AppRoles.Candidate, auth.User.Role);
        Assert.Equal(email, auth.User.Email);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var meResponse = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, meResponse.StatusCode);
    }

    [Fact]
    public async Task Register_Recruiter_ReturnsCreated()
    {
        using var client = CreateClientWithCookies();
        var email = $"recruiter_{Guid.NewGuid():N}@example.com";

        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Priya Shah",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Recruiter
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        Assert.Equal(AppRoles.Recruiter, auth.User.Role);
    }

    [Fact]
    public async Task Register_AdminRole_IsRejected()
    {
        using var client = CreateClientWithCookies();

        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Fake Admin",
            Email = $"fakeadmin_{Guid.NewGuid():N}@example.com",
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Admin
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsConflict()
    {
        using var client = CreateClientWithCookies();
        var email = $"dup_{Guid.NewGuid():N}@example.com";
        var payload = new RegisterRequestDto
        {
            FullName = "Neha Shah",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        };

        var first = await client.PostAsJsonAsync("/api/auth/register", payload);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        var second = await client.PostAsJsonAsync("/api/auth/register", payload);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task Login_InvalidPassword_ReturnsUnauthorized()
    {
        using var client = CreateClientWithCookies();
        var email = $"loginfail_{Guid.NewGuid():N}@example.com";

        await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Amit Joshi",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        });

        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto
        {
            Email = email,
            Password = "WrongPassword@999"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, loginResponse.StatusCode);
    }

    [Fact]
    public async Task Me_WithoutToken_ReturnsUnauthorized()
    {
        using var client = CreateClientWithCookies();
        var response = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Refresh_RotatesToken_AndLogoutRevokesCookie()
    {
        using var client = CreateClientWithCookies();
        var email = $"refresh_{Guid.NewGuid():N}@example.com";

        var registerResponse = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Priya Mehta",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        });
        Assert.Equal(HttpStatusCode.Created, registerResponse.StatusCode);

        var refreshResponse = await client.PostAsync("/api/auth/refresh", null);
        Assert.Equal(HttpStatusCode.OK, refreshResponse.StatusCode);
        var refreshedAuth = await refreshResponse.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(refreshedAuth);
        Assert.False(string.IsNullOrWhiteSpace(refreshedAuth.AccessToken));

        var logoutResponse = await client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, logoutResponse.StatusCode);

        var refreshAfterLogout = await client.PostAsync("/api/auth/refresh", null);
        Assert.Equal(HttpStatusCode.Unauthorized, refreshAfterLogout.StatusCode);
    }

    [Fact]
    public async Task SuspendedUser_CannotLoginOrAccessProtectedEndpoints()
    {
        using var client = CreateClientWithCookies();
        var email = $"suspended_{Guid.NewGuid():N}@example.com";

        var registerResponse = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Suspended User",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        });
        var auth = await registerResponse.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);

        using (var scope = _factory.Services.CreateScope())
        {
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
            var user = await userManager.FindByEmailAsync(email);
            Assert.NotNull(user);
            user.IsActive = false;
            await userManager.UpdateAsync(user);
        }

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        var meResponse = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, meResponse.StatusCode);

        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", new LoginRequestDto
        {
            Email = email,
            Password = "Password@123"
        });
        Assert.Equal(HttpStatusCode.Forbidden, loginResponse.StatusCode);
    }
}

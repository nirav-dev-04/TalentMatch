using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.DTOs.Auth;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.AI;
using TalentMatch.Infrastructure.Persistence;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;

namespace TalentMatch.Tests;

public class Phase61GroqIntegrationTests : IClassFixture<AiTestApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly AiTestApiFactory _factory;

    public Phase61GroqIntegrationTests(AiTestApiFactory factory)
    {
        _factory = factory;
    }

    private sealed class StubHttpHandler : HttpMessageHandler
    {
        private readonly Func<HttpRequestMessage, HttpResponseMessage> _handler;
        public int CallCount { get; private set; }

        public StubHttpHandler(Func<HttpRequestMessage, HttpResponseMessage> handler)
        {
            _handler = handler;
        }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            CallCount++;
            return Task.FromResult(_handler(request));
        }
    }

    private sealed class StubHttpClientFactory : IHttpClientFactory
    {
        private readonly HttpMessageHandler _handler;
        public StubHttpClientFactory(HttpMessageHandler handler) => _handler = handler;
        public HttpClient CreateClient(string name) => new(_handler, disposeHandler: false);
    }

    private static byte[] BuildSyntheticPdf(string text)
    {
        var builder = new PdfDocumentBuilder();
        var page = builder.AddPage(PageSize.A4);
        var font = builder.AddStandard14Font(Standard14Font.Helvetica);
        page.AddText(text, 11, new UglyToad.PdfPig.Core.PdfPoint(40, 760), font);
        return builder.Build();
    }

    private async Task<HttpClient> RegisterCandidateAsync()
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var email = $"p61_cand_{Guid.NewGuid():N}@example.com";
        var res = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequestDto
        {
            FullName = "Phase 6.1 Candidate",
            Email = email,
            Password = "Password@123",
            ConfirmPassword = "Password@123",
            Role = AppRoles.Candidate
        });
        res.EnsureSuccessStatusCode();
        var auth = (await res.Content.ReadFromJsonAsync<AuthResponseDto>(JsonOptions))!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.AccessToken);
        return client;
    }

    [Theory]
    [InlineData("https://api.groq.com/openai/v1", "https://api.groq.com/openai/v1/chat/completions")]
    [InlineData("https://api.groq.com/openai/v1/", "https://api.groq.com/openai/v1/chat/completions")]
    [InlineData("https://api.openai.com", "https://api.openai.com/v1/chat/completions")]
    [InlineData("https://api.groq.com/openai/v1/chat/completions", "https://api.groq.com/openai/v1/chat/completions")]
    public void BuildOpenAiChatCompletionsEndpoint_AvoidsDuplicateV1Segments(string baseUrl, string expected)
    {
        Assert.Equal(expected, ConfiguredAiProvider.BuildOpenAiChatCompletionsEndpoint(baseUrl));
    }

    [Fact]
    public async Task ConfiguredAiProvider_Handles401_WithoutRetrying()
    {
        var handler = new StubHttpHandler(_ => new HttpResponseMessage(HttpStatusCode.Unauthorized));
        var provider = new ConfiguredAiProvider(
            new StubHttpClientFactory(handler),
            Options.Create(new AiSettings
            {
                Provider = "OpenAICompatible",
                BaseUrl = "https://api.groq.com/openai/v1",
                ModelName = "openai/gpt-oss-20b",
                ApiKey = "test-key",
                MaxRetries = 2
            }),
            NullLogger<ConfiguredAiProvider>.Instance);

        var result = await provider.GenerateCompletionAsync(new AiCompletionRequest("sys", "user"));
        Assert.False(result.IsSuccess);
        Assert.Equal("AI_UNAUTHORIZED", result.Error?.Title);
        Assert.Equal(1, handler.CallCount);
    }

    [Fact]
    public async Task ConfiguredAiProvider_Parses429RetryAfter_AndDoesNotBurnLocalRetries()
    {
        var handler = new StubHttpHandler(_ =>
        {
            var resp = new HttpResponseMessage(HttpStatusCode.TooManyRequests);
            resp.Headers.Add("Retry-After", "45");
            return resp;
        });
        var provider = new ConfiguredAiProvider(
            new StubHttpClientFactory(handler),
            Options.Create(new AiSettings
            {
                Provider = "OpenAICompatible",
                BaseUrl = "https://api.groq.com/openai/v1",
                ModelName = "openai/gpt-oss-20b",
                ApiKey = "test-key",
                MaxRetries = 2
            }),
            NullLogger<ConfiguredAiProvider>.Instance);

        var result = await provider.GenerateCompletionAsync(new AiCompletionRequest("sys", "user"));
        Assert.False(result.IsSuccess);
        Assert.Equal("AI_RATE_LIMIT", result.Error?.Title);
        Assert.Equal("45", result.Error?.Errors?["RetryAfterSeconds"][0]);
        Assert.Equal(1, handler.CallCount);
    }

    [Fact]
    public async Task ConfiguredAiProvider_Retries500_AndParsesUsageOnSuccess()
    {
        var attempt = 0;
        var handler = new StubHttpHandler(_ =>
        {
            attempt++;
            if (attempt == 1) return new HttpResponseMessage(HttpStatusCode.InternalServerError);

            var payload = JsonSerializer.Serialize(new
            {
                choices = new[] { new { message = new { content = "{\"ok\":true}" } } },
                usage = new { prompt_tokens = 320, completion_tokens = 110, total_tokens = 430 }
            });
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(payload, Encoding.UTF8, "application/json")
            };
        });

        var provider = new ConfiguredAiProvider(
            new StubHttpClientFactory(handler),
            Options.Create(new AiSettings
            {
                Provider = "OpenAICompatible",
                BaseUrl = "https://api.groq.com/openai/v1",
                ModelName = "openai/gpt-oss-20b",
                ApiKey = "test-key",
                MaxRetries = 2
            }),
            NullLogger<ConfiguredAiProvider>.Instance);

        var result = await provider.GenerateCompletionAsync(new AiCompletionRequest("sys", "user"));
        Assert.True(result.IsSuccess);
        Assert.Equal(2, handler.CallCount);
        Assert.Equal(320, result.Value!.PromptTokens);
        Assert.Equal(110, result.Value.CompletionTokens);
        Assert.Equal(430, result.Value.TotalTokens);
    }

    [Fact]
    public async Task AiQuotaCoordinator_EnforcesPerMinuteBudget_AndRateLimitCooldown()
    {
        using var scope = _factory.Services.CreateScope();
        var scopeFactory = scope.ServiceProvider.GetRequiredService<IServiceScopeFactory>();

        var coordinator = new AiQuotaCoordinator(
            scopeFactory,
            Options.Create(new AiSettings
            {
                RequestsPerMinuteLimit = 2,
                RequestsPerDayLimit = 10,
                TokensPerMinuteLimit = 5000,
                TokensPerDayLimit = 20000
            }));

        Assert.True((await coordinator.TryAcquireAsync(500)).Allowed);
        Assert.True((await coordinator.TryAcquireAsync(500)).Allowed);

        var third = await coordinator.TryAcquireAsync(500);
        Assert.False(third.Allowed);
        Assert.NotNull(third.RetryAfterUtc);
    }

    [Fact]
    public async Task ConcurrentResumeUploads_ThreeDistinctCandidates_ProcessSafelyWithIsolation()
    {
        _factory.MockProvider.IsConfigured = true;
        _factory.MockProvider.Handler = null;

        var clients = await Task.WhenAll(
            RegisterCandidateAsync(),
            RegisterCandidateAsync(),
            RegisterCandidateAsync());

        async Task<Guid> UploadAndQueueAsync(HttpClient client, int idx)
        {
            var pdf = BuildSyntheticPdf($"Candidate {idx} Skills: C#, ASP.NET Core, PostgreSQL, Docker. B.E. Computer Engineering.");
            using var form = new MultipartFormDataContent();
            var content = new ByteArrayContent(pdf);
            content.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
            form.Add(content, "file", $"resume_{idx}.pdf");

            var uploadRes = await client.PostAsync("/api/candidates/me/resumes", form);
            uploadRes.EnsureSuccessStatusCode();
            var resume = (await uploadRes.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!;

            var parseRes = await client.PostAsJsonAsync(
                $"/api/resumes/{resume.Id}/parse",
                new ParseResumeRequestDto { ConsentToExternalProcessing = true });
            Assert.Equal(HttpStatusCode.Accepted, parseRes.StatusCode);
            return resume.Id;
        }

        var resumeIds = await Task.WhenAll(
            UploadAndQueueAsync(clients[0], 1),
            UploadAndQueueAsync(clients[1], 2),
            UploadAndQueueAsync(clients[2], 3));

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var parser = scope.ServiceProvider.GetRequiredService<IResumeParser>();
            var pendingJobs = await db.AiProcessingJobs
                .Where(j => j.ResumeId != null && resumeIds.Contains(j.ResumeId.Value) && j.Status == AiProcessingJobStatus.Pending)
                .Select(j => j.Id)
                .ToListAsync();

            foreach (var jobId in pendingJobs)
            {
                await parser.ProcessQueuedResumeAsync(jobId);
            }
        }

        for (var i = 0; i < 3; i++)
        {
            var statusRes = await clients[i].GetAsync($"/api/resumes/{resumeIds[i]}/status");
            statusRes.EnsureSuccessStatusCode();
            var status = (await statusRes.Content.ReadFromJsonAsync<ResumeProcessingStatusDto>(JsonOptions))!;
            Assert.Equal(ResumeParsingStatus.Completed, status.ParsingStatus);

            // Cross-candidate isolation: candidate 0 cannot access candidate 1's parse result
            var otherIdx = (i + 1) % 3;
            var forbiddenRes = await clients[i].GetAsync($"/api/resumes/{resumeIds[otherIdx]}/parse-result");
            Assert.Equal(HttpStatusCode.NotFound, forbiddenRes.StatusCode);
        }
    }

    [Fact]
    public async Task DuplicateResumeUpload_ReusesExistingCompletedParse_WithoutNewAiCall()
    {
        _factory.MockProvider.IsConfigured = true;
        var aiCalls = 0;
        _factory.MockProvider.Handler = (_, _) =>
        {
            Interlocked.Increment(ref aiCalls);
            return Result<string>.Success("""
                {
                  "professionalSummary": "Full-stack developer",
                  "skills": ["C#", "React"],
                  "education": [],
                  "experiences": [],
                  "projects": [],
                  "certifications": []
                }
                """);
        };

        try
        {
            var client = await RegisterCandidateAsync();
            var pdf = BuildSyntheticPdf("Duplicate check resume: C#, React, PostgreSQL. B.E. Computer Engineering.");

            async Task<Guid> UploadAsync()
            {
                using var form = new MultipartFormDataContent();
                var content = new ByteArrayContent(pdf);
                content.Headers.ContentType = new MediaTypeHeaderValue("application/pdf");
                form.Add(content, "file", "same_resume.pdf");
                var res = await client.PostAsync("/api/candidates/me/resumes", form);
                res.EnsureSuccessStatusCode();
                return (await res.Content.ReadFromJsonAsync<ResumeDto>(JsonOptions))!.Id;
            }

            var firstId = await UploadAsync();
            await client.PostAsJsonAsync($"/api/resumes/{firstId}/parse", new ParseResumeRequestDto { ConsentToExternalProcessing = true });

            using (var scope = _factory.Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var parser = scope.ServiceProvider.GetRequiredService<IResumeParser>();
                var jobId = await db.AiProcessingJobs.Where(j => j.ResumeId == firstId).Select(j => j.Id).FirstAsync();
                await parser.ProcessQueuedResumeAsync(jobId);
            }

            Assert.Equal(1, aiCalls);

            // Second upload of identical file bytes by the same candidate
            var secondId = await UploadAsync();
            var secondParse = await client.PostAsJsonAsync($"/api/resumes/{secondId}/parse", new ParseResumeRequestDto { ConsentToExternalProcessing = true });
            Assert.Equal(HttpStatusCode.Accepted, secondParse.StatusCode);
            var secondStatus = (await secondParse.Content.ReadFromJsonAsync<ResumeProcessingStatusDto>(JsonOptions))!;

            Assert.Equal(ResumeParsingStatus.Completed, secondStatus.ParsingStatus);
            Assert.Equal(1, aiCalls);
        }
        finally
        {
            _factory.MockProvider.Handler = null;
        }
    }
}

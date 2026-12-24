using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.Infrastructure.AI;

public sealed class ConfiguredAiProvider : IAiProvider
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly AiSettings _settings;
    private readonly ILogger<ConfiguredAiProvider> _logger;

    public ConfiguredAiProvider(
        IHttpClientFactory httpClientFactory,
        IOptions<AiSettings> options,
        ILogger<ConfiguredAiProvider> logger)
    {
        _httpClientFactory = httpClientFactory;
        _settings = options.Value;
        _logger = logger;
    }

    public bool IsConfigured
    {
        get
        {
            if (string.IsNullOrWhiteSpace(_settings.Provider) ||
                string.Equals(_settings.Provider, "None", StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            if (string.IsNullOrWhiteSpace(_settings.BaseUrl) ||
                string.IsNullOrWhiteSpace(_settings.ModelName))
            {
                return false;
            }

            if (string.Equals(_settings.Provider, "OpenAICompatible", StringComparison.OrdinalIgnoreCase) &&
                string.IsNullOrWhiteSpace(_settings.ApiKey))
            {
                return false;
            }

            return true;
        }
    }

    public string ProviderName => string.IsNullOrWhiteSpace(_settings.Provider) ? "None" : _settings.Provider;
    public string ModelName => _settings.ModelName;

    public async Task<Result<string>> GenerateStructuredJsonAsync(
        string systemPrompt,
        string userPrompt,
        CancellationToken cancellationToken = default)
    {
        var result = await GenerateCompletionAsync(
            new AiCompletionRequest(systemPrompt, userPrompt),
            cancellationToken);

        return result.IsSuccess && result.Value is not null
            ? Result<string>.Success(result.Value.Content)
            : Result<string>.Failure(
                result.Error?.Type ?? ErrorType.Validation,
                result.Error?.Title ?? "AI_UNAVAILABLE",
                result.Error?.Detail ?? "AI provider request failed.");
    }

    public async Task<Result<AiCompletionResult>> GenerateCompletionAsync(
        AiCompletionRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            return Result<AiCompletionResult>.Failure(
                ErrorType.Validation,
                "AI_NOT_CONFIGURED",
                "AI provider is not configured. Configure AI:Provider, AI:BaseUrl, AI:ModelName, and AI:ApiKey (User Secrets or AI__ApiKey).");
        }

        var maxAttempts = Math.Max(1, _settings.MaxRetries + 1);
        var client = _httpClientFactory.CreateClient("AiProvider");
        client.Timeout = TimeSpan.FromSeconds(Math.Clamp(_settings.TimeoutSeconds, 5, 120));

        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            var sw = Stopwatch.StartNew();
            try
            {
                var result = string.Equals(_settings.Provider, "Ollama", StringComparison.OrdinalIgnoreCase)
                    ? await CallOllamaAsync(client, request, sw, cancellationToken)
                    : await CallOpenAiCompatibleAsync(client, request, sw, cancellationToken);

                if (result.IsSuccess || attempt == maxAttempts || !IsTransientError(result.Error?.Title))
                {
                    return result;
                }
            }
            catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogWarning("AI provider request timed out on attempt {Attempt}/{MaxAttempts}.", attempt, maxAttempts);
                if (attempt == maxAttempts)
                {
                    return Result<AiCompletionResult>.Failure(
                        ErrorType.Validation,
                        "AI_TIMEOUT",
                        "AI provider request timed out. Please try again later or enter details manually.");
                }
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(ex, "AI provider HTTP error on attempt {Attempt}/{MaxAttempts}.", attempt, maxAttempts);
                if (attempt == maxAttempts)
                {
                    return Result<AiCompletionResult>.Failure(
                        ErrorType.Validation,
                        "AI_UNAVAILABLE",
                        "AI provider is currently unreachable.");
                }
            }

            await Task.Delay(TimeSpan.FromMilliseconds(400 * attempt), cancellationToken);
        }

        return Result<AiCompletionResult>.Failure(ErrorType.Validation, "AI_UNAVAILABLE", "AI provider request failed.");
    }

    private async Task<Result<AiCompletionResult>> CallOllamaAsync(
        HttpClient client,
        AiCompletionRequest request,
        Stopwatch sw,
        CancellationToken cancellationToken)
    {
        var endpoint = $"{_settings.BaseUrl.TrimEnd('/')}/api/chat";
        var payload = new
        {
            model = _settings.ModelName,
            stream = false,
            format = "json",
            messages = new[]
            {
                new { role = "system", content = request.SystemPrompt },
                new { role = "user", content = request.UserPrompt }
            }
        };

        using var response = await client.PostAsJsonAsync(endpoint, payload, cancellationToken);
        sw.Stop();
        if (!response.IsSuccessStatusCode)
        {
            return MapHttpFailure(response);
        }

        using var doc = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
        if (doc.RootElement.TryGetProperty("message", out var msg) &&
            msg.TryGetProperty("content", out var content))
        {
            return Result<AiCompletionResult>.Success(new AiCompletionResult(
                content.GetString() ?? "{}",
                0,
                0,
                0,
                sw.ElapsedMilliseconds));
        }

        return Result<AiCompletionResult>.Failure(ErrorType.Validation, "AI_INVALID_RESPONSE", "AI provider returned an unexpected payload.");
    }

    private async Task<Result<AiCompletionResult>> CallOpenAiCompatibleAsync(
        HttpClient client,
        AiCompletionRequest request,
        Stopwatch sw,
        CancellationToken cancellationToken)
    {
        var endpoint = BuildOpenAiChatCompletionsEndpoint(_settings.BaseUrl);
        using var httpRequest = new HttpRequestMessage(HttpMethod.Post, endpoint);
        httpRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiKey);

        object responseFormat = request.JsonSchema is not null && !string.IsNullOrWhiteSpace(request.JsonSchemaName)
            ? new
            {
                type = "json_schema",
                json_schema = new
                {
                    name = request.JsonSchemaName,
                    strict = true,
                    schema = request.JsonSchema
                }
            }
            : new { type = "json_object" };

        var body = new Dictionary<string, object?>
        {
            ["model"] = _settings.ModelName,
            ["temperature"] = 0.1,
            ["max_completion_tokens"] = request.MaxCompletionTokens ?? Math.Clamp(_settings.MaxCompletionTokens, 256, 4096),
            ["response_format"] = responseFormat,
            ["messages"] = new[]
            {
                new { role = "system", content = request.SystemPrompt },
                new { role = "user", content = request.UserPrompt }
            }
        };

        if (!string.IsNullOrWhiteSpace(_settings.ReasoningEffort) &&
            _settings.ModelName.Contains("gpt-oss", StringComparison.OrdinalIgnoreCase))
        {
            body["reasoning_effort"] = _settings.ReasoningEffort.Trim().ToLowerInvariant();
        }

        httpRequest.Content = JsonContent.Create(body);

        using var response = await client.SendAsync(httpRequest, cancellationToken);
        sw.Stop();
        if (!response.IsSuccessStatusCode)
        {
            return MapHttpFailure(response);
        }

        var remReq = TryReadIntHeader(response, "x-ratelimit-remaining-requests");
        var remTok = TryReadIntHeader(response, "x-ratelimit-remaining-tokens");

        using var doc = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
        if (doc.RootElement.TryGetProperty("choices", out var choices) &&
            choices.GetArrayLength() > 0 &&
            choices[0].TryGetProperty("message", out var msg) &&
            msg.TryGetProperty("content", out var content))
        {
            int promptTokens = 0, completionTokens = 0, totalTokens = 0;
            if (doc.RootElement.TryGetProperty("usage", out var usage))
            {
                if (usage.TryGetProperty("prompt_tokens", out var pt) && pt.TryGetInt32(out var ptv)) promptTokens = ptv;
                if (usage.TryGetProperty("completion_tokens", out var ct) && ct.TryGetInt32(out var ctv)) completionTokens = ctv;
                if (usage.TryGetProperty("total_tokens", out var tt) && tt.TryGetInt32(out var ttv)) totalTokens = ttv;
            }

            return Result<AiCompletionResult>.Success(new AiCompletionResult(
                content.GetString() ?? "{}",
                promptTokens,
                completionTokens,
                totalTokens,
                sw.ElapsedMilliseconds,
                remReq,
                remTok));
        }

        return Result<AiCompletionResult>.Failure(ErrorType.Validation, "AI_INVALID_RESPONSE", "AI provider returned an unexpected payload.");
    }

    public static string BuildOpenAiChatCompletionsEndpoint(string baseUrl)
    {
        var trimmed = baseUrl.TrimEnd('/');
        if (trimmed.EndsWith("/chat/completions", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        return trimmed.EndsWith("/v1", StringComparison.OrdinalIgnoreCase)
            ? $"{trimmed}/chat/completions"
            : $"{trimmed}/v1/chat/completions";
    }

    private static Result<AiCompletionResult> MapHttpFailure(HttpResponseMessage response)
    {
        var statusCode = response.StatusCode;
        if (statusCode == HttpStatusCode.TooManyRequests)
        {
            var retryAfter = TryReadRetryAfterSeconds(response);
            var detail = retryAfter.HasValue
                ? $"AI provider rate limit exceeded. Retry after {retryAfter.Value}s."
                : "AI provider rate limit exceeded. Please retry shortly.";

            var errors = retryAfter.HasValue
                ? new Dictionary<string, string[]> { ["RetryAfterSeconds"] = [retryAfter.Value.ToString()] }
                : null;

            return Result<AiCompletionResult>.Failure(ErrorType.Validation, "AI_RATE_LIMIT", detail, errors);
        }

        return statusCode switch
        {
            HttpStatusCode.Unauthorized => Result<AiCompletionResult>.Failure(
                ErrorType.Validation, "AI_UNAUTHORIZED", "AI provider rejected credentials (HTTP 401). Verify AI:ApiKey configuration."),
            HttpStatusCode.Forbidden => Result<AiCompletionResult>.Failure(
                ErrorType.Validation, "AI_FORBIDDEN", "AI provider denied access (HTTP 403). Check account permissions."),
            HttpStatusCode.NotFound => Result<AiCompletionResult>.Failure(
                ErrorType.Validation, "AI_MODEL_NOT_FOUND", "Configured AI model or endpoint was not found (HTTP 404)."),
            HttpStatusCode.BadRequest => Result<AiCompletionResult>.Failure(
                ErrorType.Validation, "AI_BAD_REQUEST", "AI provider rejected the request parameters (HTTP 400)."),
            _ => Result<AiCompletionResult>.Failure(
                ErrorType.Validation, "AI_UNAVAILABLE", $"AI provider returned HTTP {(int)statusCode}.")
        };
    }

    private static int? TryReadRetryAfterSeconds(HttpResponseMessage response)
    {
        if (response.Headers.RetryAfter?.Delta is TimeSpan delta && delta.TotalSeconds > 0)
        {
            return (int)Math.Ceiling(delta.TotalSeconds);
        }

        if (response.Headers.TryGetValues("Retry-After", out var values))
        {
            foreach (var v in values)
            {
                if (int.TryParse(v, out var seconds) && seconds > 0) return seconds;
            }
        }

        return null;
    }

    private static int? TryReadIntHeader(HttpResponseMessage response, string headerName)
    {
        if (response.Headers.TryGetValues(headerName, out var values))
        {
            foreach (var v in values)
            {
                if (int.TryParse(v, out var parsed)) return parsed;
            }
        }
        return null;
    }

    private static bool IsTransientError(string? code) =>
        code is "AI_UNAVAILABLE" or "AI_TIMEOUT";
}

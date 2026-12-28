using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.API.Extensions;

public static class IdempotencyExtensions
{
    public const string HeaderName = "Idempotency-Key";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    public static string ComputeRequestHash(object? payload)
    {
        var json = payload is null ? string.Empty : JsonSerializer.Serialize(payload, JsonOptions);
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(json));
        return Convert.ToHexString(bytes);
    }

    public static async Task<IActionResult> ExecuteIdempotentAsync(
        this ControllerBase controller,
        IIdempotencyService idempotencyService,
        Guid userId,
        string operation,
        object? requestPayload,
        Func<Task<(IActionResult Result, object? Body, int StatusCode, Guid? ResourceId)>> action,
        CancellationToken cancellationToken = default)
    {
        var rawKey = controller.Request.Headers[HeaderName].FirstOrDefault()?.Trim();
        if (string.IsNullOrWhiteSpace(rawKey))
        {
            var (result, _, _, _) = await action();
            return result;
        }

        if (rawKey.Length > 128)
        {
            return controller.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Idempotency-Key",
                detail: "Idempotency-Key header must not exceed 128 characters.");
        }

        var hash = ComputeRequestHash(requestPayload);
        var start = await idempotencyService.BeginAsync(userId, operation, rawKey, hash, cancellationToken);

        if (start.Outcome == IdempotencyStartOutcome.Replay)
        {
            return new ContentResult
            {
                StatusCode = start.StatusCode ?? StatusCodes.Status200OK,
                ContentType = "application/json",
                Content = start.ResponseBodyJson ?? "{}"
            };
        }

        if (start.Outcome == IdempotencyStartOutcome.Conflict || !start.RecordId.HasValue)
        {
            return controller.Problem(
                statusCode: StatusCodes.Status409Conflict,
                title: start.ConflictTitle ?? "Idempotency conflict",
                detail: start.ConflictDetail ?? "Conflicting Idempotency-Key usage.");
        }

        try
        {
            var (result, body, statusCode, resourceId) = await action();
            if (statusCode is >= 200 and < 300)
            {
                var bodyJson = body is null ? null : JsonSerializer.Serialize(body, JsonOptions);
                await idempotencyService.CompleteAsync(start.RecordId.Value, statusCode, bodyJson, resourceId, cancellationToken);
            }
            else
            {
                await idempotencyService.FailAsync(start.RecordId.Value, cancellationToken);
            }
            return result;
        }
        catch
        {
            await idempotencyService.FailAsync(start.RecordId.Value, CancellationToken.None);
            throw;
        }
    }
}

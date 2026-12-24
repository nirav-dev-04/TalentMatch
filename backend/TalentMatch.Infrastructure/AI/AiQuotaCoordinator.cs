using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.Interfaces;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.AI;

/// <summary>
/// Thread-safe, single-instance quota and concurrency coordinator for external AI calls.
/// Note: For multi-instance cloud deployments, replace or back this with a distributed store (e.g., PostgreSQL advisory locks / Redis).
/// </summary>
public sealed class AiQuotaCoordinator : IAiQuotaCoordinator
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly AiSettings _settings;
    private readonly object _sync = new();
    private readonly SemaphoreSlim _concurrencyGate = new(1, 1);

    private readonly Queue<(DateTime TimestampUtc, int Tokens)> _minuteWindow = new();
    private DateOnly _currentDayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
    private int _requestsToday;
    private int _tokensToday;
    private DateTime? _cooldownUntilUtc;
    private bool _seededFromDb;

    public AiQuotaCoordinator(IServiceScopeFactory scopeFactory, IOptions<AiSettings> options)
    {
        _scopeFactory = scopeFactory;
        _settings = options.Value;
    }

    public async Task<AiQuotaDecision> TryAcquireAsync(
        int estimatedTokens,
        CancellationToken cancellationToken = default)
    {
        await EnsureSeededAsync(cancellationToken);

        await _concurrencyGate.WaitAsync(cancellationToken);
        try
        {
            lock (_sync)
            {
                var now = DateTime.UtcNow;
                RollDayIfNeeded(now);
                PruneMinuteWindow(now);

                if (_cooldownUntilUtc.HasValue && _cooldownUntilUtc.Value > now)
                {
                    return new AiQuotaDecision(false, _cooldownUntilUtc.Value, "Provider rate-limit cooldown active.");
                }

                var safeEstimate = Math.Max(200, estimatedTokens);

                if (_requestsToday + 1 > _settings.RequestsPerDayLimit)
                {
                    var nextDay = now.Date.AddDays(1);
                    return new AiQuotaDecision(false, nextDay, "Conservative daily AI request budget reached.");
                }

                if (_tokensToday + safeEstimate > _settings.TokensPerDayLimit)
                {
                    var nextDay = now.Date.AddDays(1);
                    return new AiQuotaDecision(false, nextDay, "Conservative daily AI token budget reached.");
                }

                if (_minuteWindow.Count + 1 > _settings.RequestsPerMinuteLimit)
                {
                    var oldest = _minuteWindow.Peek().TimestampUtc;
                    return new AiQuotaDecision(false, oldest.AddSeconds(61), "Conservative per-minute request budget reached.");
                }

                var minuteTokens = _minuteWindow.Sum(x => x.Tokens);
                if (minuteTokens + safeEstimate > _settings.TokensPerMinuteLimit)
                {
                    var oldest = _minuteWindow.Peek().TimestampUtc;
                    return new AiQuotaDecision(false, oldest.AddSeconds(61), "Conservative per-minute token budget reached.");
                }

                // Reserve an estimated slot; actual usage will be reconciled on RecordUsage.
                _minuteWindow.Enqueue((now, safeEstimate));
                _requestsToday++;
                _tokensToday += safeEstimate;

                return new AiQuotaDecision(true);
            }
        }
        finally
        {
            _concurrencyGate.Release();
        }
    }

    public void RecordUsage(
        int promptTokens,
        int completionTokens,
        int totalTokens,
        int? providerRemainingRequests = null,
        int? providerRemainingTokens = null)
    {
        lock (_sync)
        {
            var now = DateTime.UtcNow;
            RollDayIfNeeded(now);

            // Reconcile the most recent reservation or add delta
            if (totalTokens > 0)
            {
                _tokensToday = Math.Max(_tokensToday, totalTokens);
                _minuteWindow.Enqueue((now, Math.Max(0, totalTokens - 200)));
            }

            if (providerRemainingRequests.HasValue && providerRemainingRequests.Value <= 0)
            {
                _cooldownUntilUtc = now.AddSeconds(60);
            }
            else if (providerRemainingTokens.HasValue && providerRemainingTokens.Value < 500)
            {
                _cooldownUntilUtc = now.AddSeconds(30);
            }
        }
    }

    public void RecordRateLimit(int? retryAfterSeconds)
    {
        lock (_sync)
        {
            var waitSeconds = Math.Clamp(retryAfterSeconds ?? 30, 5, 300);
            var until = DateTime.UtcNow.AddSeconds(waitSeconds);
            if (!_cooldownUntilUtc.HasValue || until > _cooldownUntilUtc.Value)
            {
                _cooldownUntilUtc = until;
            }
        }
    }

    public (int RequestsUsedToday, int TokensUsedToday, int EstimatedRemainingDailyRequests, int EstimatedRemainingDailyTokens)
        GetDailyBudgetSnapshot()
    {
        lock (_sync)
        {
            RollDayIfNeeded(DateTime.UtcNow);
            var remReq = Math.Max(0, _settings.RequestsPerDayLimit - _requestsToday);
            var remTok = Math.Max(0, _settings.TokensPerDayLimit - _tokensToday);
            return (_requestsToday, _tokensToday, remReq, remTok);
        }
    }

    public void ResetCooldownForTests()
    {
        lock (_sync)
        {
            _cooldownUntilUtc = null;
        }
    }

    private async Task EnsureSeededAsync(CancellationToken cancellationToken)
    {
        if (_seededFromDb) return;

        try
        {
            using var scope = _scopeFactory.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var todayStart = DateTime.UtcNow.Date;
            var todayLogs = await dbContext.AiUsageLogs
                .AsNoTracking()
                .Where(l => l.RequestedAt >= todayStart)
                .GroupBy(_ => 1)
                .Select(g => new { Count = g.Count(), Tokens = g.Sum(x => x.TotalTokens) })
                .FirstOrDefaultAsync(cancellationToken);

            lock (_sync)
            {
                if (!_seededFromDb)
                {
                    if (todayLogs is not null)
                    {
                        _requestsToday = Math.Max(_requestsToday, todayLogs.Count);
                        _tokensToday = Math.Max(_tokensToday, todayLogs.Tokens);
                    }
                    _seededFromDb = true;
                }
            }
        }
        catch
        {
            _seededFromDb = true;
        }
    }

    private void RollDayIfNeeded(DateTime nowUtc)
    {
        var today = DateOnly.FromDateTime(nowUtc);
        if (today != _currentDayUtc)
        {
            _currentDayUtc = today;
            _requestsToday = 0;
            _tokensToday = 0;
            _minuteWindow.Clear();
        }
    }

    private void PruneMinuteWindow(DateTime nowUtc)
    {
        var cutoff = nowUtc.AddMinutes(-1);
        while (_minuteWindow.Count > 0 && _minuteWindow.Peek().TimestampUtc < cutoff)
        {
            _minuteWindow.Dequeue();
        }
    }
}

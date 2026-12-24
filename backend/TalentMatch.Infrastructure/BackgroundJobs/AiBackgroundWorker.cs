using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.BackgroundJobs;

public sealed class AiBackgroundWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<AiBackgroundWorker> _logger;

    public AiBackgroundWorker(
        IServiceScopeFactory scopeFactory,
        ILogger<AiBackgroundWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await RecoverInterruptedJobsAsync(stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                var now = DateTime.UtcNow;
                var nextJob = await dbContext.AiProcessingJobs
                    .Where(j => j.Status == AiProcessingJobStatus.Pending &&
                                (j.RetryAfter == null || j.RetryAfter <= now))
                    .OrderBy(j => j.CreatedAt)
                    .FirstOrDefaultAsync(stoppingToken);

                if (nextJob is not null)
                {
                    if (nextJob.JobType == AiProcessingJobType.ResumeParsing)
                    {
                        var parser = scope.ServiceProvider.GetRequiredService<IResumeParser>();
                        await parser.ProcessQueuedResumeAsync(nextJob.Id, stoppingToken);
                    }
                    else if (nextJob.JobType == AiProcessingJobType.BulkJobMatching)
                    {
                        var matching = scope.ServiceProvider.GetRequiredService<IMatchingService>();
                        await matching.ProcessBulkMatchingJobAsync(nextJob.Id, stoppingToken);
                    }

                    continue;
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in AI background worker loop.");
            }

            await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
        }
    }

    private async Task RecoverInterruptedJobsAsync(CancellationToken cancellationToken)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var staleCutoff = DateTime.UtcNow.AddMinutes(-5);
            var interrupted = await dbContext.AiProcessingJobs
                .Where(j => j.Status == AiProcessingJobStatus.Processing &&
                            (j.StartedAt == null || j.StartedAt < staleCutoff))
                .ToListAsync(cancellationToken);

            foreach (var job in interrupted)
            {
                job.Status = AiProcessingJobStatus.Pending;
                job.RetryAfter = null;
            }

            if (interrupted.Count > 0)
            {
                await dbContext.SaveChangesAsync(cancellationToken);
                _logger.LogInformation("Recovered {Count} interrupted AI processing job(s).", interrupted.Count);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Unable to recover interrupted AI jobs on startup.");
        }
    }
}

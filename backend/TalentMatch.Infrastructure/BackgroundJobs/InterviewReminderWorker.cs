using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.BackgroundJobs;

public sealed class InterviewReminderWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<InterviewReminderWorker> _logger;

    public InterviewReminderWorker(
        IServiceScopeFactory scopeFactory,
        ILogger<InterviewReminderWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    public async Task ProcessPendingRemindersAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var now = DateTime.UtcNow;
        var reminderWindowEnd = now.AddHours(24);

        var dueInterviews = await dbContext.Interviews
            .Include(i => i.Application).ThenInclude(a => a.CandidateProfile)
            .Include(i => i.Application).ThenInclude(a => a.Job)
            .Where(i =>
                i.Status == InterviewStatus.Scheduled &&
                i.ReminderSentAt == null &&
                i.ScheduledStartAt > now &&
                i.ScheduledStartAt <= reminderWindowEnd &&
                i.CreatedAt <= i.ScheduledStartAt.AddHours(-24))
            .Take(100)
            .ToListAsync(cancellationToken);

        foreach (var interview in dueInterviews)
        {
            var dedupKey = $"interview-reminder-{interview.Id}";
            var alreadyNotified = await dbContext.Notifications
                .AsNoTracking()
                .AnyAsync(n => n.UserId == interview.Application.CandidateProfile.UserId && n.DeduplicationKey == dedupKey, cancellationToken);

            if (!alreadyNotified)
            {
                dbContext.Notifications.Add(new Notification
                {
                    Id = Guid.NewGuid(),
                    UserId = interview.Application.CandidateProfile.UserId,
                    Type = NotificationType.InterviewReminder,
                    Title = "Upcoming Interview Reminder",
                    Message = $"Reminder: Your {interview.RoundName} interview for {interview.Application.Job.Title} is within 24 hours.",
                    RelatedEntityType = "Interview",
                    RelatedEntityId = interview.Id,
                    DeduplicationKey = dedupKey,
                    CreatedAt = now
                });
            }

            interview.ReminderSentAt = now;
        }

        if (dueInterviews.Count > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessPendingRemindersAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in InterviewReminderWorker.");
            }

            await Task.Delay(TimeSpan.FromSeconds(60), stoppingToken);
        }
    }
}

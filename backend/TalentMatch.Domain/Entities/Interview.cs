using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class Interview : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Guid ScheduledByRecruiterId { get; set; }
    public string InterviewerName { get; set; } = string.Empty;
    public string? InterviewerEmail { get; set; }
    public string NormalizedInterviewerKey { get; set; } = string.Empty;
    public string RoundName { get; set; } = string.Empty;
    public int RoundNumber { get; set; } = 1;
    public InterviewType InterviewType { get; set; }
    public DateTime ScheduledStartAt { get; set; }
    public DateTime ScheduledEndAt { get; set; }
    public string TimeZoneId { get; set; } = "Asia/Kolkata";
    public string? MeetingUrl { get; set; }
    public string? PhysicalLocation { get; set; }
    public string? Instructions { get; set; }
    public InterviewStatus Status { get; set; } = InterviewStatus.Scheduled;
    public string? CancellationReason { get; set; }
    public DateTime? ReminderSentAt { get; set; }
    public Guid ConcurrencyStamp { get; set; } = Guid.NewGuid();

    public JobApplication Application { get; set; } = null!;
    public RecruiterProfile ScheduledByRecruiter { get; set; } = null!;
    public ICollection<InterviewFeedback> Feedbacks { get; set; } = new List<InterviewFeedback>();
}

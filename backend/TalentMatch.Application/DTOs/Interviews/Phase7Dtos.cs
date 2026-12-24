using System.ComponentModel.DataAnnotations;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.DTOs.Interviews;

public sealed class ScheduleInterviewDto
{
    [Required]
    [StringLength(120, MinimumLength = 2)]
    public string InterviewerName { get; set; } = string.Empty;

    [EmailAddress]
    [StringLength(256)]
    public string? InterviewerEmail { get; set; }

    [Required]
    [StringLength(80, MinimumLength = 2)]
    public string RoundName { get; set; } = string.Empty;

    [Range(1, 20)]
    public int RoundNumber { get; set; } = 1;

    [Required]
    public InterviewType InterviewType { get; set; } = InterviewType.Online;

    [Required]
    public DateTime ScheduledStartAt { get; set; }

    [Required]
    public DateTime ScheduledEndAt { get; set; }

    [StringLength(80)]
    public string TimeZoneId { get; set; } = "Asia/Kolkata";

    [Url(ErrorMessage = "Meeting URL must be a valid URL.")]
    [StringLength(500)]
    public string? MeetingUrl { get; set; }

    [StringLength(300)]
    public string? PhysicalLocation { get; set; }

    [StringLength(2000)]
    public string? Instructions { get; set; }
}

public sealed class RescheduleInterviewDto
{
    [Required]
    public DateTime ScheduledStartAt { get; set; }

    [Required]
    public DateTime ScheduledEndAt { get; set; }

    [StringLength(80)]
    public string? TimeZoneId { get; set; }

    [Url(ErrorMessage = "Meeting URL must be a valid URL.")]
    [StringLength(500)]
    public string? MeetingUrl { get; set; }

    [StringLength(300)]
    public string? PhysicalLocation { get; set; }

    [StringLength(2000)]
    public string? Instructions { get; set; }

    public Guid? ExpectedConcurrencyStamp { get; set; }
}

public sealed class CancelInterviewDto
{
    [StringLength(500)]
    public string? CancellationReason { get; set; }

    public Guid? ExpectedConcurrencyStamp { get; set; }
}

public sealed record InterviewDto(
    Guid Id,
    Guid ApplicationId,
    Guid JobId,
    string JobTitle,
    string CandidateName,
    string CandidateEmail,
    string InterviewerName,
    string? InterviewerEmail,
    string RoundName,
    int RoundNumber,
    InterviewType InterviewType,
    DateTime ScheduledStartAt,
    DateTime ScheduledEndAt,
    string TimeZoneId,
    string? MeetingUrl,
    string? PhysicalLocation,
    string? Instructions,
    InterviewStatus Status,
    string? CancellationReason,
    Guid ConcurrencyStamp,
    DateTime CreatedAt,
    IReadOnlyList<InterviewFeedbackDto> Feedbacks);

public sealed record CandidateInterviewDto(
    Guid Id,
    Guid ApplicationId,
    Guid JobId,
    string JobTitle,
    string CompanyName,
    string RoundName,
    int RoundNumber,
    InterviewType InterviewType,
    DateTime ScheduledStartAt,
    DateTime ScheduledEndAt,
    string TimeZoneId,
    string? MeetingUrl,
    string? PhysicalLocation,
    string? Instructions,
    InterviewStatus Status,
    string? CancellationReason);

public sealed class UpsertInterviewFeedbackDto
{
    [Range(1, 5)]
    public int? TechnicalRating { get; set; }

    [Range(1, 5)]
    public int? CommunicationRating { get; set; }

    [Range(1, 5)]
    public int? OverallRating { get; set; }

    [Required]
    [StringLength(2000, MinimumLength = 2)]
    public string Strengths { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 2)]
    public string ImprovementAreas { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 2)]
    public string Comments { get; set; } = string.Empty;

    [Required]
    public InterviewRecommendation Recommendation { get; set; }
}

public sealed record InterviewFeedbackDto(
    Guid Id,
    Guid InterviewId,
    Guid RecruiterProfileId,
    string AuthorName,
    bool IsOwnFeedback,
    int? TechnicalRating,
    int? CommunicationRating,
    int? OverallRating,
    string Strengths,
    string ImprovementAreas,
    string Comments,
    InterviewRecommendation Recommendation,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed class IssueOfferDto
{
    [Required]
    [StringLength(160, MinimumLength = 2)]
    public string PositionTitle { get; set; } = string.Empty;

    [Range(0, double.MaxValue)]
    public decimal? SalaryAmount { get; set; }

    [StringLength(10)]
    public string SalaryCurrency { get; set; } = "INR";

    public SalaryPeriod? SalaryPeriod { get; set; }

    public DateOnly? ProposedJoiningDate { get; set; }

    [Required]
    public DateTime ResponseDeadline { get; set; }

    [StringLength(2000)]
    public string? OfferMessage { get; set; }
}

public sealed record OfferDto(
    Guid Id,
    Guid ApplicationId,
    Guid JobId,
    string JobTitle,
    string CompanyName,
    string CandidateName,
    string PositionTitle,
    decimal? SalaryAmount,
    string SalaryCurrency,
    SalaryPeriod? SalaryPeriod,
    DateOnly? ProposedJoiningDate,
    DateTime ResponseDeadline,
    string? OfferMessage,
    OfferStatus Status,
    Guid ConcurrencyStamp,
    DateTime IssuedAt,
    DateTime? RespondedAt);

public sealed record NotificationDto(
    Guid Id,
    NotificationType Type,
    string Title,
    string Message,
    string? RelatedEntityType,
    Guid? RelatedEntityId,
    bool IsRead,
    DateTime? ReadAt,
    DateTime CreatedAt);

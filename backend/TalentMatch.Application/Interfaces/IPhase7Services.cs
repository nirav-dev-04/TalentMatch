using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Interviews;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.Interfaces;

public interface IInterviewService
{
    Task<Result<InterviewDto>> ScheduleAsync(Guid userId, Guid applicationId, ScheduleInterviewDto dto, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<InterviewDto>>> GetRecruiterInterviewsAsync(
        Guid userId,
        Guid? jobId,
        InterviewStatus? status,
        bool? upcomingOnly,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task<Result<InterviewDto>> GetInterviewByIdAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default);
    Task<Result<InterviewDto>> RescheduleAsync(Guid userId, Guid interviewId, RescheduleInterviewDto dto, CancellationToken cancellationToken = default);
    Task<Result<InterviewDto>> CancelAsync(Guid userId, Guid interviewId, CancelInterviewDto dto, CancellationToken cancellationToken = default);
    Task<Result<InterviewDto>> MarkCompletedAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default);
    Task<Result<InterviewDto>> MarkNoShowAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CandidateInterviewDto>>> GetCandidateInterviewsAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<InterviewFeedbackDto>>> GetFeedbacksAsync(Guid userId, Guid interviewId, CancellationToken cancellationToken = default);
    Task<Result<InterviewFeedbackDto>> AddFeedbackAsync(Guid userId, Guid interviewId, UpsertInterviewFeedbackDto dto, CancellationToken cancellationToken = default);
    Task<Result<InterviewFeedbackDto>> UpdateFeedbackAsync(Guid userId, Guid interviewId, Guid feedbackId, UpsertInterviewFeedbackDto dto, CancellationToken cancellationToken = default);
}

public interface IOfferService
{
    Task<Result<OfferDto>> IssueOfferAsync(Guid userId, Guid applicationId, IssueOfferDto dto, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<OfferDto>>> GetApplicationOffersAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<OfferDto>>> GetCandidateOffersAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<OfferDto>> GetOfferByIdAsync(Guid userId, Guid offerId, CancellationToken cancellationToken = default);
    Task<Result<OfferDto>> AcceptOfferAsync(Guid userId, Guid offerId, CancellationToken cancellationToken = default);
    Task<Result<OfferDto>> DeclineOfferAsync(Guid userId, Guid offerId, CancellationToken cancellationToken = default);
    Task<Result<OfferDto>> WithdrawOfferAsync(Guid userId, Guid offerId, CancellationToken cancellationToken = default);
    Task<Result<bool>> ConfirmHireAsync(Guid userId, Guid applicationId, CancellationToken cancellationToken = default);
}

public interface INotificationService
{
    Task CreateAsync(
        Guid userId,
        NotificationType type,
        string title,
        string message,
        string? relatedEntityType = null,
        Guid? relatedEntityId = null,
        string? deduplicationKey = null,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<NotificationDto>>> GetMyNotificationsAsync(
        Guid userId,
        bool? unreadOnly,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<int>> GetUnreadCountAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<bool>> MarkAsReadAsync(Guid userId, Guid notificationId, CancellationToken cancellationToken = default);
    Task<Result<int>> MarkAllAsReadAsync(Guid userId, CancellationToken cancellationToken = default);
}

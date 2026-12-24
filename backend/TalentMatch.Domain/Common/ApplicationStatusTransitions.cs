using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Common;

public static class ApplicationStatusTransitions
{
    private static readonly Dictionary<ApplicationStatus, ApplicationStatus[]> AllowedRecruiterTransitions = new()
    {
        [ApplicationStatus.Applied] =
        [
            ApplicationStatus.UnderReview,
            ApplicationStatus.Shortlisted,
            ApplicationStatus.Rejected
        ],
        [ApplicationStatus.UnderReview] =
        [
            ApplicationStatus.Shortlisted,
            ApplicationStatus.Rejected
        ],
        [ApplicationStatus.Shortlisted] =
        [
            ApplicationStatus.InterviewScheduled,
            ApplicationStatus.Rejected
        ],
        [ApplicationStatus.InterviewScheduled] =
        [
            ApplicationStatus.InterviewCompleted,
            ApplicationStatus.Shortlisted,
            ApplicationStatus.Rejected
        ],
        [ApplicationStatus.InterviewCompleted] =
        [
            ApplicationStatus.InterviewScheduled,
            ApplicationStatus.OfferIssued,
            ApplicationStatus.Rejected
        ],
        [ApplicationStatus.OfferIssued] =
        [
            ApplicationStatus.Hired,
            ApplicationStatus.InterviewCompleted,
            ApplicationStatus.Rejected
        ]
    };

    private static readonly HashSet<ApplicationStatus> TerminalStatuses =
    [
        ApplicationStatus.Hired,
        ApplicationStatus.Rejected,
        ApplicationStatus.Withdrawn
    ];

    public static bool IsTerminal(ApplicationStatus status) => TerminalStatuses.Contains(status);

    public static bool CanRecruiterTransition(ApplicationStatus current, ApplicationStatus target)
    {
        if (current == target) return false;
        return AllowedRecruiterTransitions.TryGetValue(current, out var allowed) && allowed.Contains(target);
    }

    public static bool CanCandidateWithdraw(ApplicationStatus current) => !IsTerminal(current);

    public static bool CanCandidateReapply(ApplicationStatus current) => current == ApplicationStatus.Withdrawn;

    public static IReadOnlyList<ApplicationStatus> GetAllowedRecruiterTargets(ApplicationStatus current) =>
        AllowedRecruiterTransitions.TryGetValue(current, out var allowed) ? allowed : [];

    /// <summary>
    /// Manual recruiter status transitions via PATCH /api/applications/{id}/status
    /// (InterviewScheduled, InterviewCompleted, OfferIssued, and Hired are driven by their dedicated endpoints).
    /// </summary>
    public static IReadOnlyList<ApplicationStatus> GetManualRecruiterTargets(ApplicationStatus current) =>
        GetAllowedRecruiterTargets(current)
            .Where(s => s is ApplicationStatus.UnderReview or ApplicationStatus.Shortlisted or ApplicationStatus.Rejected)
            .ToList();
}

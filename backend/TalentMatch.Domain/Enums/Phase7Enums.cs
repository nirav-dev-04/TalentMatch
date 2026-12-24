namespace TalentMatch.Domain.Enums;

public enum InterviewType
{
    Online = 1,
    OnSite = 2,
    Phone = 3
}

public enum InterviewStatus
{
    Scheduled = 1,
    Completed = 2,
    Cancelled = 3,
    NoShow = 4
}

public enum InterviewRecommendation
{
    ProceedToNextRound = 1,
    ConsiderForOffer = 2,
    Hold = 3,
    Reject = 4
}

public enum OfferStatus
{
    Issued = 1,
    Accepted = 2,
    Declined = 3,
    Withdrawn = 4,
    Expired = 5
}

public enum NotificationType
{
    ApplicationSubmitted = 1,
    ApplicationStatusChanged = 2,
    CandidateShortlisted = 3,
    InterviewScheduled = 4,
    InterviewRescheduled = 5,
    InterviewCancelled = 6,
    InterviewReminder = 7,
    InterviewCompleted = 8,
    OfferIssued = 9,
    OfferAccepted = 10,
    OfferDeclined = 11,
    OfferWithdrawn = 12,
    CandidateHired = 13,
    ResumeProcessingCompleted = 14,
    ResumeProcessingFailed = 15,
    CompanyVerificationChanged = 16
}

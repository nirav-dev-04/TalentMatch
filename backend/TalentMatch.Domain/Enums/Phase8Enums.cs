namespace TalentMatch.Domain.Enums;

public enum JobModerationStatus
{
    Normal = 1,
    UnderReview = 2,
    Restricted = 3
}

public enum JobReportReason
{
    FakeJob = 1,
    MisleadingInformation = 2,
    SuspiciousCompany = 3,
    InappropriateContent = 4,
    Discrimination = 5,
    Other = 6
}

public enum JobReportStatus
{
    Pending = 1,
    UnderReview = 2,
    Resolved = 3,
    Dismissed = 4
}

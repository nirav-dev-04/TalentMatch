namespace TalentMatch.Domain.Enums;

public enum CompanyVerificationStatus
{
    Pending = 1,
    Verified = 2,
    Rejected = 3,
    Suspended = 4
}

public enum JobStatus
{
    Draft = 1,
    Published = 2,
    Closed = 3,
    Archived = 4
}

public enum SalaryPeriod
{
    Monthly = 1,
    Annual = 2
}

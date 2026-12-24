namespace TalentMatch.Domain.Enums;

public enum ExperienceLevel
{
    Fresher = 1,
    Junior = 2,
    MidLevel = 3,
    Senior = 4
}

public enum JobType
{
    FullTime = 1,
    PartTime = 2,
    Internship = 3,
    Contract = 4
}

public enum WorkMode
{
    OnSite = 1,
    Hybrid = 2,
    Remote = 3
}

public enum ResumeParsingStatus
{
    Pending = 1,
    Processing = 2,
    Completed = 3,
    Failed = 4
}

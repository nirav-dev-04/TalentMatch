namespace TalentMatch.Domain.Enums;

public enum UserRole
{
    Candidate = 1,
    Recruiter = 2,
    Admin = 3
}

public static class AppRoles
{
    public const string Candidate = nameof(UserRole.Candidate);
    public const string Recruiter = nameof(UserRole.Recruiter);
    public const string Admin = nameof(UserRole.Admin);

    public static readonly string[] All = [Candidate, Recruiter, Admin];
    public static readonly string[] PublicRegistrationRoles = [Candidate, Recruiter];
}

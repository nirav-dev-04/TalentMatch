using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class Company : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Industry { get; set; } = string.Empty;
    public string? Website { get; set; }
    public string Location { get; set; } = string.Empty;
    public string? CompanySize { get; set; }
    public string ContactEmail { get; set; } = string.Empty;
    public string? LogoStoragePath { get; set; }
    public CompanyVerificationStatus VerificationStatus { get; set; } = CompanyVerificationStatus.Pending;
    public Guid ConcurrencyStamp { get; set; } = Guid.NewGuid();

    public ICollection<RecruiterProfile> Recruiters { get; set; } = new List<RecruiterProfile>();
    public ICollection<Job> Jobs { get; set; } = new List<Job>();
}

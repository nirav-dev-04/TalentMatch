using TalentMatch.Domain.Common;

namespace TalentMatch.Domain.Entities;

public class RecruiterProfile : BaseEntity
{
    public Guid UserId { get; set; }
    public Guid? CompanyId { get; set; }
    public string? Designation { get; set; }
    public string? PhoneNumber { get; set; }

    public Company? Company { get; set; }
    public ICollection<Job> CreatedJobs { get; set; } = new List<Job>();
}

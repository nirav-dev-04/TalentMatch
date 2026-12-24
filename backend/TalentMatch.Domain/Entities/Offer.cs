using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class Offer : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Guid IssuedByRecruiterId { get; set; }
    public string PositionTitle { get; set; } = string.Empty;
    public decimal? SalaryAmount { get; set; }
    public string SalaryCurrency { get; set; } = "INR";
    public SalaryPeriod? SalaryPeriod { get; set; }
    public DateOnly? ProposedJoiningDate { get; set; }
    public DateTime ResponseDeadline { get; set; }
    public string? OfferMessage { get; set; }
    public OfferStatus Status { get; set; } = OfferStatus.Issued;
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
    public DateTime? RespondedAt { get; set; }
    public Guid ConcurrencyStamp { get; set; } = Guid.NewGuid();

    public JobApplication Application { get; set; } = null!;
    public RecruiterProfile IssuedByRecruiter { get; set; } = null!;
}

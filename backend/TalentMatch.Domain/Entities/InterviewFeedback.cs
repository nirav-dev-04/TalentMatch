using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class InterviewFeedback : BaseEntity
{
    public Guid InterviewId { get; set; }
    public Guid RecruiterProfileId { get; set; }
    public int? TechnicalRating { get; set; }
    public int? CommunicationRating { get; set; }
    public int? OverallRating { get; set; }
    public string Strengths { get; set; } = string.Empty;
    public string ImprovementAreas { get; set; } = string.Empty;
    public string Comments { get; set; } = string.Empty;
    public InterviewRecommendation Recommendation { get; set; }

    public Interview Interview { get; set; } = null!;
    public RecruiterProfile RecruiterProfile { get; set; } = null!;
}

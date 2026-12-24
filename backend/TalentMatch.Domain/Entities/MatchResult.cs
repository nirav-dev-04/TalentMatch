using TalentMatch.Domain.Common;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Domain.Entities;

public class MatchResult : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Guid JobId { get; set; }
    public Guid ResumeId { get; set; }
    public decimal? Score { get; set; }
    public string ComponentScoresJson { get; set; } = "{}";
    public string MatchedSkillsJson { get; set; } = "[]";
    public string UnconfirmedSkillsJson { get; set; } = "[]";
    public string EvidenceJson { get; set; } = "{}";
    public EvidenceCompleteness EvidenceCompleteness { get; set; }
    public string Explanation { get; set; } = string.Empty;
    public string AlgorithmVersion { get; set; } = "1.0.0";
    public int JobRequirementsVersion { get; set; } = 1;

    public JobApplication Application { get; set; } = null!;
    public Job Job { get; set; } = null!;
    public Resume Resume { get; set; } = null!;
}

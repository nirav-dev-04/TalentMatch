namespace TalentMatch.Domain.Enums;

public enum AiProcessingJobType
{
    ResumeParsing = 1,
    BulkJobMatching = 2
}

public enum AiProcessingJobStatus
{
    Pending = 1,
    Processing = 2,
    Completed = 3,
    Failed = 4
}

public enum EvidenceCompleteness
{
    Sufficient = 1,
    Partial = 2,
    Insufficient = 3
}

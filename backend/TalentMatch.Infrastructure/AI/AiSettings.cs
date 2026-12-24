namespace TalentMatch.Infrastructure.AI;

public sealed class AiSettings
{
    public const string SectionName = "AI";

    /// <summary>
    /// Supported values: "None", "Ollama", "OpenAICompatible"
    /// </summary>
    public string Provider { get; set; } = "None";
    public string BaseUrl { get; set; } = string.Empty;
    public string ModelName { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 30;
    public int MaxRetries { get; set; } = 2;
    public int MaxInputCharacters { get; set; } = 12000;
    public int MaxCompletionTokens { get; set; } = 1400;
    public string? ReasoningEffort { get; set; } = "low";

    // Conservative local operating budgets below Groq free-tier limits (10 RPM, 100 RPD, 8,000 TPM, 200,000 TPD)
    public int RequestsPerMinuteLimit { get; set; } = 8;
    public int RequestsPerDayLimit { get; set; } = 90;
    public int TokensPerMinuteLimit { get; set; } = 6500;
    public int TokensPerDayLimit { get; set; } = 180000;
}

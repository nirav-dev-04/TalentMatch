namespace TalentMatch.Infrastructure.Email;

public sealed class EmailSettings
{
    public const string SectionName = "Email";

    /// <summary>
    /// Supported values: "None", "Smtp"
    /// </summary>
    public string Provider { get; set; } = "None";
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public bool EnableSsl { get; set; } = true;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string FromEmail { get; set; } = string.Empty;
    public string FromName { get; set; } = "TalentMatch";
    public string FrontendBaseUrl { get; set; } = "http://localhost:5173";
}

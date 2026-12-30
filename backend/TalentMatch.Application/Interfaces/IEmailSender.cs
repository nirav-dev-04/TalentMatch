using TalentMatch.Application.Common;

namespace TalentMatch.Application.Interfaces;

public interface IEmailSender
{
    bool IsConfigured { get; }

    Task<Result<bool>> SendEmailAsync(
        string toEmail,
        string subject,
        string htmlBody,
        string plainTextBody,
        CancellationToken cancellationToken = default);
}

using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using TalentMatch.Application.Common;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.Infrastructure.Email;

public sealed class SmtpEmailSender : IEmailSender
{
    private readonly EmailSettings _settings;
    private readonly ILogger<SmtpEmailSender> _logger;

    public SmtpEmailSender(IOptions<EmailSettings> options, ILogger<SmtpEmailSender> logger)
    {
        _settings = options.Value;
        _logger = logger;
    }

    public bool IsConfigured =>
        string.Equals(_settings.Provider, "Smtp", StringComparison.OrdinalIgnoreCase) &&
        !string.IsNullOrWhiteSpace(_settings.Host) &&
        !string.IsNullOrWhiteSpace(_settings.FromEmail);

    public async Task<Result<bool>> SendEmailAsync(
        string toEmail,
        string subject,
        string htmlBody,
        string plainTextBody,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            return Result<bool>.Failure(
                ErrorType.Validation,
                "EMAIL_UNAVAILABLE",
                "Email delivery is not configured. Configure Email:Provider, Host, FromEmail, and SMTP credentials via User Secrets.");
        }

        try
        {
            using var message = new MailMessage
            {
                From = new MailAddress(_settings.FromEmail, _settings.FromName),
                Subject = subject,
                Body = htmlBody,
                IsBodyHtml = true
            };
            message.To.Add(new MailAddress(toEmail));
            message.AlternateViews.Add(
                AlternateView.CreateAlternateViewFromString(plainTextBody, null, "text/plain"));

            using var client = new SmtpClient(_settings.Host, _settings.Port)
            {
                EnableSsl = _settings.EnableSsl,
                DeliveryMethod = SmtpDeliveryMethod.Network
            };

            if (!string.IsNullOrWhiteSpace(_settings.Username))
            {
                client.UseDefaultCredentials = false;
                client.Credentials = new NetworkCredential(_settings.Username, _settings.Password);
            }

            await client.SendMailAsync(message, cancellationToken);
            return Result<bool>.Success(true);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "SMTP email delivery failed for {RecipientDomain}.", toEmail.Split('@').LastOrDefault());
            return Result<bool>.Failure(
                ErrorType.Validation,
                "EMAIL_DELIVERY_FAILED",
                "Unable to send recovery email at this time. Please try again later.");
        }
    }
}

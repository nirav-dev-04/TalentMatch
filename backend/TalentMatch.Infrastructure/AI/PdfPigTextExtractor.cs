using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Application.Interfaces;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Exceptions;

namespace TalentMatch.Infrastructure.AI;

public sealed partial class PdfPigTextExtractor : IPdfTextExtractor
{
    private const int MinTextLength = 30;
    private readonly int _maxCharacters;

    public PdfPigTextExtractor(IOptions<AiSettings> aiOptions)
    {
        _maxCharacters = Math.Max(2000, aiOptions.Value.MaxInputCharacters);
    }

    public async Task<PdfExtractionResult> ExtractTextAsync(
        Stream pdfStream,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var memoryStream = new MemoryStream();
            if (pdfStream.CanSeek)
            {
                pdfStream.Position = 0;
            }

            await pdfStream.CopyToAsync(memoryStream, cancellationToken);
            memoryStream.Position = 0;

            if (memoryStream.Length == 0)
            {
                return new PdfExtractionResult(false, string.Empty, 0, "PDF_EMPTY", "The PDF file is empty.");
            }

            using var document = PdfDocument.Open(memoryStream);
            var sb = new StringBuilder();

            foreach (var page in document.GetPages())
            {
                cancellationToken.ThrowIfCancellationRequested();
                if (!string.IsNullOrWhiteSpace(page.Text))
                {
                    sb.AppendLine(page.Text);
                }

                if (sb.Length >= _maxCharacters)
                {
                    break;
                }
            }

            var normalized = MultiWhitespaceRegex().Replace(sb.ToString(), " ").Trim();
            if (normalized.Length < MinTextLength)
            {
                return new PdfExtractionResult(
                    false,
                    normalized,
                    document.NumberOfPages,
                    "PDF_INSUFFICIENT_TEXT",
                    "This PDF appears to be scanned or contains insufficient selectable text. Please enter your profile details manually.");
            }

            if (normalized.Length > _maxCharacters)
            {
                normalized = normalized[.._maxCharacters];
            }

            return new PdfExtractionResult(true, normalized, document.NumberOfPages);
        }
        catch (PdfDocumentEncryptedException)
        {
            return new PdfExtractionResult(
                false,
                string.Empty,
                0,
                "PDF_ENCRYPTED",
                "Password-protected or encrypted PDFs cannot be parsed automatically.");
        }
        catch (Exception)
        {
            return new PdfExtractionResult(
                false,
                string.Empty,
                0,
                "PDF_CORRUPTED",
                "The uploaded PDF appears to be corrupted or unreadable. Please enter your profile details manually.");
        }
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultiWhitespaceRegex();
}

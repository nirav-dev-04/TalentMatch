using System.Collections.Concurrent;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class ResumeService : IResumeService
{
    public const long MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB
    private static readonly byte[] PdfMagicBytes = [0x25, 0x50, 0x44, 0x46, 0x2D]; // "%PDF-"
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "application/x-pdf"
    };

    private static readonly ConcurrentDictionary<Guid, SemaphoreSlim> UploadLocks = new();
    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IFileStorageService _fileStorageService;
    private readonly ILogger<ResumeService> _logger;

    public ResumeService(
        AppDbContext dbContext,
        UserManager<ApplicationUser> userManager,
        IFileStorageService fileStorageService,
        ILogger<ResumeService> logger)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _fileStorageService = fileStorageService;
        _logger = logger;
    }

    public async Task<Result<IReadOnlyList<ResumeDto>>> GetMyResumesAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetOrCreateCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<ResumeDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate access required.");
        }

        var resumes = await _dbContext.Resumes
            .AsNoTracking()
            .Where(r => r.CandidateProfileId == profile.Id)
            .OrderByDescending(r => r.UploadedAt)
            .Select(r => new ResumeDto(
                r.Id, r.OriginalFileName, r.ContentType, r.FileSize, r.IsActive, r.ParsingStatus, r.UploadedAt))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<ResumeDto>>.Success(resumes);
    }

    public async Task<Result<ResumeDto>> UploadResumeAsync(
        Guid userId,
        string originalFileName,
        string contentType,
        long fileSize,
        Stream fileStream,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetOrCreateCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ResumeDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate access required.");
        }

        if (fileSize <= 0)
        {
            return Result<ResumeDto>.Failure(ErrorType.Validation, "Invalid file", "Uploaded file is empty.");
        }

        if (fileSize > MaxFileSizeBytes)
        {
            return Result<ResumeDto>.Failure(ErrorType.Validation, "File too large", "Resume file size cannot exceed 5 MB.");
        }

        var safeOriginalName = Path.GetFileName(originalFileName);
        if (!Path.GetExtension(safeOriginalName).Equals(".pdf", StringComparison.OrdinalIgnoreCase))
        {
            return Result<ResumeDto>.Failure(ErrorType.Validation, "Invalid file type", "Only PDF (.pdf) files are accepted.");
        }

        if (string.IsNullOrWhiteSpace(contentType) || !AllowedContentTypes.Contains(contentType.Split(';')[0].Trim()))
        {
            return Result<ResumeDto>.Failure(ErrorType.Validation, "Invalid content type", "Only application/pdf content type is allowed.");
        }

        if (!await HasValidPdfSignatureAsync(fileStream, cancellationToken))
        {
            return Result<ResumeDto>.Failure(ErrorType.Validation, "Invalid PDF signature", "The uploaded file is not a valid PDF document.");
        }

        string? contentHash = null;
        if (fileStream.CanSeek)
        {
            fileStream.Position = 0;
            var hashBytes = await SHA256.HashDataAsync(fileStream, cancellationToken);
            contentHash = Convert.ToHexString(hashBytes);
            fileStream.Position = 0;
        }

        var (storedFileName, storagePath) = await _fileStorageService.SaveResumeAsync(
            profile.Id,
            fileStream,
            cancellationToken);

        var gate = UploadLocks.GetOrAdd(profile.Id, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            if (!string.IsNullOrWhiteSpace(contentHash))
            {
                var duplicateResume = await _dbContext.Resumes
                    .FirstOrDefaultAsync(r =>
                        r.CandidateProfileId == profile.Id &&
                        r.ContentHash == contentHash,
                        cancellationToken);

                if (duplicateResume is not null)
                {
                    if (!duplicateResume.IsActive)
                    {
                        var currentActives = await _dbContext.Resumes
                            .Where(r => r.CandidateProfileId == profile.Id && r.IsActive && r.Id != duplicateResume.Id)
                            .ToListAsync(cancellationToken);
                        foreach (var a in currentActives)
                        {
                            a.IsActive = false;
                            a.UpdatedAt = DateTime.UtcNow;
                        }
                        duplicateResume.IsActive = true;
                        duplicateResume.UpdatedAt = DateTime.UtcNow;
                        await _dbContext.SaveChangesAsync(cancellationToken);
                    }

                    await _fileStorageService.DeleteAsync(storagePath, cancellationToken);
                    return Result<ResumeDto>.Success(MapDto(duplicateResume));
                }
            }

            await using var transaction = _dbContext.Database.IsRelational()
                ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
                : null;

            var activeResumes = await _dbContext.Resumes
                .Where(r => r.CandidateProfileId == profile.Id && r.IsActive)
                .ToListAsync(cancellationToken);

            foreach (var existing in activeResumes)
            {
                existing.IsActive = false;
                existing.UpdatedAt = DateTime.UtcNow;
            }

            if (activeResumes.Count > 0)
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            var resume = new Resume
            {
                Id = Guid.NewGuid(),
                CandidateProfileId = profile.Id,
                OriginalFileName = safeOriginalName,
                StoredFileName = storedFileName,
                StoragePath = storagePath,
                ContentType = "application/pdf",
                FileSize = fileSize,
                ContentHash = contentHash,
                IsActive = true,
                ParsingStatus = ResumeParsingStatus.Pending,
                UploadedAt = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow
            };

            _dbContext.Resumes.Add(resume);
            await _dbContext.SaveChangesAsync(cancellationToken);

            if (transaction is not null)
            {
                await transaction.CommitAsync(cancellationToken);
            }

            return Result<ResumeDto>.Success(MapDto(resume));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to persist resume metadata for candidate {CandidateProfileId}; cleaning up file.", profile.Id);
            await _fileStorageService.DeleteAsync(storagePath, cancellationToken);
            throw;
        }
        finally
        {
            gate.Release();
        }
    }

    public async Task<Result<ResumeFileResult>> GetResumeFileAsync(
        Guid userId,
        Guid resumeId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetOrCreateCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ResumeFileResult>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate access required.");
        }

        var resume = await _dbContext.Resumes
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == resumeId && r.CandidateProfileId == profile.Id, cancellationToken);

        if (resume is null)
        {
            return Result<ResumeFileResult>.Failure(ErrorType.NotFound, "Resume not found", "Resume not found.");
        }

        var stream = await _fileStorageService.OpenReadAsync(resume.StoragePath, cancellationToken);
        if (stream is null)
        {
            return Result<ResumeFileResult>.Failure(ErrorType.NotFound, "Resume file missing", "Resume file could not be located.");
        }

        return Result<ResumeFileResult>.Success(new ResumeFileResult(stream, resume.OriginalFileName, resume.ContentType));
    }

    public async Task<Result<ResumeDto>> ActivateResumeAsync(
        Guid userId,
        Guid resumeId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetOrCreateCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ResumeDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate access required.");
        }

        var target = await _dbContext.Resumes
            .FirstOrDefaultAsync(r => r.Id == resumeId && r.CandidateProfileId == profile.Id, cancellationToken);

        if (target is null)
        {
            return Result<ResumeDto>.Failure(ErrorType.NotFound, "Resume not found", "Resume not found.");
        }

        if (!target.IsActive)
        {
            await using var transaction = _dbContext.Database.IsRelational()
                ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
                : null;

            var currentlyActive = await _dbContext.Resumes
                .Where(r => r.CandidateProfileId == profile.Id && r.IsActive)
                .ToListAsync(cancellationToken);

            foreach (var r in currentlyActive)
            {
                r.IsActive = false;
                r.UpdatedAt = DateTime.UtcNow;
            }

            if (currentlyActive.Count > 0)
            {
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            target.IsActive = true;
            target.UpdatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync(cancellationToken);

            if (transaction is not null)
            {
                await transaction.CommitAsync(cancellationToken);
            }
        }

        return Result<ResumeDto>.Success(MapDto(target));
    }

    public async Task<Result<bool>> DeleteResumeAsync(
        Guid userId,
        Guid resumeId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetOrCreateCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate access required.");
        }

        var resume = await _dbContext.Resumes
            .FirstOrDefaultAsync(r => r.Id == resumeId && r.CandidateProfileId == profile.Id, cancellationToken);

        if (resume is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Resume not found", "Resume not found.");
        }

        var isReferenced = await _dbContext.Applications
            .AsNoTracking()
            .AnyAsync(a => a.ResumeId == resumeId, cancellationToken);

        if (isReferenced)
        {
            return Result<bool>.Failure(
                ErrorType.Conflict,
                "Resume in use",
                "This resume is referenced by one or more submitted job applications and cannot be deleted.");
        }

        var storagePath = resume.StoragePath;
        _dbContext.Resumes.Remove(resume);
        await _dbContext.SaveChangesAsync(cancellationToken);
        await _fileStorageService.DeleteAsync(storagePath, cancellationToken);

        return Result<bool>.Success(true);
    }

    private async Task<CandidateProfile?> GetOrCreateCandidateProfileAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive || !await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return null;
        }

        var profile = await _dbContext.CandidateProfiles
            .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);

        if (profile is null)
        {
            profile = new CandidateProfile
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                CreatedAt = DateTime.UtcNow
            };
            _dbContext.CandidateProfiles.Add(profile);
            await _dbContext.SaveChangesAsync(cancellationToken);
        }

        return profile;
    }

    private static async Task<bool> HasValidPdfSignatureAsync(Stream stream, CancellationToken cancellationToken)
    {
        if (stream.CanSeek)
        {
            stream.Position = 0;
        }

        var header = new byte[PdfMagicBytes.Length];
        var bytesRead = await stream.ReadAsync(header.AsMemory(0, header.Length), cancellationToken);

        if (stream.CanSeek)
        {
            stream.Position = 0;
        }

        if (bytesRead < PdfMagicBytes.Length)
        {
            return false;
        }

        return header.SequenceEqual(PdfMagicBytes);
    }

    private static ResumeDto MapDto(Resume r) =>
        new(r.Id, r.OriginalFileName, r.ContentType, r.FileSize, r.IsActive, r.ParsingStatus, r.UploadedAt);
}

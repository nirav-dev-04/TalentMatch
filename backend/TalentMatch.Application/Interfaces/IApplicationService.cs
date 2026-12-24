using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Applications;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.Interfaces;

public interface IApplicationService
{
    Task<Result<CandidateApplicationDetailsDto>> ApplyAsync(
        Guid userId,
        Guid jobId,
        ApplyJobDto dto,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<CandidateApplicationSummaryDto>>> GetCandidateApplicationsAsync(
        Guid userId,
        string? search,
        ApplicationStatus? status,
        string? sortBy,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<CandidateApplicationDetailsDto>> GetCandidateApplicationByIdAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CandidateStatusHistoryDto>>> GetCandidateApplicationHistoryAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<CandidateApplicationDetailsDto>> WithdrawAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<CandidateApplicationDetailsDto>> ReapplyAsync(
        Guid userId,
        Guid applicationId,
        ReapplyDto? dto = null,
        CancellationToken cancellationToken = default);

    Task<Result<CandidateDashboardSummaryDto>> GetCandidateDashboardSummaryAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResult<RecruiterApplicantSummaryDto>>> GetRecruiterApplicationsAsync(
        Guid userId,
        Guid? jobId,
        string? search,
        ApplicationStatus? status,
        string? skill,
        string? sortBy,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<RecruiterApplicationDetailsDto>> GetRecruiterApplicationByIdAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<RecruiterApplicationDetailsDto>> UpdateStatusAsync(
        Guid userId,
        Guid applicationId,
        UpdateApplicationStatusDto dto,
        CancellationToken cancellationToken = default);

    Task<Result<ResumeFileResult>> GetSubmittedResumeFileAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<RecruiterNoteDto>>> GetNotesAsync(
        Guid userId,
        Guid applicationId,
        CancellationToken cancellationToken = default);

    Task<Result<RecruiterNoteDto>> AddNoteAsync(
        Guid userId,
        Guid applicationId,
        UpsertRecruiterNoteDto dto,
        CancellationToken cancellationToken = default);

    Task<Result<RecruiterNoteDto>> UpdateNoteAsync(
        Guid userId,
        Guid applicationId,
        Guid noteId,
        UpsertRecruiterNoteDto dto,
        CancellationToken cancellationToken = default);

    Task<Result<bool>> DeleteNoteAsync(
        Guid userId,
        Guid applicationId,
        Guid noteId,
        CancellationToken cancellationToken = default);

    Task<Result<RecruiterPipelineDto>> GetPipelineAsync(
        Guid userId,
        Guid? jobId,
        ApplicationStatus? status,
        CancellationToken cancellationToken = default);
}

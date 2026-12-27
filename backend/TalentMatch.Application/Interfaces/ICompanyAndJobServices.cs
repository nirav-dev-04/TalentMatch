using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.DTOs.Recruiter;
using TalentMatch.Domain.Enums;

namespace TalentMatch.Application.Interfaces;

public interface IRecruiterService
{
    Task<Result<RecruiterProfileDto>> GetMyProfileAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<RecruiterProfileDto>> UpdateMyProfileAsync(Guid userId, UpdateRecruiterProfileDto dto, CancellationToken cancellationToken = default);
    Task<Result<RecruiterDashboardDto>> GetDashboardAsync(Guid userId, CancellationToken cancellationToken = default);
}

public interface ICompanyService
{
    Task<Result<CompanyDto>> CreateCompanyAsync(Guid userId, UpsertCompanyDto dto, CancellationToken cancellationToken = default);
    Task<Result<CompanyDto>> GetMyCompanyAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<CompanyDto>> UpdateMyCompanyAsync(Guid userId, UpsertCompanyDto dto, CancellationToken cancellationToken = default);
    Task<Result<PublicCompanyDto>> GetPublicCompanyAsync(Guid companyId, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<PublicJobDto>>> GetPublicCompanyJobsAsync(
        Guid companyId,
        int page,
        int pageSize,
        Guid? candidateUserId = null,
        CancellationToken cancellationToken = default);
    Task<Result<CompanyDto>> VerifyCompanyAsync(
        Guid companyId,
        CompanyVerificationStatus status,
        Guid? adminUserId = null,
        string? reason = null,
        CancellationToken cancellationToken = default);
}

public interface IJobService
{
    Task<Result<RecruiterJobDto>> CreateDraftJobAsync(Guid userId, UpsertJobDto dto, CancellationToken cancellationToken = default);
    Task<Result<RecruiterJobDto>> UpdateJobAsync(Guid userId, Guid jobId, UpsertJobDto dto, CancellationToken cancellationToken = default);
    Task<Result<RecruiterJobDto>> PublishJobAsync(Guid userId, Guid jobId, CancellationToken cancellationToken = default);
    Task<Result<RecruiterJobDto>> CloseJobAsync(Guid userId, Guid jobId, CancellationToken cancellationToken = default);
    Task<Result<RecruiterJobDto>> ArchiveJobAsync(Guid userId, Guid jobId, CancellationToken cancellationToken = default);
    Task<Result<PagedResult<RecruiterJobDto>>> GetRecruiterJobsAsync(
        Guid userId,
        string? search,
        JobStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task<Result<RecruiterJobDto>> GetRecruiterJobByIdAsync(Guid userId, Guid jobId, CancellationToken cancellationToken = default);

    Task<PagedResult<PublicJobDto>> SearchPublicJobsAsync(
        PublicJobSearchQuery query,
        Guid? candidateUserId = null,
        CancellationToken cancellationToken = default);
    Task<PublicJobSuggestionsDto> GetPublicJobSuggestionsAsync(
        string? q,
        int limit = 8,
        CancellationToken cancellationToken = default);
    Task<Result<PublicJobDto>> GetPublicJobByIdAsync(
        Guid jobId,
        Guid? candidateUserId = null,
        CancellationToken cancellationToken = default);
}

public interface ISavedJobService
{
    Task<Result<IReadOnlyList<SavedJobDto>>> GetSavedJobsAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<SavedJobDto>> SaveJobAsync(Guid userId, Guid jobId, CancellationToken cancellationToken = default);
    Task<Result<bool>> RemoveSavedJobAsync(Guid userId, Guid jobId, CancellationToken cancellationToken = default);
}

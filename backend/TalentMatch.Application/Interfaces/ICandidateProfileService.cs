using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Candidate;

namespace TalentMatch.Application.Interfaces;

public interface ICandidateProfileService
{
    Task<Result<CandidateProfileDto>> GetMyProfileAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<CandidateProfileDto>> UpdateMyProfileAsync(Guid userId, UpdateCandidateProfileDto dto, CancellationToken cancellationToken = default);
    Task<Result<ProfileCompletionDto>> GetProfileCompletionAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<EducationDto>>> GetEducationsAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<EducationDto>> AddEducationAsync(Guid userId, UpsertEducationDto dto, CancellationToken cancellationToken = default);
    Task<Result<EducationDto>> UpdateEducationAsync(Guid userId, Guid educationId, UpsertEducationDto dto, CancellationToken cancellationToken = default);
    Task<Result<bool>> DeleteEducationAsync(Guid userId, Guid educationId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<ExperienceDto>>> GetExperiencesAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<ExperienceDto>> AddExperienceAsync(Guid userId, UpsertExperienceDto dto, CancellationToken cancellationToken = default);
    Task<Result<ExperienceDto>> UpdateExperienceAsync(Guid userId, Guid experienceId, UpsertExperienceDto dto, CancellationToken cancellationToken = default);
    Task<Result<bool>> DeleteExperienceAsync(Guid userId, Guid experienceId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<SkillDto>>> GetCandidateSkillsAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<SkillDto>> AddCandidateSkillAsync(Guid userId, AddCandidateSkillDto dto, CancellationToken cancellationToken = default);
    Task<Result<bool>> RemoveCandidateSkillAsync(Guid userId, Guid skillId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<ProjectDto>>> GetProjectsAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<ProjectDto>> AddProjectAsync(Guid userId, UpsertProjectDto dto, CancellationToken cancellationToken = default);
    Task<Result<ProjectDto>> UpdateProjectAsync(Guid userId, Guid projectId, UpsertProjectDto dto, CancellationToken cancellationToken = default);
    Task<Result<bool>> DeleteProjectAsync(Guid userId, Guid projectId, CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<CertificationDto>>> GetCertificationsAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<Result<CertificationDto>> AddCertificationAsync(Guid userId, UpsertCertificationDto dto, CancellationToken cancellationToken = default);
    Task<Result<CertificationDto>> UpdateCertificationAsync(Guid userId, Guid certificationId, UpsertCertificationDto dto, CancellationToken cancellationToken = default);
    Task<Result<bool>> DeleteCertificationAsync(Guid userId, Guid certificationId, CancellationToken cancellationToken = default);
}

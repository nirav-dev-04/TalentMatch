using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class CandidateProfileService : ICandidateProfileService
{
    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;

    public CandidateProfileService(
        AppDbContext dbContext,
        UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
    }

    public async Task<Result<CandidateProfileDto>> GetMyProfileAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var userResult = await GetCandidateUserAsync(userId, cancellationToken);
        if (!userResult.IsSuccess || userResult.Value is null)
        {
            return Result<CandidateProfileDto>.Failure(
                userResult.Error!.Type,
                userResult.Error.Title,
                userResult.Error.Detail);
        }

        var profile = await LoadOrInitializeFullProfileAsync(userId, cancellationToken);
        return Result<CandidateProfileDto>.Success(MapProfileDto(profile, userResult.Value));
    }

    public async Task<Result<CandidateProfileDto>> UpdateMyProfileAsync(
        Guid userId,
        UpdateCandidateProfileDto dto,
        CancellationToken cancellationToken = default)
    {
        var userResult = await GetCandidateUserAsync(userId, cancellationToken);
        if (!userResult.IsSuccess || userResult.Value is null)
        {
            return Result<CandidateProfileDto>.Failure(
                userResult.Error!.Type,
                userResult.Error.Title,
                userResult.Error.Detail);
        }

        var profile = await LoadOrInitializeFullProfileAsync(userId, cancellationToken);

        profile.PhoneNumber = NullIfWhiteSpace(dto.PhoneNumber);
        profile.ProfessionalHeadline = NullIfWhiteSpace(dto.ProfessionalHeadline);
        profile.ProfessionalSummary = NullIfWhiteSpace(dto.ProfessionalSummary);
        profile.Location = NullIfWhiteSpace(dto.Location);
        profile.LinkedInUrl = NullIfWhiteSpace(dto.LinkedInUrl);
        profile.GitHubUrl = NullIfWhiteSpace(dto.GitHubUrl);
        profile.PortfolioUrl = NullIfWhiteSpace(dto.PortfolioUrl);
        profile.PreferredJobType = dto.PreferredJobType;
        profile.PreferredWorkMode = dto.PreferredWorkMode;
        profile.PreferredLocation = NullIfWhiteSpace(dto.PreferredLocation);
        profile.ExperienceLevel = dto.ExperienceLevel;
        profile.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<CandidateProfileDto>.Success(MapProfileDto(profile, userResult.Value));
    }

    public async Task<Result<ProfileCompletionDto>> GetProfileCompletionAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var userResult = await GetCandidateUserAsync(userId, cancellationToken);
        if (!userResult.IsSuccess)
        {
            return Result<ProfileCompletionDto>.Failure(
                userResult.Error!.Type,
                userResult.Error.Title,
                userResult.Error.Detail);
        }

        var profile = await LoadOrInitializeFullProfileAsync(userId, cancellationToken);
        return Result<ProfileCompletionDto>.Success(CalculateCompletion(profile));
    }

    public async Task<Result<IReadOnlyList<EducationDto>>> GetEducationsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<EducationDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var items = await _dbContext.Educations
            .AsNoTracking()
            .Where(e => e.CandidateProfileId == profile.Id)
            .OrderByDescending(e => e.StartDate)
            .Select(e => new EducationDto(
                e.Id, e.Institution, e.Degree, e.FieldOfStudy,
                e.StartDate, e.EndDate, e.IsCurrentlyStudying, e.Grade, e.Description))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<EducationDto>>.Success(items);
    }

    public async Task<Result<EducationDto>> AddEducationAsync(
        Guid userId,
        UpsertEducationDto dto,
        CancellationToken cancellationToken = default)
    {
        var dateError = ValidateDateRange(dto.StartDate, dto.EndDate, dto.IsCurrentlyStudying, "studying");
        if (dateError is not null)
        {
            return Result<EducationDto>.Failure(ErrorType.Validation, "Invalid dates", dateError);
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<EducationDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = new Education
        {
            Id = Guid.NewGuid(),
            CandidateProfileId = profile.Id,
            Institution = dto.Institution.Trim(),
            Degree = dto.Degree.Trim(),
            FieldOfStudy = dto.FieldOfStudy.Trim(),
            StartDate = dto.StartDate,
            EndDate = dto.IsCurrentlyStudying ? null : dto.EndDate,
            IsCurrentlyStudying = dto.IsCurrentlyStudying,
            Grade = NullIfWhiteSpace(dto.Grade),
            Description = NullIfWhiteSpace(dto.Description),
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Educations.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<EducationDto>.Success(MapEducationDto(entity));
    }

    public async Task<Result<EducationDto>> UpdateEducationAsync(
        Guid userId,
        Guid educationId,
        UpsertEducationDto dto,
        CancellationToken cancellationToken = default)
    {
        var dateError = ValidateDateRange(dto.StartDate, dto.EndDate, dto.IsCurrentlyStudying, "studying");
        if (dateError is not null)
        {
            return Result<EducationDto>.Failure(ErrorType.Validation, "Invalid dates", dateError);
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<EducationDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Educations
            .FirstOrDefaultAsync(e => e.Id == educationId && e.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<EducationDto>.Failure(ErrorType.NotFound, "Education not found", "Education record not found.");
        }

        entity.Institution = dto.Institution.Trim();
        entity.Degree = dto.Degree.Trim();
        entity.FieldOfStudy = dto.FieldOfStudy.Trim();
        entity.StartDate = dto.StartDate;
        entity.EndDate = dto.IsCurrentlyStudying ? null : dto.EndDate;
        entity.IsCurrentlyStudying = dto.IsCurrentlyStudying;
        entity.Grade = NullIfWhiteSpace(dto.Grade);
        entity.Description = NullIfWhiteSpace(dto.Description);
        entity.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<EducationDto>.Success(MapEducationDto(entity));
    }

    public async Task<Result<bool>> DeleteEducationAsync(
        Guid userId,
        Guid educationId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Educations
            .FirstOrDefaultAsync(e => e.Id == educationId && e.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Education not found", "Education record not found.");
        }

        _dbContext.Educations.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public async Task<Result<IReadOnlyList<ExperienceDto>>> GetExperiencesAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<ExperienceDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var items = await _dbContext.Experiences
            .AsNoTracking()
            .Where(e => e.CandidateProfileId == profile.Id)
            .OrderByDescending(e => e.StartDate)
            .Select(e => new ExperienceDto(
                e.Id, e.CompanyName, e.JobTitle, e.EmploymentType,
                e.Location, e.StartDate, e.EndDate, e.IsCurrentlyWorking, e.Description))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<ExperienceDto>>.Success(items);
    }

    public async Task<Result<ExperienceDto>> AddExperienceAsync(
        Guid userId,
        UpsertExperienceDto dto,
        CancellationToken cancellationToken = default)
    {
        var dateError = ValidateDateRange(dto.StartDate, dto.EndDate, dto.IsCurrentlyWorking, "working");
        if (dateError is not null)
        {
            return Result<ExperienceDto>.Failure(ErrorType.Validation, "Invalid dates", dateError);
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ExperienceDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = new Experience
        {
            Id = Guid.NewGuid(),
            CandidateProfileId = profile.Id,
            CompanyName = dto.CompanyName.Trim(),
            JobTitle = dto.JobTitle.Trim(),
            EmploymentType = dto.EmploymentType,
            Location = NullIfWhiteSpace(dto.Location),
            StartDate = dto.StartDate,
            EndDate = dto.IsCurrentlyWorking ? null : dto.EndDate,
            IsCurrentlyWorking = dto.IsCurrentlyWorking,
            Description = NullIfWhiteSpace(dto.Description),
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Experiences.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<ExperienceDto>.Success(MapExperienceDto(entity));
    }

    public async Task<Result<ExperienceDto>> UpdateExperienceAsync(
        Guid userId,
        Guid experienceId,
        UpsertExperienceDto dto,
        CancellationToken cancellationToken = default)
    {
        var dateError = ValidateDateRange(dto.StartDate, dto.EndDate, dto.IsCurrentlyWorking, "working");
        if (dateError is not null)
        {
            return Result<ExperienceDto>.Failure(ErrorType.Validation, "Invalid dates", dateError);
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ExperienceDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Experiences
            .FirstOrDefaultAsync(e => e.Id == experienceId && e.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<ExperienceDto>.Failure(ErrorType.NotFound, "Experience not found", "Experience record not found.");
        }

        entity.CompanyName = dto.CompanyName.Trim();
        entity.JobTitle = dto.JobTitle.Trim();
        entity.EmploymentType = dto.EmploymentType;
        entity.Location = NullIfWhiteSpace(dto.Location);
        entity.StartDate = dto.StartDate;
        entity.EndDate = dto.IsCurrentlyWorking ? null : dto.EndDate;
        entity.IsCurrentlyWorking = dto.IsCurrentlyWorking;
        entity.Description = NullIfWhiteSpace(dto.Description);
        entity.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<ExperienceDto>.Success(MapExperienceDto(entity));
    }

    public async Task<Result<bool>> DeleteExperienceAsync(
        Guid userId,
        Guid experienceId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Experiences
            .FirstOrDefaultAsync(e => e.Id == experienceId && e.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Experience not found", "Experience record not found.");
        }

        _dbContext.Experiences.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public async Task<Result<IReadOnlyList<SkillDto>>> GetCandidateSkillsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<SkillDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var skills = await _dbContext.CandidateSkills
            .AsNoTracking()
            .Where(cs => cs.CandidateProfileId == profile.Id)
            .OrderBy(cs => cs.Skill.Name)
            .Select(cs => new SkillDto(cs.Skill.Id, cs.Skill.Name, cs.Skill.NormalizedName, cs.Skill.Category))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<SkillDto>>.Success(skills);
    }

    public async Task<Result<SkillDto>> AddCandidateSkillAsync(
        Guid userId,
        AddCandidateSkillDto dto,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<SkillDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        Skill? skill = null;

        if (dto.SkillId.HasValue)
        {
            skill = await _dbContext.Skills
                .FirstOrDefaultAsync(s => s.Id == dto.SkillId.Value, cancellationToken);

            if (skill is null)
            {
                return Result<SkillDto>.Failure(ErrorType.NotFound, "Skill not found", "The selected skill does not exist.");
            }
        }
        else if (!string.IsNullOrWhiteSpace(dto.SkillName))
        {
            var normalized = SkillNormalizer.Normalize(dto.SkillName);
            skill = await _dbContext.Skills
                .FirstOrDefaultAsync(s => s.NormalizedName == normalized, cancellationToken);

            if (skill is null)
            {
                skill = new Skill
                {
                    Id = Guid.NewGuid(),
                    Name = SkillNormalizer.DisplayName(dto.SkillName),
                    NormalizedName = normalized,
                    Category = NullIfWhiteSpace(dto.Category) ?? "General",
                    CreatedAt = DateTime.UtcNow
                };
                _dbContext.Skills.Add(skill);
            }
        }
        else
        {
            return Result<SkillDto>.Failure(
                ErrorType.Validation,
                "Invalid skill request",
                "Either SkillId or SkillName must be provided.");
        }

        var alreadyAssigned = await _dbContext.CandidateSkills
            .AnyAsync(cs => cs.CandidateProfileId == profile.Id && cs.SkillId == skill.Id, cancellationToken);

        if (alreadyAssigned)
        {
            return Result<SkillDto>.Failure(
                ErrorType.Conflict,
                "Duplicate skill",
                $"'{skill.Name}' is already added to your profile.");
        }

        _dbContext.CandidateSkills.Add(new CandidateSkill
        {
            CandidateProfileId = profile.Id,
            SkillId = skill.Id,
            CreatedAt = DateTime.UtcNow
        });

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<SkillDto>.Success(new SkillDto(skill.Id, skill.Name, skill.NormalizedName, skill.Category));
    }

    public async Task<Result<bool>> RemoveCandidateSkillAsync(
        Guid userId,
        Guid skillId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var link = await _dbContext.CandidateSkills
            .FirstOrDefaultAsync(cs => cs.CandidateProfileId == profile.Id && cs.SkillId == skillId, cancellationToken);

        if (link is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Skill not found", "Skill is not assigned to your profile.");
        }

        _dbContext.CandidateSkills.Remove(link);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public async Task<Result<IReadOnlyList<ProjectDto>>> GetProjectsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<ProjectDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var items = await _dbContext.Projects
            .AsNoTracking()
            .Where(p => p.CandidateProfileId == profile.Id)
            .OrderByDescending(p => p.StartDate ?? DateOnly.MinValue)
            .Select(p => new ProjectDto(
                p.Id, p.Title, p.Description, p.Technologies, p.GitHubUrl, p.LiveUrl, p.StartDate, p.EndDate))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<ProjectDto>>.Success(items);
    }

    public async Task<Result<ProjectDto>> AddProjectAsync(
        Guid userId,
        UpsertProjectDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto.StartDate.HasValue && dto.EndDate.HasValue && dto.EndDate < dto.StartDate)
        {
            return Result<ProjectDto>.Failure(ErrorType.Validation, "Invalid dates", "End date cannot be earlier than start date.");
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ProjectDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = new Project
        {
            Id = Guid.NewGuid(),
            CandidateProfileId = profile.Id,
            Title = dto.Title.Trim(),
            Description = dto.Description.Trim(),
            Technologies = NullIfWhiteSpace(dto.Technologies),
            GitHubUrl = NullIfWhiteSpace(dto.GitHubUrl),
            LiveUrl = NullIfWhiteSpace(dto.LiveUrl),
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Projects.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<ProjectDto>.Success(MapProjectDto(entity));
    }

    public async Task<Result<ProjectDto>> UpdateProjectAsync(
        Guid userId,
        Guid projectId,
        UpsertProjectDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto.StartDate.HasValue && dto.EndDate.HasValue && dto.EndDate < dto.StartDate)
        {
            return Result<ProjectDto>.Failure(ErrorType.Validation, "Invalid dates", "End date cannot be earlier than start date.");
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<ProjectDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Projects
            .FirstOrDefaultAsync(p => p.Id == projectId && p.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<ProjectDto>.Failure(ErrorType.NotFound, "Project not found", "Project record not found.");
        }

        entity.Title = dto.Title.Trim();
        entity.Description = dto.Description.Trim();
        entity.Technologies = NullIfWhiteSpace(dto.Technologies);
        entity.GitHubUrl = NullIfWhiteSpace(dto.GitHubUrl);
        entity.LiveUrl = NullIfWhiteSpace(dto.LiveUrl);
        entity.StartDate = dto.StartDate;
        entity.EndDate = dto.EndDate;
        entity.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<ProjectDto>.Success(MapProjectDto(entity));
    }

    public async Task<Result<bool>> DeleteProjectAsync(
        Guid userId,
        Guid projectId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Projects
            .FirstOrDefaultAsync(p => p.Id == projectId && p.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Project not found", "Project record not found.");
        }

        _dbContext.Projects.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public async Task<Result<IReadOnlyList<CertificationDto>>> GetCertificationsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<CertificationDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var items = await _dbContext.Certifications
            .AsNoTracking()
            .Where(c => c.CandidateProfileId == profile.Id)
            .OrderByDescending(c => c.IssueDate ?? DateOnly.MinValue)
            .Select(c => new CertificationDto(
                c.Id, c.Name, c.IssuingOrganization, c.IssueDate, c.ExpiryDate, c.CredentialId, c.CredentialUrl))
            .ToListAsync(cancellationToken);

        return Result<IReadOnlyList<CertificationDto>>.Success(items);
    }

    public async Task<Result<CertificationDto>> AddCertificationAsync(
        Guid userId,
        UpsertCertificationDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto.IssueDate.HasValue && dto.ExpiryDate.HasValue && dto.ExpiryDate < dto.IssueDate)
        {
            return Result<CertificationDto>.Failure(ErrorType.Validation, "Invalid dates", "Expiry date cannot be earlier than issue date.");
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<CertificationDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = new Certification
        {
            Id = Guid.NewGuid(),
            CandidateProfileId = profile.Id,
            Name = dto.Name.Trim(),
            IssuingOrganization = dto.IssuingOrganization.Trim(),
            IssueDate = dto.IssueDate,
            ExpiryDate = dto.ExpiryDate,
            CredentialId = NullIfWhiteSpace(dto.CredentialId),
            CredentialUrl = NullIfWhiteSpace(dto.CredentialUrl),
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Certifications.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<CertificationDto>.Success(MapCertificationDto(entity));
    }

    public async Task<Result<CertificationDto>> UpdateCertificationAsync(
        Guid userId,
        Guid certificationId,
        UpsertCertificationDto dto,
        CancellationToken cancellationToken = default)
    {
        if (dto.IssueDate.HasValue && dto.ExpiryDate.HasValue && dto.ExpiryDate < dto.IssueDate)
        {
            return Result<CertificationDto>.Failure(ErrorType.Validation, "Invalid dates", "Expiry date cannot be earlier than issue date.");
        }

        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<CertificationDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Certifications
            .FirstOrDefaultAsync(c => c.Id == certificationId && c.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<CertificationDto>.Failure(ErrorType.NotFound, "Certification not found", "Certification record not found.");
        }

        entity.Name = dto.Name.Trim();
        entity.IssuingOrganization = dto.IssuingOrganization.Trim();
        entity.IssueDate = dto.IssueDate;
        entity.ExpiryDate = dto.ExpiryDate;
        entity.CredentialId = NullIfWhiteSpace(dto.CredentialId);
        entity.CredentialUrl = NullIfWhiteSpace(dto.CredentialUrl);
        entity.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<CertificationDto>.Success(MapCertificationDto(entity));
    }

    public async Task<Result<bool>> DeleteCertificationAsync(
        Guid userId,
        Guid certificationId,
        CancellationToken cancellationToken = default)
    {
        var profile = await LoadOrInitializeProfileHeaderAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate profile unavailable.");
        }

        var entity = await _dbContext.Certifications
            .FirstOrDefaultAsync(c => c.Id == certificationId && c.CandidateProfileId == profile.Id, cancellationToken);

        if (entity is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Certification not found", "Certification record not found.");
        }

        _dbContext.Certifications.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    public static ProfileCompletionDto CalculateCompletion(CandidateProfile profile)
    {
        var percentage = 0;
        var completed = new List<string>();
        var missing = new List<string>();

        var hasBasicProfile =
            !string.IsNullOrWhiteSpace(profile.ProfessionalHeadline) &&
            !string.IsNullOrWhiteSpace(profile.Location) &&
            profile.ExperienceLevel.HasValue;

        if (hasBasicProfile)
        {
            percentage += 20;
            completed.Add("Basic Professional Profile");
        }
        else
        {
            missing.Add("Basic Professional Profile");
        }

        if (profile.CandidateSkills.Count > 0)
        {
            percentage += 20;
            completed.Add("Technical Skills");
        }
        else
        {
            missing.Add("Technical Skills");
        }

        if (profile.Educations.Count > 0)
        {
            percentage += 15;
            completed.Add("Education");
        }
        else
        {
            missing.Add("Education");
        }

        if (profile.Experiences.Count > 0 || profile.Projects.Count > 0)
        {
            percentage += 15;
            completed.Add("Experience or Projects");
        }
        else
        {
            missing.Add("Experience or Projects");
        }

        if (profile.Resumes.Any(r => r.IsActive))
        {
            percentage += 20;
            completed.Add("Active Resume");
        }
        else
        {
            missing.Add("Active Resume");
        }

        if (!string.IsNullOrWhiteSpace(profile.ProfessionalSummary))
        {
            percentage += 10;
            completed.Add("Professional Summary");
        }
        else
        {
            missing.Add("Professional Summary");
        }

        return new ProfileCompletionDto(percentage, completed, missing);
    }

    private async Task<Result<ApplicationUser>> GetCandidateUserAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null)
        {
            return Result<ApplicationUser>.Failure(ErrorType.NotFound, "User not found", "User account not found.");
        }

        if (!user.IsActive)
        {
            return Result<ApplicationUser>.Failure(ErrorType.Forbidden, "Account suspended", "Your account is suspended.");
        }

        if (!await _userManager.IsInRoleAsync(user, AppRoles.Candidate))
        {
            return Result<ApplicationUser>.Failure(ErrorType.Forbidden, "Forbidden", "Only candidates have a candidate profile.");
        }

        return Result<ApplicationUser>.Success(user);
    }

    private async Task<CandidateProfile?> LoadOrInitializeProfileHeaderAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var userResult = await GetCandidateUserAsync(userId, cancellationToken);
        if (!userResult.IsSuccess)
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

    private async Task<CandidateProfile> LoadOrInitializeFullProfileAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var profile = await _dbContext.CandidateProfiles
            .Include(c => c.Educations)
            .Include(c => c.Experiences)
            .Include(c => c.CandidateSkills).ThenInclude(cs => cs.Skill)
            .Include(c => c.Projects)
            .Include(c => c.Certifications)
            .Include(c => c.Resumes)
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

    private static string? ValidateDateRange(
        DateOnly startDate,
        DateOnly? endDate,
        bool isCurrent,
        string actionLabel)
    {
        if (startDate > DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1)))
        {
            return "Start date cannot be in the future.";
        }

        if (!isCurrent && endDate.HasValue && endDate.Value < startDate)
        {
            return "End date cannot be earlier than start date.";
        }

        if (!isCurrent && !endDate.HasValue)
        {
            return $"End date is required unless you are currently {actionLabel}.";
        }

        return null;
    }

    private static string? NullIfWhiteSpace(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static CandidateProfileDto MapProfileDto(CandidateProfile profile, ApplicationUser user)
    {
        var completion = CalculateCompletion(profile);

        return new CandidateProfileDto(
            profile.Id,
            profile.UserId,
            user.FullName,
            user.Email ?? string.Empty,
            profile.PhoneNumber,
            profile.ProfessionalHeadline,
            profile.ProfessionalSummary,
            profile.Location,
            profile.LinkedInUrl,
            profile.GitHubUrl,
            profile.PortfolioUrl,
            profile.PreferredJobType,
            profile.PreferredWorkMode,
            profile.PreferredLocation,
            profile.ExperienceLevel,
            profile.CreatedAt,
            profile.UpdatedAt,
            completion,
            profile.CandidateSkills.OrderBy(cs => cs.Skill.Name)
                .Select(cs => new SkillDto(cs.Skill.Id, cs.Skill.Name, cs.Skill.NormalizedName, cs.Skill.Category))
                .ToList(),
            profile.Educations.OrderByDescending(e => e.StartDate).Select(MapEducationDto).ToList(),
            profile.Experiences.OrderByDescending(e => e.StartDate).Select(MapExperienceDto).ToList(),
            profile.Projects.OrderByDescending(p => p.StartDate ?? DateOnly.MinValue).Select(MapProjectDto).ToList(),
            profile.Certifications.OrderByDescending(c => c.IssueDate ?? DateOnly.MinValue).Select(MapCertificationDto).ToList(),
            profile.Resumes.OrderByDescending(r => r.UploadedAt)
                .Select(r => new ResumeDto(r.Id, r.OriginalFileName, r.ContentType, r.FileSize, r.IsActive, r.ParsingStatus, r.UploadedAt))
                .ToList());
    }

    private static EducationDto MapEducationDto(Education e) =>
        new(e.Id, e.Institution, e.Degree, e.FieldOfStudy, e.StartDate, e.EndDate, e.IsCurrentlyStudying, e.Grade, e.Description);

    private static ExperienceDto MapExperienceDto(Experience e) =>
        new(e.Id, e.CompanyName, e.JobTitle, e.EmploymentType, e.Location, e.StartDate, e.EndDate, e.IsCurrentlyWorking, e.Description);

    private static ProjectDto MapProjectDto(Project p) =>
        new(p.Id, p.Title, p.Description, p.Technologies, p.GitHubUrl, p.LiveUrl, p.StartDate, p.EndDate);

    private static CertificationDto MapCertificationDto(Certification c) =>
        new(c.Id, c.Name, c.IssuingOrganization, c.IssueDate, c.ExpiryDate, c.CredentialId, c.CredentialUrl);
}

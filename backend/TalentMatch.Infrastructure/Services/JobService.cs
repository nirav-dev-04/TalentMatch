using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TalentMatch.Application.Common;
using TalentMatch.Application.DTOs.Jobs;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Identity;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public sealed class JobService : IJobService
{
    private readonly AppDbContext _dbContext;
    private readonly RecruiterService _recruiterService;

    public JobService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _recruiterService = new RecruiterService(dbContext, userManager);
    }

    public async Task<Result<RecruiterJobDto>> CreateDraftJobAsync(
        Guid userId,
        UpsertJobDto dto,
        CancellationToken cancellationToken = default)
    {
        var validationError = ValidateJobDto(dto);
        if (validationError is not null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.Validation, "Invalid job details", validationError);
        }

        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterJobDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;

        var job = new Job
        {
            Id = Guid.NewGuid(),
            CompanyId = recruiter.CompanyId!.Value,
            CreatedByRecruiterId = recruiter.Id,
            Title = dto.Title.Trim(),
            Department = NullIfEmpty(dto.Department),
            Description = dto.Description.Trim(),
            Responsibilities = NullIfEmpty(dto.Responsibilities),
            Qualifications = NullIfEmpty(dto.Qualifications),
            JobType = dto.JobType,
            WorkMode = dto.WorkMode,
            ExperienceLevel = dto.ExperienceLevel,
            MinimumExperienceYears = dto.MinimumExperienceYears,
            MaximumExperienceYears = dto.MaximumExperienceYears,
            Location = dto.Location.Trim(),
            MinimumSalary = dto.MinimumSalary,
            MaximumSalary = dto.MaximumSalary,
            SalaryCurrency = string.IsNullOrWhiteSpace(dto.SalaryCurrency) ? "INR" : dto.SalaryCurrency.Trim().ToUpperInvariant(),
            SalaryPeriod = dto.SalaryPeriod,
            NumberOfVacancies = dto.NumberOfVacancies,
            ApplicationDeadline = dto.ApplicationDeadline?.ToUniversalTime(),
            Status = JobStatus.Draft,
            CreatedAt = DateTime.UtcNow
        };

        await SyncJobSkillsAsync(job, dto.Skills, cancellationToken);

        _dbContext.Jobs.Add(job);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return await GetRecruiterJobByIdAsync(userId, job.Id, cancellationToken);
    }

    public async Task<Result<RecruiterJobDto>> UpdateJobAsync(
        Guid userId,
        Guid jobId,
        UpsertJobDto dto,
        CancellationToken cancellationToken = default)
    {
        var validationError = ValidateJobDto(dto);
        if (validationError is not null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.Validation, "Invalid job details", validationError);
        }

        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterJobDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var job = await _dbContext.Jobs
            .Include(j => j.JobSkills)
            .FirstOrDefaultAsync(j => j.Id == jobId && j.CompanyId == recruiter.CompanyId, cancellationToken);

        if (job is null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        if (job.Status == JobStatus.Archived)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.Validation, "Cannot edit archived job", "Archived jobs cannot be modified.");
        }

        job.Title = dto.Title.Trim();
        job.Department = NullIfEmpty(dto.Department);
        job.Description = dto.Description.Trim();
        job.Responsibilities = NullIfEmpty(dto.Responsibilities);
        job.Qualifications = NullIfEmpty(dto.Qualifications);
        job.JobType = dto.JobType;
        job.WorkMode = dto.WorkMode;
        job.ExperienceLevel = dto.ExperienceLevel;
        job.MinimumExperienceYears = dto.MinimumExperienceYears;
        job.MaximumExperienceYears = dto.MaximumExperienceYears;
        job.Location = dto.Location.Trim();
        job.MinimumSalary = dto.MinimumSalary;
        job.MaximumSalary = dto.MaximumSalary;
        job.SalaryCurrency = string.IsNullOrWhiteSpace(dto.SalaryCurrency) ? "INR" : dto.SalaryCurrency.Trim().ToUpperInvariant();
        job.SalaryPeriod = dto.SalaryPeriod;
        job.NumberOfVacancies = dto.NumberOfVacancies;
        job.ApplicationDeadline = dto.ApplicationDeadline?.ToUniversalTime();
        job.RequirementsVersion++;
        job.ConcurrencyStamp = Guid.NewGuid();
        job.UpdatedAt = DateTime.UtcNow;

        _dbContext.JobSkills.RemoveRange(job.JobSkills);
        job.JobSkills.Clear();
        await SyncJobSkillsAsync(job, dto.Skills, cancellationToken);

        await _dbContext.SaveChangesAsync(cancellationToken);
        return await GetRecruiterJobByIdAsync(userId, job.Id, cancellationToken);
    }

    public async Task<Result<RecruiterJobDto>> PublishJobAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterJobDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var recruiter = recruiterResult.Value;
        var company = recruiter.Company!;

        if (company.VerificationStatus != CompanyVerificationStatus.Verified)
        {
            return Result<RecruiterJobDto>.Failure(
                ErrorType.Forbidden,
                "Company not verified",
                $"Only verified companies can publish jobs. Current verification status: {company.VerificationStatus}.");
        }

        var job = await _dbContext.Jobs
            .FirstOrDefaultAsync(j => j.Id == jobId && j.CompanyId == recruiter.CompanyId, cancellationToken);

        if (job is null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        if (job.Status is not (JobStatus.Draft or JobStatus.Closed))
        {
            return Result<RecruiterJobDto>.Failure(
                ErrorType.Validation,
                "Invalid status transition",
                $"Cannot publish a job from {job.Status} status.");
        }

        if (string.IsNullOrWhiteSpace(job.Title) ||
            string.IsNullOrWhiteSpace(job.Description) ||
            string.IsNullOrWhiteSpace(job.Location) ||
            job.NumberOfVacancies < 1)
        {
            return Result<RecruiterJobDto>.Failure(
                ErrorType.Validation,
                "Incomplete job details",
                "Title, description, location, and positive vacancy count are required before publishing.");
        }

        if (job.ApplicationDeadline.HasValue && job.ApplicationDeadline.Value <= DateTime.UtcNow)
        {
            return Result<RecruiterJobDto>.Failure(
                ErrorType.Validation,
                "Invalid application deadline",
                "Application deadline must be in the future when publishing.");
        }

        job.Status = JobStatus.Published;
        job.PublishedAt ??= DateTime.UtcNow;
        job.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);
        return await GetRecruiterJobByIdAsync(userId, job.Id, cancellationToken);
    }

    public async Task<Result<RecruiterJobDto>> CloseJobAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterJobDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var job = await _dbContext.Jobs
            .FirstOrDefaultAsync(j => j.Id == jobId && j.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (job is null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        if (job.Status != JobStatus.Published)
        {
            return Result<RecruiterJobDto>.Failure(
                ErrorType.Validation,
                "Invalid status transition",
                "Only published jobs can be closed.");
        }

        job.Status = JobStatus.Closed;
        job.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);

        return await GetRecruiterJobByIdAsync(userId, job.Id, cancellationToken);
    }

    public async Task<Result<RecruiterJobDto>> ArchiveJobAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterJobDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var job = await _dbContext.Jobs
            .FirstOrDefaultAsync(j => j.Id == jobId && j.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (job is null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        if (job.Status is not (JobStatus.Draft or JobStatus.Closed))
        {
            return Result<RecruiterJobDto>.Failure(
                ErrorType.Validation,
                "Invalid status transition",
                "Only draft or closed jobs can be archived. Close a published job first.");
        }

        job.Status = JobStatus.Archived;
        job.UpdatedAt = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync(cancellationToken);

        return await GetRecruiterJobByIdAsync(userId, job.Id, cancellationToken);
    }

    public async Task<Result<PagedResult<RecruiterJobDto>>> GetRecruiterJobsAsync(
        Guid userId,
        string? search,
        JobStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<PagedResult<RecruiterJobDto>>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var safePage = Math.Max(1, page);
        var safeSize = Math.Clamp(pageSize, 1, 50);

        var query = _dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.CompanyId == recruiterResult.Value.CompanyId);

        if (status.HasValue)
        {
            query = query.Where(j => j.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(j =>
                j.Title.ToLower().Contains(term) ||
                j.Location.ToLower().Contains(term) ||
                (j.Department != null && j.Department.ToLower().Contains(term)));
        }

        var total = await query.CountAsync(cancellationToken);
        var jobs = await query
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .OrderByDescending(j => j.CreatedAt)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync(cancellationToken);

        var items = jobs.Select(MapRecruiterJobDto).ToList();
        return Result<PagedResult<RecruiterJobDto>>.Success(new PagedResult<RecruiterJobDto>(items, safePage, safeSize, total));
    }

    public async Task<Result<RecruiterJobDto>> GetRecruiterJobByIdAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var recruiterResult = await GetAuthorizedRecruiterWithCompanyAsync(userId, cancellationToken);
        if (!recruiterResult.IsSuccess || recruiterResult.Value is null)
        {
            return Result<RecruiterJobDto>.Failure(
                recruiterResult.Error!.Type, recruiterResult.Error.Title, recruiterResult.Error.Detail);
        }

        var job = await _dbContext.Jobs
            .AsNoTracking()
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .FirstOrDefaultAsync(j => j.Id == jobId && j.CompanyId == recruiterResult.Value.CompanyId, cancellationToken);

        if (job is null)
        {
            return Result<RecruiterJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job not found for your company.");
        }

        return Result<RecruiterJobDto>.Success(MapRecruiterJobDto(job));
    }

    public async Task<PagedResult<PublicJobDto>> SearchPublicJobsAsync(
        PublicJobSearchQuery query,
        Guid? candidateUserId = null,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var safePage = Math.Max(1, query.Page);
        var safeSize = Math.Clamp(query.PageSize, 1, 50);

        var dbQuery = _dbContext.Jobs
            .AsNoTracking()
            .Where(j =>
                j.Status == JobStatus.Published &&
                j.ModerationStatus == JobModerationStatus.Normal &&
                j.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now));

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var term = query.Q.Trim().ToLowerInvariant();
            dbQuery = dbQuery.Where(j =>
                j.Title.ToLower().Contains(term) ||
                j.Description.ToLower().Contains(term) ||
                j.Company.Name.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(query.Company))
        {
            var companyTerm = query.Company.Trim().ToLowerInvariant();
            dbQuery = dbQuery.Where(j => j.Company.Name.ToLower().Contains(companyTerm));
        }

        if (!string.IsNullOrWhiteSpace(query.Location))
        {
            var locTerm = query.Location.Trim().ToLowerInvariant();
            dbQuery = dbQuery.Where(j => j.Location.ToLower().Contains(locTerm));
        }

        if (query.JobType.HasValue)
        {
            dbQuery = dbQuery.Where(j => j.JobType == query.JobType.Value);
        }
        else if (!string.IsNullOrWhiteSpace(query.JobTypes))
        {
            var parsedTypes = query.JobTypes
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(v => Enum.TryParse<JobType>(v, true, out var parsed) ? parsed : (JobType?)null)
                .Where(v => v.HasValue)
                .Select(v => v!.Value)
                .Distinct()
                .ToList();
            if (parsedTypes.Count > 0)
            {
                dbQuery = dbQuery.Where(j => parsedTypes.Contains(j.JobType));
            }
        }

        if (query.WorkMode.HasValue)
        {
            dbQuery = dbQuery.Where(j => j.WorkMode == query.WorkMode.Value);
        }
        else if (!string.IsNullOrWhiteSpace(query.WorkModes))
        {
            var parsedModes = query.WorkModes
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(v => Enum.TryParse<WorkMode>(v, true, out var parsed) ? parsed : (WorkMode?)null)
                .Where(v => v.HasValue)
                .Select(v => v!.Value)
                .Distinct()
                .ToList();
            if (parsedModes.Count > 0)
            {
                dbQuery = dbQuery.Where(j => parsedModes.Contains(j.WorkMode));
            }
        }

        if (query.ExperienceLevel.HasValue)
        {
            dbQuery = dbQuery.Where(j => j.ExperienceLevel == query.ExperienceLevel.Value);
        }
        else if (!string.IsNullOrWhiteSpace(query.ExperienceLevels))
        {
            var parsedLevels = query.ExperienceLevels
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(v => Enum.TryParse<ExperienceLevel>(v, true, out var parsed) ? parsed : (ExperienceLevel?)null)
                .Where(v => v.HasValue)
                .Select(v => v!.Value)
                .Distinct()
                .ToList();
            if (parsedLevels.Count > 0)
            {
                dbQuery = dbQuery.Where(j => parsedLevels.Contains(j.ExperienceLevel));
            }
        }

        if (query.PostedWithinDays.HasValue && query.PostedWithinDays.Value > 0)
        {
            var cutoff = now.AddDays(-Math.Clamp(query.PostedWithinDays.Value, 1, 365));
            dbQuery = dbQuery.Where(j => (j.PublishedAt ?? j.CreatedAt) >= cutoff);
        }

        if (query.SalaryPeriod.HasValue)
        {
            dbQuery = dbQuery.Where(j => j.SalaryPeriod == query.SalaryPeriod.Value);
        }

        if (query.MinSalary.HasValue)
        {
            dbQuery = dbQuery.Where(j =>
                (j.MaximumSalary ?? j.MinimumSalary) >= query.MinSalary.Value);
        }

        if (query.MaxSalary.HasValue)
        {
            dbQuery = dbQuery.Where(j =>
                (j.MinimumSalary ?? j.MaximumSalary) <= query.MaxSalary.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.Skills))
        {
            var skillTerms = query.Skills
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(SkillNormalizer.Normalize)
                .Distinct()
                .ToList();

            if (skillTerms.Count > 0)
            {
                dbQuery = dbQuery.Where(j =>
                    j.JobSkills.Any(js => skillTerms.Contains(js.Skill.NormalizedName)));
            }
        }

        dbQuery = query.SortBy?.ToLowerInvariant() switch
        {
            "oldest" => dbQuery.OrderBy(j => j.PublishedAt),
            "salary_desc" => dbQuery.OrderByDescending(j => j.MaximumSalary ?? j.MinimumSalary ?? 0),
            "salary_asc" => dbQuery.OrderBy(j => j.MinimumSalary ?? j.MaximumSalary ?? decimal.MaxValue),
            _ => dbQuery.OrderByDescending(j => j.PublishedAt)
        };

        var total = await dbQuery.CountAsync(cancellationToken);

        var jobs = await dbQuery
            .AsSplitQuery()
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync(cancellationToken);

        var savedIds = await GetSavedJobIdsAsync(_dbContext, candidateUserId, jobs.Select(j => j.Id), cancellationToken);
        var items = jobs.Select(j => MapPublicJobDto(j, savedIds.Contains(j.Id))).ToList();

        return new PagedResult<PublicJobDto>(items, safePage, safeSize, total);
    }

    public async Task<PublicJobSuggestionsDto> GetPublicJobSuggestionsAsync(
        string? q,
        int limit = 8,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var safeLimit = Math.Clamp(limit, 1, 12);
        var term = q?.Trim().ToLowerInvariant() ?? string.Empty;

        var eligibleJobs = _dbContext.Jobs
            .AsNoTracking()
            .Where(j =>
                j.Status == JobStatus.Published &&
                j.ModerationStatus == JobModerationStatus.Normal &&
                j.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now));

        var titlesQuery = eligibleJobs.Select(j => j.Title);
        var companiesQuery = eligibleJobs.Select(j => j.Company.Name);
        var locationsQuery = eligibleJobs.Select(j => j.Location);
        var skillsQuery = _dbContext.Skills.AsNoTracking().Select(s => s.Name);

        if (!string.IsNullOrEmpty(term))
        {
            titlesQuery = titlesQuery.Where(t => t.ToLower().Contains(term));
            companiesQuery = companiesQuery.Where(c => c.ToLower().Contains(term));
            locationsQuery = locationsQuery.Where(l => l.ToLower().Contains(term));
            skillsQuery = skillsQuery.Where(s => s.ToLower().Contains(term));
        }

        var jobTitles = await titlesQuery.Distinct().Take(safeLimit).ToListAsync(cancellationToken);
        var companies = await companiesQuery.Distinct().Take(safeLimit).ToListAsync(cancellationToken);
        var locations = await locationsQuery.Distinct().Take(safeLimit).ToListAsync(cancellationToken);
        var skills = await skillsQuery.Distinct().Take(safeLimit).ToListAsync(cancellationToken);

        return new PublicJobSuggestionsDto(jobTitles, skills, companies, locations);
    }

    public async Task<Result<PublicJobDto>> GetPublicJobByIdAsync(
        Guid jobId,
        Guid? candidateUserId = null,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var job = await _dbContext.Jobs
            .AsNoTracking()
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .FirstOrDefaultAsync(j =>
                j.Id == jobId &&
                j.Status == JobStatus.Published &&
                j.ModerationStatus == JobModerationStatus.Normal &&
                j.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now),
                cancellationToken);

        if (job is null)
        {
            return Result<PublicJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job is unavailable or does not exist.");
        }

        var savedIds = await GetSavedJobIdsAsync(_dbContext, candidateUserId, [job.Id], cancellationToken);
        var existingApp = candidateUserId.HasValue
            ? await _dbContext.Applications
                .AsNoTracking()
                .Where(a => a.CandidateProfile.UserId == candidateUserId.Value && a.JobId == job.Id)
                .Select(a => new { a.Id, a.Status })
                .FirstOrDefaultAsync(cancellationToken)
            : null;

        return Result<PublicJobDto>.Success(MapPublicJobDto(
            job,
            savedIds.Contains(job.Id),
            existingApp?.Id,
            existingApp?.Status));
    }

    private async Task<Result<RecruiterProfile>> GetAuthorizedRecruiterWithCompanyAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var userResult = await _recruiterService.GetRecruiterUserAsync(userId);
        if (!userResult.IsSuccess)
        {
            return Result<RecruiterProfile>.Failure(
                userResult.Error!.Type, userResult.Error.Title, userResult.Error.Detail);
        }

        var recruiter = await _recruiterService.GetOrCreateRecruiterProfileAsync(userId, cancellationToken);
        if (recruiter.CompanyId is null || recruiter.Company is null)
        {
            return Result<RecruiterProfile>.Failure(
                ErrorType.Forbidden,
                "Company onboarding required",
                "Create your company profile before managing jobs.");
        }

        return Result<RecruiterProfile>.Success(recruiter);
    }

    private async Task SyncJobSkillsAsync(
        Job job,
        List<JobSkillInputDto> inputs,
        CancellationToken cancellationToken)
    {
        var requestedIds = inputs.Where(i => i.SkillId.HasValue).Select(i => i.SkillId!.Value).Distinct().ToList();
        var requestedNorms = inputs
            .Where(i => !i.SkillId.HasValue && !string.IsNullOrWhiteSpace(i.SkillName))
            .Select(i => SkillNormalizer.Normalize(i.SkillName!))
            .Distinct()
            .ToList();

        var byId = requestedIds.Count == 0
            ? new Dictionary<Guid, Skill>()
            : await _dbContext.Skills
                .Where(s => requestedIds.Contains(s.Id))
                .ToDictionaryAsync(s => s.Id, cancellationToken);

        var byNorm = requestedNorms.Count == 0
            ? new Dictionary<string, Skill>()
            : (await _dbContext.Skills
                .Where(s => requestedNorms.Contains(s.NormalizedName))
                .ToListAsync(cancellationToken))
                .ToDictionary(s => s.NormalizedName, StringComparer.OrdinalIgnoreCase);

        var addedSkillIds = new HashSet<Guid>();

        foreach (var input in inputs)
        {
            Skill? skill = null;

            if (input.SkillId.HasValue)
            {
                byId.TryGetValue(input.SkillId.Value, out skill);
            }
            else if (!string.IsNullOrWhiteSpace(input.SkillName))
            {
                var normalized = SkillNormalizer.Normalize(input.SkillName);
                if (!byNorm.TryGetValue(normalized, out skill))
                {
                    skill = new Skill
                    {
                        Id = Guid.NewGuid(),
                        Name = SkillNormalizer.DisplayName(input.SkillName),
                        NormalizedName = normalized,
                        Category = "General",
                        CreatedAt = DateTime.UtcNow
                    };
                    _dbContext.Skills.Add(skill);
                    byNorm[normalized] = skill;
                }
            }

            if (skill is not null && addedSkillIds.Add(skill.Id))
            {
                job.JobSkills.Add(new JobSkill
                {
                    JobId = job.Id,
                    SkillId = skill.Id,
                    IsRequired = input.IsRequired,
                    Skill = skill
                });
            }
        }
    }

    private static string? ValidateJobDto(UpsertJobDto dto)
    {
        if (dto.MinimumExperienceYears.HasValue && dto.MaximumExperienceYears.HasValue &&
            dto.MaximumExperienceYears.Value < dto.MinimumExperienceYears.Value)
        {
            return "Maximum experience years cannot be less than minimum experience years.";
        }

        if (dto.MinimumSalary.HasValue && dto.MaximumSalary.HasValue &&
            dto.MaximumSalary.Value < dto.MinimumSalary.Value)
        {
            return "Maximum salary cannot be less than minimum salary.";
        }

        if ((dto.MinimumSalary.HasValue || dto.MaximumSalary.HasValue) && !dto.SalaryPeriod.HasValue)
        {
            return "Salary period (Monthly or Annual) must be specified when salary is provided.";
        }

        if (dto.NumberOfVacancies < 1)
        {
            return "Number of vacancies must be at least 1.";
        }

        return null;
    }

    internal static async Task<HashSet<Guid>> GetSavedJobIdsAsync(
        AppDbContext dbContext,
        Guid? candidateUserId,
        IEnumerable<Guid> jobIds,
        CancellationToken cancellationToken)
    {
        if (!candidateUserId.HasValue)
        {
            return [];
        }

        var idList = jobIds.ToList();
        if (idList.Count == 0)
        {
            return [];
        }

        return await dbContext.SavedJobs
            .AsNoTracking()
            .Where(sj => sj.CandidateProfile.UserId == candidateUserId.Value && idList.Contains(sj.JobId))
            .Select(sj => sj.JobId)
            .ToHashSetAsync(cancellationToken);
    }

    private static RecruiterJobDto MapRecruiterJobDto(Job j) =>
        new(
            j.Id, j.CompanyId, j.Company.Name, j.Title, j.Department, j.Description,
            j.Responsibilities, j.Qualifications, j.JobType, j.WorkMode, j.ExperienceLevel,
            j.MinimumExperienceYears, j.MaximumExperienceYears, j.Location,
            j.MinimumSalary, j.MaximumSalary, j.SalaryCurrency, j.SalaryPeriod,
            j.NumberOfVacancies, j.ApplicationDeadline, j.Status, j.PublishedAt,
            j.CreatedAt, j.UpdatedAt,
            j.JobSkills.OrderByDescending(js => js.IsRequired).ThenBy(js => js.Skill.Name)
                .Select(js => new JobSkillDto(js.SkillId, js.Skill.Name, js.Skill.NormalizedName, js.Skill.Category, js.IsRequired))
                .ToList());

    internal static PublicJobDto MapPublicJobDto(
        Job j,
        bool isSaved,
        Guid? existingApplicationId = null,
        ApplicationStatus? existingApplicationStatus = null) =>
        new(
            j.Id, j.CompanyId, j.Company.Name, j.Company.Industry, j.Company.Location, j.Company.Website,
            j.Title, j.Department, j.Description, j.Responsibilities, j.Qualifications,
            j.JobType, j.WorkMode, j.ExperienceLevel,
            j.MinimumExperienceYears, j.MaximumExperienceYears, j.Location,
            j.MinimumSalary, j.MaximumSalary, j.SalaryCurrency, j.SalaryPeriod,
            j.NumberOfVacancies, j.ApplicationDeadline, j.PublishedAt,
            j.JobSkills.OrderByDescending(js => js.IsRequired).ThenBy(js => js.Skill.Name)
                .Select(js => new JobSkillDto(js.SkillId, js.Skill.Name, js.Skill.NormalizedName, js.Skill.Category, js.IsRequired))
                .ToList(),
            isSaved,
            existingApplicationId.HasValue && existingApplicationStatus != ApplicationStatus.Withdrawn,
            existingApplicationId,
            existingApplicationStatus);

    private static string? NullIfEmpty(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

public sealed class SavedJobService : ISavedJobService
{
    private readonly AppDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;

    public SavedJobService(AppDbContext dbContext, UserManager<ApplicationUser> userManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
    }

    public async Task<Result<IReadOnlyList<SavedJobDto>>> GetSavedJobsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<IReadOnlyList<SavedJobDto>>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var now = DateTime.UtcNow;
        var saved = await _dbContext.SavedJobs
            .AsNoTracking()
            .Where(sj => sj.CandidateProfileId == profile.Id)
            .Include(sj => sj.Job).ThenInclude(j => j.Company)
            .Include(sj => sj.Job).ThenInclude(j => j.JobSkills).ThenInclude(js => js.Skill)
            .OrderByDescending(sj => sj.SavedAt)
            .ToListAsync(cancellationToken);

        var items = saved.Select(sj =>
        {
            var isAvailable =
                sj.Job.Status == JobStatus.Published &&
                sj.Job.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (sj.Job.ApplicationDeadline == null || sj.Job.ApplicationDeadline > now);

            return new SavedJobDto(
                sj.JobId,
                sj.SavedAt,
                isAvailable,
                sj.Job.Status,
                JobService.MapPublicJobDto(sj.Job, true));
        }).ToList();

        return Result<IReadOnlyList<SavedJobDto>>.Success(items);
    }

    public async Task<Result<SavedJobDto>> SaveJobAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<SavedJobDto>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var now = DateTime.UtcNow;
        var job = await _dbContext.Jobs
            .Include(j => j.Company)
            .Include(j => j.JobSkills).ThenInclude(js => js.Skill)
            .FirstOrDefaultAsync(j =>
                j.Id == jobId &&
                j.Status == JobStatus.Published &&
                j.ModerationStatus == JobModerationStatus.Normal &&
                j.Company.VerificationStatus == CompanyVerificationStatus.Verified &&
                (j.ApplicationDeadline == null || j.ApplicationDeadline > now),
                cancellationToken);

        if (job is null)
        {
            return Result<SavedJobDto>.Failure(ErrorType.NotFound, "Job not found", "Job is unavailable or does not exist.");
        }

        var exists = await _dbContext.SavedJobs
            .AnyAsync(sj => sj.CandidateProfileId == profile.Id && sj.JobId == jobId, cancellationToken);

        if (exists)
        {
            return Result<SavedJobDto>.Failure(ErrorType.Conflict, "Already saved", "This job is already in your saved jobs.");
        }

        var savedJob = new SavedJob
        {
            CandidateProfileId = profile.Id,
            JobId = jobId,
            SavedAt = now
        };

        _dbContext.SavedJobs.Add(savedJob);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return Result<SavedJobDto>.Success(
            new SavedJobDto(jobId, savedJob.SavedAt, true, job.Status, JobService.MapPublicJobDto(job, true)));
    }

    public async Task<Result<bool>> RemoveSavedJobAsync(
        Guid userId,
        Guid jobId,
        CancellationToken cancellationToken = default)
    {
        var profile = await GetCandidateProfileAsync(userId, cancellationToken);
        if (profile is null)
        {
            return Result<bool>.Failure(ErrorType.Forbidden, "Forbidden", "Candidate role is required.");
        }

        var savedJob = await _dbContext.SavedJobs
            .FirstOrDefaultAsync(sj => sj.CandidateProfileId == profile.Id && sj.JobId == jobId, cancellationToken);

        if (savedJob is null)
        {
            return Result<bool>.Failure(ErrorType.NotFound, "Saved job not found", "This job is not in your saved jobs.");
        }

        _dbContext.SavedJobs.Remove(savedJob);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }

    private async Task<CandidateProfile?> GetCandidateProfileAsync(Guid userId, CancellationToken cancellationToken)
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
}

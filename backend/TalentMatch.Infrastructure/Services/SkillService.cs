using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using TalentMatch.Application.DTOs.Candidate;
using TalentMatch.Application.Interfaces;
using TalentMatch.Domain.Entities;
using TalentMatch.Infrastructure.Persistence;

namespace TalentMatch.Infrastructure.Services;

public static class SkillNormalizer
{
    private static readonly Dictionary<string, string> Aliases = new(StringComparer.OrdinalIgnoreCase)
    {
        ["csharp"] = "c#",
        ["c sharp"] = "c#",
        ["asp.net"] = "asp.net core",
        ["aspnet core"] = "asp.net core",
        ["asp net core"] = "asp.net core",
        ["postgres"] = "postgresql",
        ["ef core"] = "entity framework core",
        ["efcore"] = "entity framework core",
        ["js"] = "javascript",
        ["ts"] = "typescript",
        ["reactjs"] = "react",
        ["react.js"] = "react",
        ["rest apis"] = "rest api",
        ["restful api"] = "rest api",
        ["amazon web services"] = "aws"
    };

    public static string Normalize(string rawName)
    {
        var cleaned = string.Join(' ', rawName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries));
        if (Aliases.TryGetValue(cleaned, out var canonical))
        {
            return canonical;
        }

        return cleaned.ToLowerInvariant();
    }

    public static string DisplayName(string rawName)
    {
        var normalized = Normalize(rawName);
        return normalized switch
        {
            "c#" => "C#",
            "asp.net core" => "ASP.NET Core",
            "postgresql" => "PostgreSQL",
            "entity framework core" => "Entity Framework Core",
            "javascript" => "JavaScript",
            "typescript" => "TypeScript",
            "react" => "React",
            "rest api" => "REST API",
            "aws" => "AWS",
            "sql" => "SQL",
            "mysql" => "MySQL",
            "mongodb" => "MongoDB",
            _ => string.Join(' ', rawName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries))
        };
    }
}

public sealed class SkillService : ISkillService
{
    private readonly AppDbContext _dbContext;

    public SkillService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<SkillDto>> SearchSkillsAsync(
        string? query,
        CancellationToken cancellationToken = default)
    {
        var skillsQuery = _dbContext.Skills.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim().ToLowerInvariant();
            var normalizedTerm = SkillNormalizer.Normalize(query);
            skillsQuery = skillsQuery.Where(s =>
                s.NormalizedName.Contains(term) ||
                s.NormalizedName.Contains(normalizedTerm) ||
                s.Name.ToLower().Contains(term));
        }

        return await skillsQuery
            .OrderBy(s => s.Name)
            .Take(50)
            .Select(s => new SkillDto(s.Id, s.Name, s.NormalizedName, s.Category))
            .ToListAsync(cancellationToken);
    }
}

public static class SkillSeeder
{
    private static readonly (string Name, string Category)[] InitialSkills =
    [
        ("C#", "Backend"),
        ("ASP.NET Core", "Backend"),
        ("Java", "Backend"),
        ("Spring Boot", "Backend"),
        ("Python", "Backend"),
        ("JavaScript", "Frontend"),
        ("TypeScript", "Frontend"),
        ("React", "Frontend"),
        ("SQL", "Database"),
        ("PostgreSQL", "Database"),
        ("MySQL", "Database"),
        ("MongoDB", "Database"),
        ("Entity Framework Core", "Backend"),
        ("REST API", "Backend"),
        ("Git", "Tools"),
        ("Docker", "DevOps"),
        ("Redis", "Database"),
        ("AWS", "Cloud")
    ];

    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("SkillSeeder");

        var existingNormalized = await dbContext.Skills
            .Select(s => s.NormalizedName)
            .ToHashSetAsync();

        var toAdd = new List<Skill>();
        foreach (var (name, category) in InitialSkills)
        {
            var normalized = SkillNormalizer.Normalize(name);
            if (!existingNormalized.Contains(normalized))
            {
                toAdd.Add(new Skill
                {
                    Id = Guid.NewGuid(),
                    Name = name,
                    NormalizedName = normalized,
                    Category = category,
                    CreatedAt = DateTime.UtcNow
                });
            }
        }

        if (toAdd.Count > 0)
        {
            dbContext.Skills.AddRange(toAdd);
            await dbContext.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} initial skills into catalog.", toAdd.Count);
        }
    }
}

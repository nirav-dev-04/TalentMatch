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
        ["c-sharp"] = "c#",
        ["asp .net core"] = "asp.net core",
        ["aspnet core"] = "asp.net core",
        ["asp net core"] = "asp.net core",
        ["postgres"] = "postgresql",
        ["postgres sql"] = "postgresql",
        ["ef core"] = "entity framework core",
        ["ef-core"] = "entity framework core",
        ["efcore"] = "entity framework core",
        ["js"] = "javascript",
        ["ts"] = "typescript",
        ["reactjs"] = "react",
        ["react.js"] = "react",
        ["react js"] = "react",
        ["nodejs"] = "node.js",
        ["node js"] = "node.js",
        ["nextjs"] = "next.js",
        ["next js"] = "next.js",
        ["tailwindcss"] = "tailwind css",
        ["rest apis"] = "rest api",
        ["restful api"] = "rest api",
        ["restful apis"] = "rest api",
        ["amazon web services"] = "aws"
    };

    public static string Normalize(string rawName)
    {
        if (string.IsNullOrWhiteSpace(rawName))
        {
            return string.Empty;
        }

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
            "node.js" => "Node.js",
            "next.js" => "Next.js",
            "tailwind css" => "Tailwind CSS",
            "rest api" => "REST API",
            "aws" => "AWS",
            "sql" => "SQL",
            "mysql" => "MySQL",
            "mongodb" => "MongoDB",
            _ => string.Join(' ', (rawName ?? string.Empty).Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries))
        };
    }

    /// <summary>
    /// Returns all known canonical/alias forms for a normalized skill so boundary-aware
    /// keyword matching in project/work text recognizes equivalent terms without false positives.
    /// </summary>
    public static IReadOnlyList<string> GetEquivalentTerms(string normalizedSkill)
    {
        var terms = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { normalizedSkill };
        foreach (var kvp in Aliases)
        {
            if (string.Equals(kvp.Value, normalizedSkill, StringComparison.OrdinalIgnoreCase))
            {
                terms.Add(kvp.Key);
            }
        }
        return terms.ToList();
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

using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.AI;
using TalentMatch.Infrastructure.Services;
using Xunit;

namespace TalentMatch.Tests;

public class MatchingAndNormalizationTests
{
    [Theory]
    [InlineData("C#", "c#")]
    [InlineData("C Sharp", "c#")]
    [InlineData("c-sharp", "c#")]
    [InlineData("ASP.NET Core", "asp.net core")]
    [InlineData("ASP .NET Core", "asp.net core")]
    [InlineData("aspnet core", "asp.net core")]
    [InlineData("PostgreSQL", "postgresql")]
    [InlineData("Postgres", "postgresql")]
    [InlineData("Entity Framework Core", "entity framework core")]
    [InlineData("EF Core", "entity framework core")]
    [InlineData("JavaScript", "javascript")]
    [InlineData("JS", "javascript")]
    [InlineData("TypeScript", "typescript")]
    [InlineData("TS", "typescript")]
    [InlineData("React.js", "react")]
    [InlineData("ReactJS", "react")]
    [InlineData("  React   ", "react")]
    [InlineData("", "")]
    public void SkillNormalizer_NormalizesControlledAliases(string input, string expected)
    {
        Assert.Equal(expected, SkillNormalizer.Normalize(input));
    }

    [Theory]
    [InlineData("Java", "JavaScript")]
    [InlineData("SQL", "PostgreSQL")]
    [InlineData("ASP.NET", "ASP.NET Core")]
    [InlineData("Entity Framework", "Entity Framework Core")]
    [InlineData("React", "Angular")]
    public void SkillNormalizer_DoesNotEquateDistinctTechnologies(string first, string second)
    {
        Assert.NotEqual(SkillNormalizer.Normalize(first), SkillNormalizer.Normalize(second));
    }

    [Fact]
    public void DeterministicMatching_PreventsSubstringFalsePositivesAndRecognizesAliasesInProjects()
    {
        var job = new Job
        {
            Id = Guid.NewGuid(),
            Title = "Backend Engineer",
            ExperienceLevel = ExperienceLevel.Fresher,
            JobSkills =
            [
                new JobSkill
                {
                    IsRequired = true,
                    Skill = new Skill { Id = Guid.NewGuid(), Name = "PostgreSQL", NormalizedName = "postgresql" }
                },
                new JobSkill
                {
                    IsRequired = true,
                    Skill = new Skill { Id = Guid.NewGuid(), Name = "JavaScript", NormalizedName = "javascript" }
                }
            ]
        };

        var candidate = new CandidateEvidenceSnapshot(
            Skills: ["Postgres", "Java"],
            ExperienceLevel: ExperienceLevel.Fresher,
            ExperienceCount: 0,
            ProjectCount: 1,
            TotalExperienceMonths: 0,
            ProjectAndWorkKeywords: ["Built a Java REST service backed by Postgres"]);

        var eval = DeterministicMatchingEngine.Evaluate(job, candidate);

        Assert.Contains("PostgreSQL", eval.MatchedRequiredSkills);
        Assert.DoesNotContain("JavaScript", eval.MatchedRequiredSkills);
        Assert.Contains("JavaScript", eval.UnconfirmedRequiredSkills);

        var projectComponent = eval.ComponentScores.Single(c => c.Criterion == "Project & Work Evidence");
        // Only 1 of 2 job skills (PostgreSQL via Postgres alias) should be evidenced; Java must NOT match JavaScript.
        Assert.Equal(50m, projectComponent.ScorePercent);
    }

    [Fact]
    public void DeterministicMatching_ReturnsNullScoreWhenAllEvidenceMissing()
    {
        var job = new Job
        {
            Id = Guid.NewGuid(),
            Title = "Software Engineer",
            ExperienceLevel = ExperienceLevel.Junior,
            JobSkills =
            [
                new JobSkill
                {
                    IsRequired = true,
                    Skill = new Skill { Id = Guid.NewGuid(), Name = "C#", NormalizedName = "c#" }
                }
            ]
        };

        var candidate = new CandidateEvidenceSnapshot([], null, 0, 0, 0, []);
        var eval = DeterministicMatchingEngine.Evaluate(job, candidate);

        Assert.Null(eval.Score);
        Assert.Equal(EvidenceCompleteness.Insufficient, eval.EvidenceCompleteness);
        Assert.All(eval.ComponentScores, c => Assert.Null(c.ScorePercent));
    }

    [Fact]
    public void DeterministicMatching_HandlesNullOrEmptyOptionalFieldsWithoutThrowing()
    {
        var job = new Job
        {
            Id = Guid.NewGuid(),
            Title = "Full Stack Developer",
            ExperienceLevel = ExperienceLevel.MidLevel,
            MinimumExperienceYears = null,
            JobSkills = []
        };

        var candidate = new CandidateEvidenceSnapshot(
            Skills: ["C#", "React"],
            ExperienceLevel: null,
            ExperienceCount: 0,
            ProjectCount: 0,
            TotalExperienceMonths: 0,
            ProjectAndWorkKeywords: []);

        var eval = DeterministicMatchingEngine.Evaluate(job, candidate);
        Assert.NotNull(eval);
    }
}

using System.Text.RegularExpressions;
using TalentMatch.Application.DTOs.AI;
using TalentMatch.Domain.Entities;
using TalentMatch.Domain.Enums;
using TalentMatch.Infrastructure.Services;

namespace TalentMatch.Infrastructure.AI;

public sealed record CandidateEvidenceSnapshot(
    IReadOnlyList<string> Skills,
    ExperienceLevel? ExperienceLevel,
    int ExperienceCount,
    int ProjectCount,
    int TotalExperienceMonths,
    IReadOnlyList<string> ProjectAndWorkKeywords);

public sealed record DeterministicMatchEvaluation(
    decimal? Score,
    EvidenceCompleteness EvidenceCompleteness,
    IReadOnlyList<ComponentScoreDto> ComponentScores,
    IReadOnlyList<string> MatchedRequiredSkills,
    IReadOnlyList<string> UnconfirmedRequiredSkills,
    IReadOnlyList<string> MatchedPreferredSkills,
    IReadOnlyList<string> EvidenceItems,
    string Explanation);

public static class DeterministicMatchingEngine
{
    public const string CurrentAlgorithmVersion = "1.0.0";

    public static DeterministicMatchEvaluation Evaluate(Job job, CandidateEvidenceSnapshot candidate)
    {
        var requiredSkills = job.JobSkills.Where(js => js.IsRequired).Select(js => js.Skill).ToList();
        var preferredSkills = job.JobSkills.Where(js => !js.IsRequired).Select(js => js.Skill).ToList();

        var candidateNormalizedSkills = candidate.Skills
            .Select(SkillNormalizer.Normalize)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var matchedRequired = requiredSkills
            .Where(s => candidateNormalizedSkills.Contains(s.NormalizedName))
            .Select(s => s.Name)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var unconfirmedRequired = requiredSkills
            .Where(s => !candidateNormalizedSkills.Contains(s.NormalizedName))
            .Select(s => s.Name)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var matchedPreferred = preferredSkills
            .Where(s => candidateNormalizedSkills.Contains(s.NormalizedName))
            .Select(s => s.Name)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var hasAnyCandidateEvidence =
            candidate.Skills.Count > 0 ||
            candidate.ExperienceCount > 0 ||
            candidate.ProjectCount > 0 ||
            candidate.ExperienceLevel.HasValue;

        var components = new List<(string Name, decimal BaseWeight, decimal? RawScore, string Status, string Detail)>();

        // 1. Required Skills (60%)
        if (requiredSkills.Count > 0)
        {
            if (candidate.Skills.Count == 0)
            {
                components.Add(("Required Skills", 60m, null, "Unknown", "No candidate skills recorded yet."));
            }
            else
            {
                var pct = Math.Round((decimal)matchedRequired.Count / requiredSkills.Count * 100m, 2);
                components.Add((
                    "Required Skills",
                    60m,
                    pct,
                    matchedRequired.Count == requiredSkills.Count ? "Met" : "Partial",
                    $"Matched {matchedRequired.Count} of {requiredSkills.Count} required skills."));
            }
        }

        // 2. Relevant Experience (15%)
        var hasExpRequirement = job.MinimumExperienceYears.HasValue || job.ExperienceLevel != ExperienceLevel.Fresher;
        if (hasExpRequirement)
        {
            if (!candidate.ExperienceLevel.HasValue && candidate.ExperienceCount == 0)
            {
                components.Add(("Relevant Experience", 15m, null, "Unknown", "No experience level or employment history provided."));
            }
            else
            {
                var minYears = job.MinimumExperienceYears ?? ExperienceLevelToMinYears(job.ExperienceLevel);
                var candidateYears = Math.Max(
                    candidate.TotalExperienceMonths / 12m,
                    candidate.ExperienceLevel.HasValue ? ExperienceLevelToMinYears(candidate.ExperienceLevel.Value) : 0m);

                var expScore = minYears <= 0
                    ? 100m
                    : Math.Min(100m, Math.Round(candidateYears / minYears * 100m, 2));

                components.Add((
                    "Relevant Experience",
                    15m,
                    expScore,
                    expScore >= 100m ? "Met" : "Partial",
                    $"Estimated {candidateYears:0.#} yr(s) vs {minYears} yr(s) requirement."));
            }
        }

        // 3. Project and Work Evidence (15%)
        if (requiredSkills.Count > 0 || preferredSkills.Count > 0)
        {
            if (candidate.ProjectCount == 0 && candidate.ExperienceCount == 0)
            {
                components.Add(("Project & Work Evidence", 15m, null, "Unknown", "No projects or work experience descriptions provided."));
            }
            else
            {
                var targetSkillNames = requiredSkills.Concat(preferredSkills)
                    .Select(s => s.NormalizedName)
                    .Distinct()
                    .ToList();

                var keywordBlob = string.Join(" ", candidate.ProjectAndWorkKeywords).ToLowerInvariant();
                var evidencedCount = targetSkillNames.Count(sk => ContainsSkillTerm(keywordBlob, sk));
                var evidenceScore = targetSkillNames.Count == 0
                    ? 100m
                    : Math.Min(100m, Math.Round((decimal)evidencedCount / targetSkillNames.Count * 100m, 2));

                components.Add((
                    "Project & Work Evidence",
                    15m,
                    evidenceScore,
                    evidencedCount > 0 ? "Evidenced" : "Partial",
                    $"Found supporting project/work evidence for {evidencedCount} of {targetSkillNames.Count} job skills."));
            }
        }

        // 4. Preferred Skills (10%)
        if (preferredSkills.Count > 0)
        {
            if (candidate.Skills.Count == 0)
            {
                components.Add(("Preferred Skills", 10m, null, "Unknown", "No candidate skills recorded yet."));
            }
            else
            {
                var pct = Math.Round((decimal)matchedPreferred.Count / preferredSkills.Count * 100m, 2);
                components.Add((
                    "Preferred Skills",
                    10m,
                    pct,
                    matchedPreferred.Count > 0 ? "Met" : "Unconfirmed",
                    $"Matched {matchedPreferred.Count} of {preferredSkills.Count} preferred skills."));
            }
        }

        if (!hasAnyCandidateEvidence || components.Count == 0)
        {
            return new DeterministicMatchEvaluation(
                null,
                EvidenceCompleteness.Insufficient,
                components.Select(c => new ComponentScoreDto(c.Name, c.BaseWeight, c.RawScore, c.Status, c.Detail)).ToList(),
                matchedRequired,
                unconfirmedRequired,
                matchedPreferred,
                [],
                "Insufficient job criteria or candidate profile evidence to compute a reliable relevance score.");
        }

        var applicableWeightSum = components.Sum(c => c.BaseWeight);
        var scoredComponents = components.Where(c => c.RawScore.HasValue).ToList();

        if (scoredComponents.Count == 0)
        {
            return new DeterministicMatchEvaluation(
                null,
                EvidenceCompleteness.Insufficient,
                components.Select(c => new ComponentScoreDto(c.Name, c.BaseWeight, c.RawScore, c.Status, c.Detail)).ToList(),
                matchedRequired,
                unconfirmedRequired,
                matchedPreferred,
                [],
                "Candidate evidence is missing for all applicable job criteria.");
        }

        var unknownCount = components.Count(c => !c.RawScore.HasValue);
        var completeness = unknownCount == 0
            ? EvidenceCompleteness.Sufficient
            : EvidenceCompleteness.Partial;

        decimal weightedTotal = 0m;
        var normalizedDtos = new List<ComponentScoreDto>();
        var scoredWeightSum = scoredComponents.Sum(c => c.BaseWeight);

        foreach (var c in components)
        {
            var normalizedWeight = Math.Round(c.BaseWeight / applicableWeightSum * 100m, 2);
            normalizedDtos.Add(new ComponentScoreDto(c.Name, normalizedWeight, c.RawScore, c.Status, c.Detail));

            if (c.RawScore.HasValue)
            {
                weightedTotal += c.RawScore.Value * (c.BaseWeight / scoredWeightSum);
            }
        }

        var finalScore = Math.Round(weightedTotal, 2);
        var evidenceItems = new List<string>();
        if (matchedRequired.Count > 0)
            evidenceItems.Add($"Confirmed required skills: {string.Join(", ", matchedRequired)}.");
        if (matchedPreferred.Count > 0)
            evidenceItems.Add($"Confirmed preferred skills: {string.Join(", ", matchedPreferred)}.");
        if (candidate.ProjectCount > 0)
            evidenceItems.Add($"Submitted {candidate.ProjectCount} project(s) for practical evaluation.");
        if (candidate.ExperienceCount > 0)
            evidenceItems.Add($"Submitted {candidate.ExperienceCount} work experience entry/entries.");

        var explanation = unconfirmedRequired.Count == 0
            ? "The submitted profile and resume evidence align with all listed job requirements."
            : $"Matched {matchedRequired.Count} of {requiredSkills.Count} required skills; {unconfirmedRequired.Count} required skill(s) remain unconfirmed in the submitted evidence.";

        return new DeterministicMatchEvaluation(
            finalScore,
            completeness,
            normalizedDtos,
            matchedRequired,
            unconfirmedRequired,
            matchedPreferred,
            evidenceItems,
            explanation);
    }

    private static bool ContainsSkillTerm(string keywordBlob, string normalizedSkill)
    {
        if (string.IsNullOrWhiteSpace(keywordBlob) || string.IsNullOrWhiteSpace(normalizedSkill))
        {
            return false;
        }

        foreach (var term in SkillNormalizer.GetEquivalentTerms(normalizedSkill))
        {
            var pattern = $@"(?<![a-z0-9]){Regex.Escape(term)}(?![a-z0-9])";
            if (Regex.IsMatch(keywordBlob, pattern, RegexOptions.IgnoreCase))
            {
                return true;
            }
        }

        return false;
    }

    private static int ExperienceLevelToMinYears(ExperienceLevel level) => level switch
    {
        ExperienceLevel.Fresher => 0,
        ExperienceLevel.Junior => 1,
        ExperienceLevel.MidLevel => 3,
        ExperienceLevel.Senior => 5,
        _ => 0
    };
}

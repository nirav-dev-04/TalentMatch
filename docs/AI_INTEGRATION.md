# TalentMatch — AI Integration Guide (Groq & Deterministic Matching)

## Provider Configuration
- **Provider**: `OpenAICompatible` (`https://api.groq.com/openai/v1`)
- **Primary Model**: `openai/gpt-oss-20b`
- **Secret Key**: Configured via `.NET User Secrets` (`AI:ApiKey`) or environment variable (`AI__ApiKey`)
- **Structured Outputs**: `response_format: { type: "json_schema", json_schema: { strict: true, ... } }`

## Rate Limiting & Quota Protection (`AiQuotaCoordinator`)
Configured in `appsettings.json` below Groq free-tier limits (10 RPM / 100 RPD / 8,000 TPM / 200,000 TPD):
- `RequestsPerMinuteLimit`: `8`
- `RequestsPerDayLimit`: `90`
- `TokensPerMinuteLimit`: `6500`
- `TokensPerDayLimit`: `180000`
- External AI concurrency is serialized (`SemaphoreSlim(1, 1)`) while candidate uploads remain concurrent and non-blocking.
- HTTP `429` responses record `Retry-After` cooldowns and reschedule `AiProcessingJob.RetryAfter` without burning retry attempts.
- Permanent `4xx` errors (`400`, `401`, `403`, `404`) fail without infinite retries.

## Optimization & Caching
- **Duplicate Resume Prevention**: SHA-256 `Resume.ContentHash` reuses an existing `Completed` `ResumeParseResult` for the same candidate and model without calling Groq.
- **Job Requirement Extraction Cache**: `JobAiService` caches extracted requirements by `(JobId, ModelName, SHA256(description))`.
- **Usage Tracking**: `AiUsageLog` records `PromptTokens`, `CompletionTokens`, `TotalTokens`, `DurationMs`, `Success`, and `ErrorCode`.

## Deterministic Matching Engine (`DeterministicMatchingEngine`)
Calculates explainable scores purely in C# using persisted profile/resume snapshots and job requirements:
- Required skills coverage: **60%**
- Relevant experience: **15%**
- Relevant project & work evidence: **15%**
- Preferred skills coverage: **10%**
- Missing criteria are excluded and remaining weights normalized transparently; missing candidate evidence is marked unknown rather than treated as failure.
- Recalculating matches does **not** trigger external Groq API calls.

## Skill Normalization & Boundary-Aware Evidence (`SkillNormalizer`)
- **Controlled Aliases**: Maps equivalent variants (`c#`/`c sharp`/`c-sharp`, `asp.net core`/`asp .net core`/`aspnet core`, `postgresql`/`postgres`, `entity framework core`/`ef core`, `javascript`/`js`, `typescript`/`ts`, `react`/`react.js`/`reactjs`, `node.js`/`nodejs`, `next.js`/`nextjs`, `rest api`/`restful api`, `aws`/`amazon web services`).
- **False-Positive Prevention**: Distinct technologies are never equated (`Java` != `JavaScript`, `SQL` != `PostgreSQL`, `ASP.NET` != `ASP.NET Core`, `Entity Framework` != `Entity Framework Core`, `React` != `Angular`).
- **Boundary-Aware Project/Work Evidence**: `DeterministicMatchingEngine.ContainsSkillTerm` uses alphanumeric boundary regex + alias expansion so `"Java"` in project descriptions does not falsely evidence `"JavaScript"`, while `"Postgres"` accurately evidences `"PostgreSQL"`.

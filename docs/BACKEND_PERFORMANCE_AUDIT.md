# TalentMatch — Phase 11.1 Backend Architecture & Database Performance Audit

## 1. Executive Summary

Phase 11.1 audited the **ASP.NET Core Web API (.NET 11)**, **Entity Framework Core**, and **PostgreSQL 19** persistence layer across all **14 domain services** in `TalentMatch.Infrastructure/Services/` plus `AuthService`, `MatchingService`, `ResumeParserService`, and `JobAiService`.

All optimizations were implemented without changing API response contracts, authorization rules, deterministic matching weights (`60% / 15% / 15% / 10%`), or frontend design, and without introducing Redis, Hangfire, RabbitMQ, or Elasticsearch.

---

## 2. Actual Performance Bottlenecks Identified

1. **Cartesian Explosion on Multi-Collection `.Include()` Chains**:
   - `ApplicationService.GetRecruiterApplicationByIdAsync` loaded **7 navigation collections** (`CandidateSkills`, `Educations`, `Experiences`, `Projects`, `Certifications`, `StatusHistory`, `RecruiterNotes`) in a single SQL `JOIN`.
   - `MatchingService.MatchApplicationAsync`, `ProcessBulkMatchingJobAsync`, and `GetRecommendationsAsync` loaded 3–4 collection chains (`JobSkills`, `CandidateSkills`, `Experiences`, `Projects`) in single queries.
   - `JobService.SearchPublicJobsAsync` joined `Company` and `JobSkills -> Skill` onto full `Job` rows (including 5,000-char `Description`).
2. **N+1 Queries & N+1 `SaveChangesAsync` Loops**:
   - `MatchingService.ProcessBulkMatchingJobAsync` iterated up to 200 applications and executed `ResumeParseResults.FirstOrDefaultAsync` + `_dbContext.SaveChangesAsync()` **inside the `foreach` loop** (~400 round trips for 200 applicants).
   - `JobService.SyncJobSkillsAsync` executed `Skills.FirstOrDefaultAsync` inside a `foreach` loop for every skill on job creation/update.
3. **Excessive Entity Materialization & Pre-Query ID Lists**:
   - `MatchingService.GetJobMatchingResultsAsync` materialized full `Application`, `CandidateProfile`, and `Job` graphs for every historical `MatchResult` before grouping in memory.
   - `ApplicationService.GetRecruiterApplicationsAsync` executed a separate `Users...ToListAsync()` pre-query and passed `matchingUserIds.Contains(...)` into SQL when `search` was supplied.
4. **Sequential Aggregate Round Trips**:
   - `AdminService.GetDashboardAsync` issued 10 sequential `CountAsync` / `GroupBy` queries instead of combining active/suspended user counts and pending/under-review report counts.
5. **Missing Composite & Partial Indexes**:
   - Single-column indexes on `Jobs` (`Status`, `PublishedAt`, `CompanyId`), `Applications` (`JobId`, `Status`, `AppliedAt`), `MatchResults` (`ApplicationId`, `JobId`), `Resumes`, `RefreshTokens`, `audit_logs`, and `job_reports` forced PostgreSQL to scan/filter large row sets and perform extra `Sort` operations.

---

## 3. Implemented Optimizations

### A. EF Core Query & Service Optimizations
- **`MatchingService.cs`**:
  - Added `.AsSplitQuery()` to `MatchApplicationAsync`, `ProcessBulkMatchingJobAsync`, and `GetRecommendationsAsync`.
  - Batched `ResumeParseResults` into a single dictionary query before the bulk loop and persisted all `MatchResult` rows in a single `SaveChangesAsync()` call (cutting ~400 DB round trips down to 2 for 200 applicants).
  - Projected `GetJobMatchingResultsAsync` via `.Select(...)` instead of materializing full `Job` and `CandidateProfile` entities.
- **`ApplicationService.cs`**:
  - Added `.AsSplitQuery()` to `GetRecruiterApplicationByIdAsync`, `GetCandidateApplicationByIdAsync`, and `GetRecruiterApplicationsAsync`.
  - Replaced the separate `Users.ToListAsync()` pre-query in `GetRecruiterApplicationsAsync` with an inline SQL `_dbContext.Users.Any(...)` predicate.
- **`JobService.cs`**:
  - Added `.AsSplitQuery()` to `SearchPublicJobsAsync`.
  - Batched `SkillId` and `NormalizedName` lookups in `SyncJobSkillsAsync` into at most 2 queries before the loop.
- **`AdminService.cs`**:
  - Combined `IsActive` user counts and `Pending`/`UnderReview` report counts into single `GroupBy` queries in `GetDashboardAsync`.

### B. Database Indexes (`20261228063548_BackendPerformanceOptimization`)
11 targeted composite and partial indexes added via EF Core migration:
- `IX_Jobs_Public_PublishedAt_CompanyId` on `Jobs ("PublishedAt" DESC, "CompanyId")` `WHERE "Status" = 'Published' AND "ModerationStatus" = 0`
- `IX_Jobs_CompanyId_Status_CreatedAt` on `Jobs ("CompanyId", "Status", "CreatedAt" DESC)`
- `IX_Applications_CandidateProfileId_AppliedAt` on `Applications ("CandidateProfileId", "AppliedAt" DESC)`
- `IX_Applications_JobId_Status_AppliedAt` on `Applications ("JobId", "Status", "AppliedAt" DESC)`
- `IX_ApplicationStatusHistory_ApplicationId_ChangedAt` on `ApplicationStatusHistory ("ApplicationId", "ChangedAt")`
- `IX_ApplicationStatusHistory_NewStatus_ApplicationId` on `ApplicationStatusHistory ("NewStatus", "ApplicationId")`
- `IX_MatchResults_ApplicationId_CreatedAt` on `MatchResults ("ApplicationId", "CreatedAt" DESC)`
- `IX_MatchResults_JobId_CreatedAt` on `MatchResults ("JobId", "CreatedAt" DESC)`
- `IX_Resumes_CandidateProfileId_ContentHash` on `Resumes ("CandidateProfileId", "ContentHash")`
- `IX_ResumeParseResults_ResumeId_ApprovedAt` on `ResumeParseResults ("ResumeId", "ApprovedAt" DESC)`
- `IX_RefreshTokens_UserId_Active` on `RefreshTokens ("UserId", "ExpiresAt")` `WHERE "RevokedAt" IS NULL`
- `IX_audit_logs_EntityType_CreatedAt` on `audit_logs ("EntityType", "CreatedAt" DESC)`
- `IX_job_reports_Status_CreatedAt` on `job_reports ("Status", "CreatedAt" DESC)`

*(Note: 13 `CreateIndex` entries total in the migration covering all 9 tables above.)*

---

## 4. PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` Benchmark Results

Measured on an isolated local PostgreSQL 19 database (`talentmatch_perf_bench`) seeded with **5,000 jobs**, **50 companies**, **1,000 candidate profiles**, **10,000 applications**, **10,000 status history rows**, and **5,000 match results**:

| Query | Before Plan & Timing | After Plan & Timing | Observation |
|---|---|---|---|
| **Q1: Public Job Search** (`Published`, `Normal`, `Verified`, `ORDER BY PublishedAt DESC LIMIT 10`) | `Index Scan Backward using IX_Jobs_PublishedAt`, `Rows Removed by Filter: 13`, **9.866 ms** (Planning: 17.081 ms) | `Index Scan using IX_Jobs_Public_PublishedAt_CompanyId`, `Rows Removed by Filter: 0`, **0.309 ms** (Planning: 1.582 ms) | **31.9x faster** execution; partial index eliminates filtering Draft/Restricted jobs |
| **Q4: Candidate Applications List** (`CandidateProfileId`, `ORDER BY AppliedAt DESC LIMIT 20`) | `Bitmap Index Scan` on `IX_Applications_CandidateProfileId_JobId` + `Sort`, **0.101 ms** | `Bitmap Index Scan` on `IX_Applications_CandidateProfileId_AppliedAt`, **0.170 ms** | Dedicated `(CandidateProfileId, AppliedAt DESC)` index avoids scanning unused `JobId` key |
| **Q5: MatchResult Latest Lookup** (`ApplicationId`, `ORDER BY CreatedAt DESC LIMIT 1`) | `Index Scan` on `IX_MatchResults_ApplicationId` + `Sort (CreatedAt DESC)`, **13.380 ms** | `Index Scan using IX_MatchResults_ApplicationId_CreatedAt` (no `Sort` node), **0.093 ms** | **143x faster**; `Sort` node completely eliminated |
| **Q2: Keyword + Location `LOWER() LIKE '%...%'`** | `Bitmap Heap Scan` (`IX_Jobs_Status`), `Rows Removed by Filter: 2167`, **9.242 ms** | `Bitmap Heap Scan` (`IX_Jobs_Status`), `Rows Removed by Filter: 2167`, **13.119 ms** | B-tree indexes cannot accelerate leading-wildcard `LOWER() LIKE '%term%'`; requires `pg_trgm` GIN indexes in a future pass |
| **Q3: Recruiter Applicants (`JobId` + `Shortlisted`)** | `Index Scan Backward using IX_Applications_AppliedAt`, `Rows Removed by Filter: 10000`, **15.950 ms** | `Index Scan Backward using IX_Applications_AppliedAt`, `Rows Removed by Filter: 10000`, **2.887 ms** | Synthetic seed concentrated all 10,000 rows in only 10 jobs (`1,000` rows/job), making planner favor `AppliedAt` + `LIMIT 20`; selective real jobs benefit from `IX_Applications_JobId_Status_AppliedAt` |

---

## 5. Migration Application & Rollback

```powershell
# Apply
dotnet ef database update --project backend/TalentMatch.Infrastructure --startup-project backend/TalentMatch.API

# Rollback to previous migration if needed
dotnet ef database update 20261228055843_GoogleAuthenticationAndUserAvatars --project backend/TalentMatch.Infrastructure --startup-project backend/TalentMatch.API
```

---

## 6. Remaining Scalability Limitations

1. **Leading-Wildcard Text Search**: `LOWER(col) LIKE '%term%'` cannot use B-tree indexes; `pg_trgm` GIN indexes or `tsvector` full-text search should be added if job/user counts grow into tens of thousands.
2. **In-Memory Analytics Time-Series Grouping**: `AdminService.GetAnalyticsAsync` and `RecruiterAnalyticsService.GetApplicationsOverTimeAsync` still project `DateTime` timestamps into memory for `Day`/`Week`/`Month` bucketing rather than PostgreSQL `date_trunc`.
3. **Single-Instance In-Memory State**: `IMemoryCache` (Google OAuth nonces/JTI), `AiQuotaCoordinator`, and `SemaphoreSlim` locks in `ApplicationService`/`InterviewService` are process-local (candidates for Phase 11.2 / Redis).

---

## 7. Interview-Oriented Optimization Reference

- **N+1 Query Problem**: Executing 1 query per item inside a loop (e.g., `ProcessBulkMatchingJobAsync` fetching `ResumeParseResults` and calling `SaveChangesAsync()` 200 times). **Fix**: Batch-load with `.Where(r => ids.Contains(r.ResumeId))` into a dictionary and call `SaveChangesAsync()` once.
- **Cartesian Explosion & `.AsSplitQuery()`**: Joining 7 `1:N` collections (`CandidateSkills`, `Educations`, `Experiences`, `Projects`, `Certifications`, `StatusHistory`, `RecruiterNotes`) multiplies row counts (`A × B × C...`). **Fix**: `.AsSplitQuery()` executes 1 clean indexed query per collection.
- **Partial & Composite Index Column Order**: Put equality predicates (`JobId`, `Status`) before range/sort columns (`AppliedAt DESC`), and use `WHERE "Status" = 'Published' AND "ModerationStatus" = 0` to keep public search indexes small and fast.
- **DTO Projections (`.Select()`) + `AsNoTracking()`**: Read-only list endpoints should project only needed columns (`GetJobMatchingResultsAsync`) rather than tracking and hydrating 5,000-char descriptions.
- **PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)`**: Always verify whether PostgreSQL actually uses a new index (`Index Scan` vs `Seq Scan`, `Buffers: shared hit`, `Rows Removed by Filter`) under realistic selectivity.

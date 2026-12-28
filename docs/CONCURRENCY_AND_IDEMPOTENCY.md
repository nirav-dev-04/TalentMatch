# TalentMatch — Concurrency Control, Idempotency & Transactional Consistency (Phase 11.2)

## 1. Overview

Phase 11.2 hardens TalentMatch against concurrent requests, duplicate submissions, conflicting workflow transitions, and client retries while preserving all existing recruitment workflows and PostgreSQL/EF Core optimizations from Phase 11.1.

- **Database**: PostgreSQL 19 + EF Core (`AppDbContext`)
- **Migration**: `20261228064909_ConcurrencyAndIdempotencyHardening`
- **Verified Suite**: `89/89` backend tests (`dotnet test backend/TalentMatch.slnx -c Release`, including real PostgreSQL concurrency integration tests in `ConcurrencyAndIdempotencyTests.cs`), `22/22` frontend tests, and `tsc -b && vite build`.

---

## 2. Optimistic Concurrency & Global Conflict Handling

### Concurrency Tokens (`ConcurrencyStamp`)
Added `ConcurrencyStamp` (`Guid`) configured with `.IsConcurrencyToken()` in EF Core:
- `Job` (`JobConfigurations.cs`) — `JobService.UpdateJobAsync` rotates `ConcurrencyStamp` on updates so simultaneous edits/status changes detect stale writes.
- `Company` (`CompanyAndRecruiterConfigurations.cs`) — protects concurrent company profile and verification updates.
- `RefreshToken` (`RefreshTokenConfiguration.cs`) — `AuthService.RefreshTokenAsync` rotates `ConcurrencyStamp` and catches `DbUpdateConcurrencyException` to return `401 Unauthorized` on simultaneous refresh-token reuse.

### Global Exception Mapping (`GlobalExceptionHandler.cs`)
- `DbUpdateConcurrencyException` → HTTP `409 Conflict`
- PostgreSQL `PostgresException` with SQLState `23505` (`UniqueViolation`) → HTTP `409 Conflict`
- Error responses use safe, generic messages without exposing raw SQL statements or internal constraint names.

---

## 3. Service-Layer Transactional Boundaries & Serialization

To prevent TOCTOU (Time-Of-Check to Time-Of-Use) race conditions in high-risk recruitment flows:
- **`ApplicationService.ApplyAsync`**: Moved job availability validation inside per-candidate/job `ApplyLocks` (`SemaphoreSlim`) and `BeginTransactionAsync()`, backed by the database unique index on `(CandidateProfileId, JobId)`.
- **`OfferService.ConfirmHireAsync`**: Moved application loading, `hasAcceptedOffer` validation, and `hiredCount` capacity check inside `HireLocks` and `BeginTransactionAsync()` so simultaneous hire confirmations cannot exceed job openings or confirm without an accepted offer.
- **`ResumeService.UploadResumeAsync`**: Added per-candidate `UploadLocks` (`SemaphoreSlim`) + `ContentHash` duplicate detection inside the upload flow; when a duplicate file hash is detected, the temporary upload is deleted via `DeleteAsync` and the existing resume is activated.

---

## 4. Database-Backed Idempotency (`Idempotency-Key`)

### Schema (`IdempotencyRecord`)
- Entity: `TalentMatch.Domain.Entities.IdempotencyRecord`
- Configuration: `IdempotencyRecordConfiguration` with unique index on `(UserId, Operation, IdempotencyKey)`
- Service: `IIdempotencyService` / `IdempotencyService` + `IdempotencyExtensions.ExecuteIdempotentAsync`
- Outcomes:
  - `Started`: records an in-progress entry, executes the operation, and persists the response payload/status.
  - `Replay`: returns the stored response when the same `(UserId, Operation, IdempotencyKey)` and request hash are retried.
  - `Conflict`: returns HTTP `409 Conflict` if the same `Idempotency-Key` is reused with a different request payload hash or while the original request is still in progress.

### Idempotent Endpoints
Wired `ExecuteIdempotentAsync` into:
- `ApplicationsController`: `POST /api/jobs/{jobId}/apply`, `POST /api/applications/{id}/reapply`
- `InterviewsController`: `POST /api/applications/{id}/interviews`
- `OffersController`: `POST /api/applications/{id}/offers`, `PATCH /api/offers/{id}/accept`, `PATCH /api/applications/{id}/confirm-hire`
- `AiController`: `POST /api/jobs/{id}/matching/run`

### Frontend Integration
- `frontend/src/services/api.ts`: added `createIdempotencyKey()` helper.
- `frontend/src/services/applicationService.ts`: `apply` and `reapply` attach the `Idempotency-Key` header automatically.

---

## 5. Real PostgreSQL Concurrency Verification

`backend/TalentMatch.Tests/ConcurrencyAndIdempotencyTests.cs` uses `PostgresConcurrencyFactory` (provisioning an isolated per-run PostgreSQL database, running `MigrateAsync()` before `IdentitySeeder`, and dropping the database on `DisposeAsync`) to verify simultaneous requests against real PostgreSQL constraints and transactions:
- Parallel duplicate job applications, idempotent `Apply`/`Reapply` replays, and `Idempotency-Key` payload mismatch conflicts (`409`).
- Concurrent `ConfirmHireAsync` against opening limits and offer-acceptance guards.
- Concurrent identical resume uploads (`ContentHash` deduplication), Google registration/linking races, and simultaneous refresh-token rotation (`401` on replay).

---

## 6. Known Scope & Limitations
- In-process `SemaphoreSlim` locks (`ApplyLocks`, `HireLocks`, `UploadLocks`) coordinate concurrency within a single API instance; multi-instance horizontal scaling relies on PostgreSQL `ConcurrencyStamp` checks, `23505` unique constraints, and `IdempotencyRecord` uniqueness (or future distributed locking).
- Redis, Hangfire, RabbitMQ, and cloud object storage remain intentionally out of scope for Phase 11.2.

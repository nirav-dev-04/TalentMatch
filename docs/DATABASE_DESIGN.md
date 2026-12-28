# TalentMatch — Database Design & Recruitment Lifecycle

## PostgreSQL Entities (`AppDbContext`)

- **Identity & Auth**: `ApplicationUser` (`AspNetUsers`), `IdentityRole<Guid>` (`AspNetRoles`), `RefreshToken` (`RefreshTokens`)
- **Candidate**: `CandidateProfile`, `Education`, `Experience`, `Skill`, `CandidateSkill`, `Project`, `Certification`, `Resume` (with `ContentHash`), `SavedJob`
- **Company & Jobs**: `Company` (`VerificationStatus`: `Pending`, `Verified`, `Rejected`, `Suspended`), `RecruiterProfile`, `Job` (`Status`: `Draft`, `Published`, `Closed`, `Archived`; `ModerationStatus`: `Normal`, `UnderReview`, `Restricted`), `JobSkill`
- **ATS & Applications**: `JobApplication` (unique `(CandidateProfileId, JobId)`), `ApplicationStatusHistory` (append-only), `RecruiterNote`
- **AI**: `AiProcessingJob`, `AiUsageLog`, `ResumeParseResult`, `MatchResult`
- **Interviews, Offers & Notifications**: `Interview`, `InterviewFeedback`, `Offer`, `Notification`
- **Administration**: `JobReport`, `AuditLog` (append-only)

## Application Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Applied : Apply
    Applied --> UnderReview
    Applied --> Shortlisted
    Applied --> Rejected
    Applied --> Withdrawn : Withdraw
    UnderReview --> Shortlisted
    UnderReview --> Rejected
    UnderReview --> Withdrawn : Withdraw
    Shortlisted --> InterviewScheduled : Schedule Interview
    Shortlisted --> Rejected
    Shortlisted --> Withdrawn : Withdraw
    InterviewScheduled --> InterviewCompleted : Complete Interview
    InterviewScheduled --> Shortlisted : Cancel Last Active Interview
    InterviewScheduled --> Rejected
    InterviewScheduled --> Withdrawn : Withdraw
    InterviewCompleted --> InterviewScheduled : Next Round
    InterviewCompleted --> OfferIssued : Issue Offer
    InterviewCompleted --> Rejected
    InterviewCompleted --> Withdrawn : Withdraw
    OfferIssued --> Hired : Candidate Accepts & Recruiter Confirms
    OfferIssued --> InterviewCompleted : Offer Declined / Withdrawn
    OfferIssued --> Rejected
    OfferIssued --> Withdrawn : Withdraw
    Withdrawn --> Applied : Reapply (preserves prior history)
```


---

## Phase 11.1 Composite & Partial Indexes (`20261228063548_BackendPerformanceOptimization`)

- `Jobs`: `IX_Jobs_Public_PublishedAt_CompanyId` (partial: `"Status" = 'Published' AND "ModerationStatus" = 0`), `IX_Jobs_CompanyId_Status_CreatedAt`
- `Applications`: `IX_Applications_CandidateProfileId_AppliedAt`, `IX_Applications_JobId_Status_AppliedAt`
- `ApplicationStatusHistory`: `IX_ApplicationStatusHistory_ApplicationId_ChangedAt`, `IX_ApplicationStatusHistory_NewStatus_ApplicationId`
- `MatchResults`: `IX_MatchResults_ApplicationId_CreatedAt`, `IX_MatchResults_JobId_CreatedAt`
- `Resumes` & `ResumeParseResults`: `IX_Resumes_CandidateProfileId_ContentHash`, `IX_ResumeParseResults_ResumeId_ApprovedAt`
- `RefreshTokens`: `IX_RefreshTokens_UserId_Active` (partial: `"RevokedAt" IS NULL`)
- `audit_logs` & `job_reports`: `IX_audit_logs_EntityType_CreatedAt`, `IX_job_reports_Status_CreatedAt`

---

## Phase 11.2 Concurrency & Idempotency (`20261228064909_ConcurrencyAndIdempotencyHardening`)

- **Optimistic Concurrency Tokens (`ConcurrencyStamp`)**: Added `ConcurrencyStamp` (`Guid`, `.IsConcurrencyToken()`) to `Job`, `Company`, and `RefreshToken`.
- **Idempotency Store (`IdempotencyRecords`)**: Added `IdempotencyRecord` with a unique composite index on `(UserId, Operation, IdempotencyKey)` to support safe request replay and payload-mismatch conflict detection (`409 Conflict`).

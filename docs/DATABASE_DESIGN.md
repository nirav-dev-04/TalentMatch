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

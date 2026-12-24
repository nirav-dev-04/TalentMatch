# TalentMatch — Functional Acceptance Checklist (Phases 1–8)

This checklist summarizes the completed functional skeleton of TalentMatch across Phases 1–8 prior to the final UI/UX redesign phase.

## Phase 1: Project Foundation & Database Connectivity
- [x] Layered modular monolith (`Domain`, `Application`, `Infrastructure`, `API`, `Tests`)
- [x] PostgreSQL 19 `talentmatch` database connectivity & EF Core `AppDbContext`
- [x] Health check endpoints (`/health`, `/health/db`) & Swagger/OpenAPI

## Phase 2: Authentication & Authorization
- [x] ASP.NET Core Identity (`ApplicationUser`, `Candidate`, `Recruiter`, `Admin` roles)
- [x] Candidate & Recruiter public registration; controlled Admin seeding
- [x] Login with lockout, active-account enforcement, JWT access tokens, HttpOnly refresh token rotation & reuse detection
- [x] Change password (`POST /api/auth/change-password`) & authentication rate limiting
- [x] Frontend login, registration, `AuthContext`, protected routes, role guards

## Phase 3: Candidate Profile & Resume Management
- [x] `CandidateProfile` auto-initialization, personal details, links, preferences
- [x] CRUD for `Education`, `Experience`, `Project`, `Certification`
- [x] `Skill` catalog & `CandidateSkill` management with normalization & duplicate prevention
- [x] Private PDF resume upload (5 MB limit, signature check), preview, download, active resume selection, delete protection
- [x] Dynamic profile completion calculation (freshers supported via projects)

## Phase 4: Company & Job Management
- [x] `Company` & `RecruiterProfile` onboarding, verification status (`Pending`, `Verified`, `Rejected`, `Suspended`)
- [x] `Job` & `JobSkill` management (draft, edit, publish, close, archive)
- [x] Public job search & filtering (title, company, location, skills, job type, work mode, experience, salary, pagination)
- [x] `SavedJob` bookmarks & unavailable status handling

## Phase 5: Job Applications & ATS
- [x] `JobApplication` submission with unique `(CandidateProfileId, JobId)` constraint & historical resume preservation
- [x] `ApplicationStatusHistory` append-only audit trail
- [x] Candidate application tracking & withdrawal
- [x] Recruiter applicant management, private `RecruiterNote`s, hiring pipeline Kanban, real dashboard metrics

## Phase 6: AI Integration
- [x] Provider-independent `IAiProvider`, `PdfPigTextExtractor`, `AiBackgroundWorker` (`AiProcessingJob`)
- [x] Resume parsing (`ResumeParseResult`) with candidate review & approval before overwriting profile
- [x] AI job description generation & requirement extraction with recruiter approval
- [x] Deterministic explainable `MatchResult` engine & candidate job recommendations

## Phase 7: Interview Management, Offers & Notifications
- [x] Multi-round `Interview` scheduling, conflict detection, reschedule, cancel, complete, no-show
- [x] Private `InterviewFeedback` with ratings & advisory recommendations
- [x] `Offer` issuance, candidate accept/decline, recruiter withdraw & deliberate `confirm-hire` with vacancy checks
- [x] In-app `Notification` system & `InterviewReminderWorker` (24-hour upcoming interview reminders)

## Phase 8: Analytics & Administration
- [x] Recruiter analytics (`GET /api/recruiter/analytics`, `/applications-over-time`, `/funnel`, `/job-performance`) with `ApplicationStatusHistory` funnel, null unavailable metrics, and non-stale AI score distribution
- [x] Admin dashboard & platform analytics (`GET /api/admin/dashboard`, `/analytics`)
- [x] Admin user management (`GET /api/admin/users`, `/{id}`, `PATCH /{id}/status`) with refresh token revocation & self/admin protection
- [x] Admin company management (`GET /api/admin/companies`, `/{id}`, `PATCH /{id}/verification`) with required rejection/suspension reasons, notifications, and suspension enforcement
- [x] Job moderation (`Normal`, `UnderReview`, `Restricted`) & user job reporting (`POST /api/jobs/{id}/report`, `GET/PATCH /api/admin/reports`)
- [x] Append-only sanitized `AuditLog` (`GET /api/admin/audit-logs`)
- [x] Admin AI operations monitoring (`GET /api/admin/ai/overview`, `/jobs`, `POST /jobs/{id}/retry`)
- [x] Frontend `RecruiterAnalyticsPage`, `AdminLayout` + 8 Admin pages, `AccountSettingsPage`, and Job Report modal

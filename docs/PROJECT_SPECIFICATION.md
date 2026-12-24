# TalentMatch — Master Project Specification

## 1. Project Overview
TalentMatch is a production-style, AI-powered recruitment and applicant tracking web application that connects job seekers with companies and helps recruiters manage the complete recruitment lifecycle using AI-assisted resume analysis, explainable candidate-job matching, application tracking, interview scheduling, and recruitment analytics.

### Main Objectives
- Help candidates find relevant job opportunities.
- Reduce manual resume screening for recruiters.
- Extract structured information from resumes using AI.
- Calculate explainable candidate-job compatibility scores.
- Manage applications throughout the recruitment process.
- Schedule interviews and record feedback.
- Provide meaningful recruitment analytics.

## 2. Technology Stack
- **Backend**: C#, ASP.NET Core Web API (.NET 11 LTS/SDK 11.0.101), Entity Framework Core 11, Npgsql PostgreSQL provider, ASP.NET Core Identity, JWT authentication, Role-based and resource-based authorization, Dependency Injection, Swagger/OpenAPI, LINQ, built-in structured logging.
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Lucide icons, Recharts.
- **Database**: PostgreSQL 19 (local, `localhost:5432`, database `talentmatch`), EF Core migrations.
- **AI Integration**: Free-tier LLM API or locally hosted open-source model, PdfPig (or equivalent) PDF text extraction, structured JSON responses, deterministic matching algorithm. No paid APIs required for core functionality.

## 3. Application Architecture
Layered modular monolith:
- `TalentMatch.Domain`: Entities, Enums, Common (no project dependencies)
- `TalentMatch.Application`: DTOs, Interfaces, Services, Validators, Common (depends on Domain)
- `TalentMatch.Infrastructure`: Persistence, Configurations, Identity, AI, Storage, Services, BackgroundJobs (depends on Application, Domain)
- `TalentMatch.API`: Controllers, Middleware, Extensions, Program.cs, appsettings.json (depends on Application, Infrastructure)
- `TalentMatch.Tests`: Unit and integration tests

### Architecture Rules
- Controllers handle HTTP requests/responses; Application services contain business logic; Domain contains entities and rules; Infrastructure handles persistence, Identity, file storage, and AI.
- Return DTOs instead of database entities.
- Use constructor DI and async database operations.
- Avoid unnecessary generic repositories, microservices, CQRS, or MediatR in the initial version.

## 4. User Roles
1. **Candidate**: Manage profile, upload/review resumes, search/save/apply for jobs, view AI recommendations, track applications, view interviews, receive notifications, withdraw eligible applications.
2. **Recruiter**: Manage company profile, create/edit/close jobs, view company applicants, run AI matching & view explanations, shortlist, manage stages, schedule interviews, add private notes, record feedback, view company analytics. Strict company-level data isolation.
3. **Administrator**: View platform analytics, manage users, verify/suspend companies, moderate jobs, manage reports, manage skill catalog. Not publicly registerable (seeded securely).

## 5. Major Application Modules
1. **Authentication & User Management**: Registration (Candidate/Recruiter only), Login/Logout, ASP.NET Core Identity, JWT + Refresh Token rotation, Role-based protection, Password reset/change, Account activation/suspension.
2. **Candidate Profile & Resume Management**: Full profile (education, experience, skills, projects, certifications, links, preferences), PDF resume upload/download/preview, versioning, active resume selection, private local storage behind abstraction, AI parsing status (`Pending`, `Processing`, `Completed`, `Failed`).
3. **Company & Job Management**: Company profile & verification, Job CRUD (`Draft`, `Published`, `Closed`, `Archived`), Job types (`Full-time`, `Part-time`, `Internship`, `Contract`), Work modes (`On-site`, `Hybrid`, `Remote`), public search/filtering, AI JD generation & requirement extraction (recruiter-reviewed).
4. **Job Application & ATS**: Apply with selected resume, optional cover letter, duplicate prevention, deadline/status validation, status transitions (`Applied -> Under Review -> Shortlisted -> Interview Scheduled -> Interview Completed -> Offer Issued -> Hired`, plus `Rejected` / `Withdrawn`), status history, Kanban pipeline. AI never auto-rejects or auto-hires.
5. **AI Resume Parsing & Job Matching**:
   - Resume PDF text extraction + structured JSON parsing (no hallucinated data).
   - Job description extraction & generation.
   - Deterministic scoring: Required skills (60%), Relevant experience (15%), Project/work relevance (15%), Preferred skills (10%). Fair, non-discriminatory, explainable.
   - Service interfaces: `IResumeParser`, `IJobDescriptionParser`, `IJobDescriptionGenerator`, `IMatchingService`, `IAiProvider`.
6. **Interview Management**: Schedule/reschedule/cancel interviews (`Online`, `On-site`, `Phone`), statuses (`Scheduled`, `Completed`, `Cancelled`, `No Show`), conflict checks, UTC timestamps, feedback recording, candidate notifications.
7. **Notifications**: In-app notifications (bell, unread count, mark read/all read) for application, interview, resume parsing, and company verification events.
8. **Analytics & Administration**: Real database-backed analytics for Recruiters and Admins, plus user/company/job/report moderation.

## 6. Design System & Security
- **Design**: Primary `#4F46E5`, Background `#F8FAFC`, Text `#111827`, Success `#10B981`, Warning `#F59E0B`, Error `#DC2626`, Inter typography, fixed desktop sidebar (240–260px), top header (64–72px).
- **Security**: Identity password hashing, JWT validation, company-level isolation, DTO validation, parameterized EF Core queries, restricted CORS, rate limiting on auth/AI, ProblemDetails error handling, audit logging, User Secrets for DB credentials.

## 7. Development Phases
1. Phase 1: Project Foundation
2. Phase 2: Authentication
3. Phase 3: Candidate Module
4. Phase 4: Company and Job Module
5. Phase 5: Application and ATS Module
6. Phase 6: AI Integration
7. Phase 7: Interview and Notification Module
8. Phase 8: Analytics and Admin
9. Phase 9: Final Frontend Integration
10. Phase 10: Testing and Deployment Preparation

# TalentMatch — AI-Powered Recruitment and Applicant Tracking System

TalentMatch is an AI-powered recruitment and applicant tracking platform built as a final-year Computer Engineering major project. It connects job seekers with verified companies and helps recruiters manage the end-to-end hiring lifecycle—from resume parsing and explainable candidate-job compatibility scoring to interview scheduling, offers, and hiring analytics.

> **Project Status**: Phases 1–8.5 (functional baseline) are complete and verified. Phase 9 (UI/UX redesign) and Phase 10 (deployment preparation) are upcoming.

---

## Key Features

### Candidate Portal
- Registration and JWT authentication (with HttpOnly refresh token rotation and reuse detection)
- Professional profile management (personal details, education, work experience, projects, certifications, normalized skills, dynamic profile completion)
- Private PDF resume upload (5 MB limit, PDF signature validation) with preview, download, and active version selection
- AI-powered resume parsing with explicit consent and candidate-controlled review/approval before updating profile data
- Public & authenticated job discovery with search, filters, sorting, pagination, and saved jobs
- Personalized job recommendations and explainable compatibility breakdown
- Application submission, status timeline tracking, withdrawal, and reapplication (`Withdrawn → Applied`)
- Interview schedule visibility and offer acceptance/decline tracking

### Recruiter Portal
- Company onboarding and verification status tracking (`Pending`, `Verified`, `Rejected`, `Suspended`)
- Job creation wizard (draft, edit, publish, close, archive)
- AI-assisted job description generation and structured requirement extraction
- Explainable candidate-job matching (required/preferred skills, experience, project evidence, stale-version detection)
- Applicant screening, private recruiter notes, and Kanban-style hiring pipeline
- Multi-round interview scheduling with candidate & interviewer conflict checks, completion, no-show, and private feedback
- Offer issuance, withdrawal, and explicit hire confirmation with vacancy concurrency protection
- Company recruitment analytics (Recharts trends, `ApplicationStatusHistory` funnel, job performance, AI score distribution)

### Administrator Portal
- Platform-wide dashboard and time-series analytics
- User management (search, filter, suspend/reactivate with refresh token revocation and admin-account protection)
- Company verification workflow (`Verify`, `Reject`, `Suspend`, `Restore` with required administrative reasons and recruiter notifications)
- Job moderation (`Normal`, `UnderReview`, `Restricted`) and user job report investigation
- AI operations monitoring (job queue status, safe retry, locally tracked daily token/request budget)
- Append-only sanitized audit logs

---

## Technology Stack

### Backend
- **C# / .NET 11** (`net11.0`) & **ASP.NET Core Web API**
- **Entity Framework Core 11.0.1** with **Npgsql.EntityFrameworkCore.PostgreSQL 11.0.0** (**PostgreSQL 19**)
- **ASP.NET Core Identity 11.0.1** & **JWT Bearer Authentication 11.0.1**
- **Swashbuckle.AspNetCore 11.0.1** (Swagger/OpenAPI)
- **PdfPig 0.1.16** (PDF text extraction)
- **BackgroundService** (database-backed AI processing queue & 24-hour interview reminder worker)
- **xUnit 2.9.3** (`Microsoft.AspNetCore.Mvc.Testing 11.0.1`, `Microsoft.EntityFrameworkCore.InMemory 11.0.1`)

### Frontend
- **React 19.3.1**, **TypeScript ~7.1.2**, **Vite 8.4.5**
- **Tailwind CSS 4.3.5** (`@tailwindcss/vite`)
- **React Router 7.18.8**, **TanStack Query 5.108.9**, **Axios 1.23.0**
- **React Hook Form 7.94.0**, **Zod 4.6.7**
- **Lucide Icons 1.96.0**, **Recharts 3.11.3**

### AI Integration
- **GroqCloud** (`OpenAICompatible` REST API at `https://api.groq.com/openai/v1`)
- **Model**: `openai/gpt-oss-20b` with strict `json_schema` structured outputs
- **Deterministic Matching Engine**: Versioned C# scoring over persisted resume and job data (human-in-the-loop; never auto-rejects or auto-hires)

---

## Architecture

TalentMatch follows a **Layered Modular Monolith** architecture:

- `TalentMatch.Domain` — Core entities, enums, and domain rules (e.g., `ApplicationStatusTransitions`); zero external dependencies.
- `TalentMatch.Application` — DTOs, service interfaces, `Result<T>` / `PagedResult<T>`, and validation contracts.
- `TalentMatch.Infrastructure` — `AppDbContext`, EF Core configurations & migrations, Identity/JWT, local file storage, Groq `ConfiguredAiProvider`, `AiQuotaCoordinator`, `DeterministicMatchingEngine`, and `BackgroundService` workers.
- `TalentMatch.API` — Lightweight REST controllers, `ProblemDetails` exception handling, rate limiting, CORS, Swagger, and health checks.
- `TalentMatch.Tests` — Integration and unit tests covering Auth, Candidate, Company/Job, ATS/Reapply, AI/Groq, Interviews/Offers, and Admin/Analytics.

```mermaid
flowchart LR
    UI["React + Vite Frontend\n(Candidate / Recruiter / Admin)"] -->|HTTPS / REST + JWT| API["TalentMatch.API\n(Controllers, Auth, Rate Limit)"]
    API --> APP["TalentMatch.Application\n(Interfaces, DTOs, Result<T>)"]
    APP --> DOM["TalentMatch.Domain\n(Entities, Enums, Rules)"]
    API --> INFRA["TalentMatch.Infrastructure\n(EF Core, Identity, Services)"]
    INFRA --> APP
    INFRA --> DOM
    INFRA --> DB[("PostgreSQL 19\ntalentmatch")]
    INFRA --> FS["Local Private Storage\n(PDF Resumes)"]
    INFRA --> GROQ["GroqCloud API\n(openai/gpt-oss-20b)"]
```

---

## AI Workflow

1. Candidate uploads a PDF resume (validated by extension, content type, PDF header signature, and 5 MB limit; SHA-256 `ContentHash` computed).
2. `PdfPigTextExtractor` extracts text and rejects corrupted or text-empty/scanned PDFs.
3. `ResumeParserService` checks if an identical `ContentHash` was already parsed by the same candidate & model; if not, it queues an `AiProcessingJob`.
4. `AiBackgroundWorker` claims pending jobs and coordinates capacity through `AiQuotaCoordinator` (1-at-a-time concurrency, conservative local RPM/TPM/daily budgets).
5. `ResumeParserService` redacts PII (emails/phones), wraps resume text in untrusted-data delimiters, and calls Groq `openai/gpt-oss-20b` with strict `json_schema`.
6. Extracted data is persisted to `ResumeParseResult` and token metrics to `AiUsageLog`.
7. The candidate reviews, edits, and approves parsed fields before they are saved to their profile.
8. `DeterministicMatchingEngine` computes explainable compatibility scores purely in C# from persisted profile/resume snapshots and job requirements—without extra Groq calls on recalculation.

> **Important**: AI-generated outputs and compatibility scores are decision-support tools and are not guaranteed to be error-free; human review is mandatory at every stage.

---

## Local Installation & Setup (Windows)

### Prerequisites
- **.NET 11 SDK**
- **Node.js** (v20+ / v26 verified) and **npm**
- **PostgreSQL 19** (running locally on port `5432`, database `talentmatch`)
- **Git** and **Visual Studio 2022/2026** (or VS Code)

### 1. Clone the Repository
```powershell
git clone https://github.com/nirav-dev-04/TalentMatch.git
cd TalentMatch
```

### 2. Configure Backend Secrets (.NET User Secrets)
Never commit credentials to `appsettings.json`. Set required secrets using `.NET User Secrets`:

```powershell
cd backend
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=talentmatch;Username=postgres;Password=<YOUR_DB_PASSWORD>" --project TalentMatch.API
dotnet user-secrets set "Jwt:SecretKey" "<YOUR_RANDOM_SECRET_AT_LEAST_32_CHARS>" --project TalentMatch.API
dotnet user-secrets set "AI:ApiKey" "<YOUR_GROQ_API_KEY>" --project TalentMatch.API
dotnet user-secrets set "AdminSeed:Email" "admin@talentmatch.local" --project TalentMatch.API
dotnet user-secrets set "AdminSeed:Password" "<YOUR_STRONG_ADMIN_PASSWORD>" --project TalentMatch.API
dotnet user-secrets set "AdminSeed:FullName" "TalentMatch Administrator" --project TalentMatch.API
```

### 3. Apply Migrations & Run Backend
```powershell
dotnet ef database update --project TalentMatch.Infrastructure --startup-project TalentMatch.API
dotnet run --project TalentMatch.API
```
- Backend API: `http://localhost:5285`
- Swagger UI: `http://localhost:5285/swagger`
- Health Checks: `/health`, `/health/db`

### 4. Configure & Run Frontend
```powershell
cd ../frontend
copy .env.example .env
npm install
npm run dev
```
- Frontend Dev Server: `http://localhost:5173`

---

## Testing

```powershell
# Backend build & integration/unit tests
dotnet build backend/TalentMatch.slnx
dotnet test backend/TalentMatch.slnx

# Frontend production build
npm --prefix frontend run build
```

- **Automated Backend Suite (`dotnet test`)**: **89/89 passed, 0 failed, 0 skipped** (includes real PostgreSQL concurrency & idempotency integration tests in `ConcurrencyAndIdempotencyTests.cs`, plus unit/integration tests with `InMemory` EF Core and `StubHttpHandler`/`MockAiProvider`).
- **Frontend Tests & Production Build**: **22/22 Vitest tests passed** and `npm --prefix frontend run build` (`tsc -b && vite build`) **succeeded** with 0 errors.
- **Live Groq Verification**: Live Groq `openai/gpt-oss-20b` resume parsing and job description generation were manually verified against `api.groq.com` using a local User Secret `AI:ApiKey`.

---

## Known Limitations
- **PDF Resumes Only**: Scanned/image-only PDFs without embedded text require OCR and are currently rejected with a clear message.
- **Free-Tier AI Quotas**: Groq free-tier rate/token limits apply; conservative local budgets (`8` RPM, `90` RPD, `6,500` TPM, `180,000` TPD) are configured in `appsettings.json`.
- **Single-Instance Quota Coordinator**: `AiQuotaCoordinator` operates in-memory per process; multi-instance cloud deployments require distributed locking.
- **AI & Matching Advisory Only**: AI outputs require human review; matching scores do not automatically shortlist, reject, or hire candidates.
- **Deployment Pending**: Production cloud deployment verification is scheduled for Phase 10.

---

## Documentation
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Design & Lifecycle](docs/DATABASE_DESIGN.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Google Authentication & Avatars](docs/GOOGLE_AUTHENTICATION.md)
- [Backend Performance Audit](docs/BACKEND_PERFORMANCE_AUDIT.md)
- [Concurrency & Idempotency](docs/CONCURRENCY_AND_IDEMPOTENCY.md)
- [AI Integration Guide](docs/AI_INTEGRATION.md)
- [Functional Acceptance Checklist](docs/FUNCTIONAL_ACCEPTANCE_CHECKLIST.md)
- [Project Progress](docs/PROJECT_PROGRESS.md)
- [Master Project Specification](docs/PROJECT_SPECIFICATION.md)

# TalentMatch — Architecture Overview

## Modular Monolith Structure

```
TalentMatch/
├── backend/
│   ├── TalentMatch.Domain/          # Entities, enums, domain transition rules (no dependencies)
│   ├── TalentMatch.Application/     # DTOs, service interfaces, Result<T>, PagedResult<T>
│   ├── TalentMatch.Infrastructure/  # EF Core AppDbContext, Identity, AI, Storage, Workers
│   ├── TalentMatch.API/             # REST Controllers, Auth/CORS/RateLimit/Swagger setup
│   └── TalentMatch.Tests/           # xUnit integration & unit test suite (50 tests)
├── frontend/
│   └── src/
│       ├── components/              # Shared UI components (NotificationBell, etc.)
│       ├── features/auth/           # AuthContext & token refresh integration
│       ├── layouts/                 # CandidateLayout, RecruiterLayout, AdminLayout
│       ├── pages/                   # Portal pages (public, candidate, recruiter, admin)
│       ├── routes/                  # ProtectedRoute, PublicOnlyRoute, RoleGuard
│       ├── services/                # Typed Axios API clients (/api/*)
│       └── types/                   # TypeScript DTO contracts
└── docs/                            # Project specification, progress & technical docs
```

## Authentication & Authorization Flow

1. User logs in (`POST /api/auth/login`) or registers (`POST /api/auth/register` — `Candidate` or `Recruiter` only).
2. `AuthService` validates credentials via ASP.NET Core Identity (with lockout and `IsActive` suspension checks).
3. `JwtTokenService` issues a short-lived JWT access token (held in frontend memory) and a hashed `RefreshToken` stored in an `HttpOnly` cookie.
4. Axios response interceptor transparently rotates expired access tokens via `POST /api/auth/refresh` (with reuse detection).
5. Backend endpoints enforce `[Authorize(Policy = "...")]` (`RequireCandidate`, `RequireRecruiter`, `RequireAdmin`) and derive user/company ownership strictly from JWT claims.

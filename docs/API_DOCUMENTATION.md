# TalentMatch — API Documentation

All authenticated endpoints use `Authorization: Bearer <accessToken>` and return RFC 7807 `ProblemDetails` on error. Interactive Swagger UI is available in development at `http://localhost:5285/swagger`.

## Auth (`/api/auth`)
- `POST /api/auth/register` (Candidate / Recruiter only)
- `POST /api/auth/login`
- `POST /api/auth/refresh` (HttpOnly cookie rotation)
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/change-password`

## Candidate (`/api/candidates/me`, `/api/resumes`, `/api/skills`)
- `GET|PUT /api/candidates/me`, `GET /api/candidates/me/completion`, `GET /api/candidates/me/dashboard`
- CRUD: `/api/candidates/me/educations`, `/experiences`, `/projects`, `/certifications`
- Skills: `GET /api/skills`, `GET|POST /api/candidates/me/skills`, `DELETE /api/candidates/me/skills/{skillId}`
- Resumes: `GET|POST /api/candidates/me/resumes`, `GET /api/resumes/{id}/download|preview`, `PATCH /api/resumes/{id}/activate`, `DELETE /api/resumes/{id}`
- Saved Jobs: `GET /api/candidates/me/saved-jobs`, `POST|DELETE /api/candidates/me/saved-jobs/{jobId}`
- Recommendations: `GET /api/candidates/me/recommendations`
- Interviews & Offers: `GET /api/candidates/me/interviews`, `GET /api/candidates/me/offers`, `PATCH /api/offers/{id}/accept|decline`

## Public Jobs & Reporting (`/api/jobs`, `/api/companies`)
- `GET /api/jobs`, `GET /api/jobs/{id}` (Published, `Normal` moderation, `Verified` company, non-expired only)
- `GET /api/companies/{id}`, `GET /api/companies/{id}/jobs`
- `POST /api/jobs/{id}/report` (`[Authorize]`, rate-limited)

## Applications & ATS (`/api/applications`, `/api/recruiter`)
- `POST /api/jobs/{jobId}/apply` (creates application or reapplies if `Withdrawn`)
- `GET /api/applications/me`, `GET /api/applications/{id}`, `GET /api/applications/{id}/history`
- `PATCH /api/applications/{id}/withdraw`, `POST /api/applications/{id}/reapply`
- Recruiter: `GET /api/recruiter/applications`, `GET /api/jobs/{jobId}/applicants`, `GET /api/recruiter/applications/{id}`, `PATCH /api/applications/{id}/status`, `GET /api/applications/{id}/resume/download|preview`, CRUD `/api/applications/{id}/notes`, `GET /api/recruiter/pipeline`

## Recruiter Company, Jobs, AI, Interviews, Offers & Analytics
- `GET|PUT /api/recruiters/me`, `GET /api/recruiter/dashboard`
- `POST /api/companies`, `GET|PUT /api/companies/me`
- `POST /api/jobs`, `PUT /api/jobs/{id}`, `PATCH /api/jobs/{id}/publish|close|archive`, `GET /api/recruiter/jobs`, `GET /api/recruiter/jobs/{id}`
- AI: `POST /api/resumes/{id}/parse`, `GET /api/resumes/{id}/status|parse-result`, `POST /api/resumes/{id}/approve-parsed-data`, `POST /api/ai/generate-job-description`, `POST /api/jobs/{id}/extract-requirements`, `POST /api/applications/{id}/match`, `POST /api/jobs/{id}/matching/run`, `GET /api/jobs/{id}/matching/results`, `GET /api/applications/{id}/match-details`
- Interviews & Offers: `POST /api/applications/{id}/interviews`, `GET /api/recruiter/interviews`, `GET|PUT /api/interviews/{id}`, `PATCH /api/interviews/{id}/cancel|complete|no-show`, `GET|POST /api/interviews/{id}/feedback`, `PUT /api/interviews/{id}/feedback/{feedbackId}`, `POST|GET /api/applications/{id}/offers`, `GET /api/offers/{id}`, `PATCH /api/offers/{id}/withdraw`, `PATCH /api/applications/{id}/confirm-hire`
- Analytics: `GET /api/recruiter/analytics`, `/applications-over-time`, `/funnel`, `/job-performance`

## Notifications (`/api/notifications`)
- `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all`

## Administration (`/api/admin`, `RequireAdmin` Policy)
- `GET /api/admin/dashboard`, `GET /api/admin/analytics`
- `GET /api/admin/users`, `GET /api/admin/users/{id}`, `PATCH /api/admin/users/{id}/status`
- `GET /api/admin/companies`, `GET /api/admin/companies/{id}`, `PATCH /api/admin/companies/{id}/verification`
- `GET /api/admin/jobs`, `GET /api/admin/jobs/{id}`, `PATCH /api/admin/jobs/{id}/moderation`
- `GET /api/admin/reports`, `GET /api/admin/reports/{id}`, `PATCH /api/admin/reports/{id}/status`
- `GET /api/admin/audit-logs`
- `GET /api/admin/ai/overview`, `GET /api/admin/ai/jobs`, `POST /api/admin/ai/jobs/{id}/retry`

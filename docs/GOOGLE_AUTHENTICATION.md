# TalentMatch — Google Authentication & Profile Avatar Architecture

## 1. Google Cloud OAuth Setup

TalentMatch uses **Google Identity Services (GIS)** popup ID-token authentication (`POST /api/auth/google`) with server-side JWT signature verification against Google's official JWKS endpoint (`https://www.googleapis.com/oauth2/v3/certs`).

- **Application type**: Web application OAuth 2.0 Client
- **Authorized JavaScript origins (local)**:
  - `http://localhost`
  - `http://localhost:5173`
- **Scopes**: Basic identity and profile only (`openid`, `email`, `profile` via GIS ID token)

## 2. Local Environment Configuration

### Backend (.NET User Secrets)

```powershell
dotnet user-secrets set "Authentication:Google:ClientId" "YOUR_GOOGLE_CLIENT_ID" --project backend/TalentMatch.API
```

### Frontend (`frontend/.env`)

```env
VITE_API_BASE_URL=http://localhost:5285
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
```

If `Authentication:Google:ClientId` or `VITE_GOOGLE_CLIENT_ID` is missing, Google Sign-In is gracefully disabled while email/password authentication continues working normally.

## 3. Authentication & Security Flow

1. Frontend requests a one-time server-bound nonce from `GET /api/auth/google/nonce` (stored in `IMemoryCache` and bound to an HttpOnly cookie `talentmatch_google_nonce`).
2. GIS returns a signed Google ID token containing the `nonce`, `sub`, `email`, `email_verified`, `name`, and `picture` claims.
3. Frontend submits `{ idToken, intent, role, nonce }` to `POST /api/auth/google`.
4. `GoogleTokenValidator` validates the RSA signature (via Google JWKS), issuer (`https://accounts.google.com` / `accounts.google.com`), audience (`ClientId`), expiration, and `email_verified == true`.
5. `AuthService` verifies the one-time nonce (constant-time comparison) and records `jti` until token expiry to prevent replay attacks.
6. TalentMatch issues its own JWT access token and HttpOnly refresh-token cookie (`talentmatch_refresh_token`).

## 4. Role & Account-Linking Rules

- **Candidate & Recruiter Registration**: Explicit `intent: "register"` creates the Identity user (without an artificial password), assigns only `Candidate` or `Recruiter`, creates `CandidateProfile` or `RecruiterProfile`, and links `AspNetUserLogins` (`LoginProvider = "Google"`, `ProviderKey = sub`).
- **Returning Users**: Sign in via `FindByLoginAsync("Google", sub)`, enforce `IsActive` and portal role compatibility, and refresh `GoogleAvatarUrl` without overwriting any custom uploaded photo.
- **Email Collision**: Matching email without an existing `"Google"` login returns `409 Conflict` rather than silently merging accounts. Users authenticate with their password and link Google in **Account Settings** (`POST /api/auth/google/link` with current password reauthentication).
- **Google-Only Users**: Can set a local password via `POST /api/auth/set-password` without a current password, and cannot disconnect their Google login (`POST /api/auth/google/disconnect`) until a password is set.
- **Administrator Restrictions**: Public Google registration and Google sign-in/linking are disabled for `Admin` accounts (`/admin/login` remains email/password only).

## 5. Profile Avatars & Storage

- **Priority**: Custom uploaded avatar (`/api/profile/avatar/{userId}`) → Google profile photo (`GoogleAvatarUrl`) → Name-based initials (`UserAvatar.tsx`).
- **Endpoints**:
  - `POST /api/profile/avatar` (JPEG, PNG, WebP up to 5 MB; magic-byte and dimension validation; stored in `App_Data/Avatars` with randomized GUID keys)
  - `DELETE /api/profile/avatar`
  - `PUT /api/profile/avatar-preference` (`Auto`, `Custom`, `Google`, `Initials`)
  - `GET /api/profile/avatar/{userId}`

## 6. Database Schema Changes

Migration: `20261228055843_GoogleAuthenticationAndUserAvatars` (adds `GoogleAvatarUrl`, `CustomAvatarStorageKey`, `AvatarPreference`, `AvatarUpdatedAt` to `AspNetUsers`, plus existing `AspNetUserLogins`).

```powershell
dotnet ef database update --project backend/TalentMatch.Infrastructure --startup-project backend/TalentMatch.API
```

## 7. Production HTTPS Notes

- Add production HTTPS origins to Google Cloud OAuth Authorized JavaScript origins and `Cors:AllowedOrigins`.
- Ensure HTTPS is enforced so `talentmatch_refresh_token` and `talentmatch_google_nonce` cookies are sent with `Secure = true` and `SameSite = Strict`.

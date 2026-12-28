export type UserRole = 'Candidate' | 'Recruiter' | 'Admin';
export type PublicRegistrationRole = 'Candidate' | 'Recruiter';
export type AvatarPreference = 'Auto' | 'Custom' | 'Google' | 'Initials';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  avatarUrl?: string | null;
  googleAvatarUrl?: string | null;
  hasCustomAvatar?: boolean;
  avatarPreference?: AvatarPreference;
  hasPassword?: boolean;
  googleConnected?: boolean;
  emailConfirmed?: boolean;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  user: User;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: PublicRegistrationRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface GoogleNonceResponse {
  nonce: string;
  isConfigured: boolean;
}

export interface GoogleAuthPayload {
  idToken: string;
  intent: 'login' | 'register';
  role?: PublicRegistrationRole;
  nonce?: string;
}

export interface LinkGooglePayload {
  idToken: string;
  nonce?: string;
  currentPassword?: string;
}

export interface SetPasswordPayload {
  newPassword: string;
  confirmNewPassword: string;
}

export interface ConnectedAccounts {
  googleConnected: boolean;
  googleEmail?: string | null;
  hasPassword: boolean;
  canDisconnectGoogle: boolean;
  avatarPreference: AvatarPreference;
  googleAvatarUrl?: string | null;
  hasCustomAvatar: boolean;
  avatarUrl?: string | null;
}

export interface ApiProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

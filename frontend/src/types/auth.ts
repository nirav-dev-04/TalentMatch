export type UserRole = 'Candidate' | 'Recruiter' | 'Admin';
export type PublicRegistrationRole = 'Candidate' | 'Recruiter';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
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

export interface ApiProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

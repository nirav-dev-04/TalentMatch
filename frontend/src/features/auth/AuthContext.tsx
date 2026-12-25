import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiClient, setAccessToken } from '../../services/api';
import type { AuthResponse, LoginPayload, RegisterPayload, User, UserRole } from '../../types/auth';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const VALID_ROLES: readonly UserRole[] = ['Candidate', 'Recruiter', 'Admin'];

export function isValidUserRole(role: string | undefined | null): role is UserRole {
  return Boolean(role && VALID_ROLES.includes(role as UserRole));
}

export function getDashboardPathForRole(role: UserRole | string | undefined | null): string {
  switch (role) {
    case 'Candidate':
      return '/candidate/dashboard';
    case 'Recruiter':
      return '/recruiter/dashboard';
    case 'Admin':
      return '/admin/dashboard';
    default:
      return '/';
  }
}

export function getLoginPathForRole(role: UserRole | undefined): string {
  switch (role) {
    case 'Candidate':
      return '/candidate/login';
    case 'Recruiter':
      return '/recruiter/login';
    case 'Admin':
      return '/admin/login';
    default:
      return '/login';
  }
}

export function isPermittedReturnUrl(path: string | undefined, role: UserRole): boolean {
  if (!path || !path.startsWith('/') || path.startsWith('//')) {
    return false;
  }
  if (role === 'Candidate') {
    return path.startsWith('/candidate/') || path.startsWith('/jobs');
  }
  if (role === 'Recruiter') {
    return path.startsWith('/recruiter/');
  }
  if (role === 'Admin') {
    return path.startsWith('/admin/');
  }
  return false;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const response = await apiClient.post<AuthResponse>('/api/auth/refresh', {});
        if (isMounted) {
          if (isValidUserRole(response.data.user?.role)) {
            setAccessToken(response.data.accessToken);
            setUser(response.data.user);
          } else {
            setAccessToken(null);
            setUser(null);
          }
        }
      } catch {
        if (isMounted) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const response = await apiClient.post<AuthResponse>('/api/auth/login', payload);
    if (!isValidUserRole(response.data.user?.role)) {
      setAccessToken(null);
      setUser(null);
      throw new Error('Unsupported user role returned by server.');
    }
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const response = await apiClient.post<AuthResponse>('/api/auth/register', payload);
    if (!isValidUserRole(response.data.user?.role)) {
      setAccessToken(null);
      setUser(null);
      throw new Error('Unsupported user role returned by server.');
    }
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/api/auth/logout', {});
    } catch {
      // Clear local session even if server logout call fails
    } finally {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        isInitializing: isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

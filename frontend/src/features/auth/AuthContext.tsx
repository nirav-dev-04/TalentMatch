import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiClient, setAccessToken } from '../../services/api';
import { authService } from '../../services/authService';
import type {
  AuthResponse,
  GoogleAuthPayload,
  LoginPayload,
  RegisterPayload,
  User,
  UserRole,
} from '../../types/auth';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  googleAuth: (payload: GoogleAuthPayload) => Promise<User>;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<User | null>;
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
  // Monotonically incremented on login/register/logout so stale async refresh responses
  // (e.g. StrictMode double-mount or an in-flight refresh during logout) cannot restore an old session.
  const sessionEpochRef = useRef(0);

  useEffect(() => {
    let isMounted = true;
    const epochAtStart = sessionEpochRef.current;

    async function restoreSession() {
      try {
        const response = await apiClient.post<AuthResponse>('/api/auth/refresh', {});
        if (!isMounted || sessionEpochRef.current !== epochAtStart) {
          return;
        }
        if (isValidUserRole(response.data.user?.role)) {
          setAccessToken(response.data.accessToken);
          setUser(response.data.user);
        } else {
          setAccessToken(null);
          setUser(null);
        }
      } catch {
        if (isMounted && sessionEpochRef.current === epochAtStart) {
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
    const epoch = ++sessionEpochRef.current;
    const response = await apiClient.post<AuthResponse>('/api/auth/login', payload);
    if (sessionEpochRef.current !== epoch) {
      throw new Error('Authentication was superseded by a newer session action.');
    }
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
    const epoch = ++sessionEpochRef.current;
    const response = await apiClient.post<AuthResponse>('/api/auth/register', payload);
    if (sessionEpochRef.current !== epoch) {
      throw new Error('Registration was superseded by a newer session action.');
    }
    if (!isValidUserRole(response.data.user?.role)) {
      setAccessToken(null);
      setUser(null);
      throw new Error('Unsupported user role returned by server.');
    }
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const googleAuth = useCallback(async (payload: GoogleAuthPayload): Promise<User> => {
    const epoch = ++sessionEpochRef.current;
    const data = await authService.googleAuth(payload);
    if (sessionEpochRef.current !== epoch) {
      throw new Error('Google authentication was superseded by a newer session action.');
    }
    if (!isValidUserRole(data.user?.role)) {
      setAccessToken(null);
      setUser(null);
      throw new Error('Unsupported user role returned by server.');
    }
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const updateUser = useCallback((nextUser: User) => {
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const response = await apiClient.get<User>('/api/auth/me');
      if (isValidUserRole(response.data?.role)) {
        setUser(response.data);
        return response.data;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    sessionEpochRef.current += 1;
    setAccessToken(null);
    setUser(null);
    await queryClient.cancelQueries();
    queryClient.clear();
    try {
      await apiClient.post('/api/auth/logout', {});
    } catch {
      // Local session & React Query cache are already cleared even if network logout fails.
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
        googleAuth,
        updateUser,
        refreshUser,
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

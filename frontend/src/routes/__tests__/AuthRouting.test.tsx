import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicHeader } from '../../components/PublicHeader';
import {
  AuthProvider,
  getDashboardPathForRole,
  isPermittedReturnUrl,
  isValidUserRole,
} from '../../features/auth/AuthContext';
import { LoginPage } from '../../pages/auth/LoginPage';
import { RegisterPage } from '../../pages/auth/RegisterPage';
import { AdminLoginPage } from '../../pages/auth/AdminLoginPage';
import { UnauthorizedPage } from '../../pages/UnauthorizedPage';
import { apiClient } from '../../services/api';
import { ProtectedRoute, RoleAuthRoute } from '../ProtectedRoute';

vi.mock('../../services/api', () => ({
  API_BASE_URL: 'http://localhost:5285',
  setAccessToken: vi.fn(),
  getAccessToken: vi.fn(() => null),
  extractApiErrorMessage: (_err: unknown, fallback: string) => fallback,
  apiClient: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockedPost = vi.mocked(apiClient.post);

function renderWithRoutes(initialEntries: string[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <PublicHeader />
                  <div>Public Homepage</div>
                </>
              }
            />
            <Route element={<RoleAuthRoute />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>
            <Route element={<RoleAuthRoute targetRole="Candidate" />}>
              <Route path="/candidate/login" element={<LoginPage requiredRole="Candidate" />} />
              <Route path="/candidate/register" element={<RegisterPage fixedRole="Candidate" />} />
            </Route>
            <Route element={<RoleAuthRoute targetRole="Recruiter" />}>
              <Route path="/recruiter/login" element={<LoginPage requiredRole="Recruiter" />} />
              <Route path="/recruiter/register" element={<RegisterPage fixedRole="Recruiter" />} />
            </Route>
            <Route element={<RoleAuthRoute targetRole="Admin" />}>
              <Route path="/admin/login" element={<AdminLoginPage />} />
            </Route>

            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            <Route element={<ProtectedRoute allowedRoles={['Candidate']} />}>
              <Route path="/candidate/dashboard" element={<div>Candidate Dashboard View</div>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['Recruiter']} />}>
              <Route path="/recruiter/dashboard" element={<div>Recruiter Dashboard View</div>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
              <Route path="/admin/dashboard" element={<div>Admin Dashboard View</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('Auth & Role-Based Routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Candidate Sign In (/candidate/login) and For Employers recruiter links on homepage when unauthenticated', async () => {
    mockedPost.mockRejectedValueOnce(new Error('401'));
    renderWithRoutes(['/']);

    await waitFor(() => {
      const signIn = screen.getByText('Candidate Sign In').closest('a');
      expect(signIn).toHaveAttribute('href', '/candidate/login');
      expect(screen.getByRole('button', { name: /For Employers/i })).toBeInTheDocument();
    });
    expect(screen.queryByText('Go to Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Sign In')).not.toBeInTheDocument();
  });

  it('removes login tabs and admin links from Candidate/Recruiter login and removes password strength box from registration', async () => {
    mockedPost.mockRejectedValueOnce(new Error('401'));
    renderWithRoutes(['/candidate/login']);

    await waitFor(() => {
      expect(screen.getByText('Candidate Sign In')).toBeInTheDocument();
    });
    expect(screen.queryByText('General')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Sign In')).not.toBeInTheDocument();
    expect(screen.getByText('Sign in as a recruiter').closest('a')).toHaveAttribute(
      'href',
      '/recruiter/login'
    );

    vi.clearAllMocks();
    mockedPost.mockRejectedValueOnce(new Error('401'));
    renderWithRoutes(['/candidate/register']);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Create Candidate Account' })).toBeInTheDocument();
    });
    expect(screen.queryByText('Password strength')).not.toBeInTheDocument();
    expect(
      screen.getByText('Use 8+ characters, including uppercase, lowercase, a number, and a special character.')
    ).toBeInTheDocument();
  });

  it('shows Admin Session menu (never generic Go to Dashboard) when Admin is signed in on homepage', async () => {
    mockedPost.mockResolvedValueOnce({
      data: {
        accessToken: 'tok',
        user: { id: '1', fullName: 'Admin User', email: 'admin@test.com', role: 'Admin' },
      },
    });
    renderWithRoutes(['/']);

    await waitFor(() => {
      expect(screen.getByText('Admin Session')).toBeInTheDocument();
    });
    expect(screen.queryByText('Go to Dashboard')).not.toBeInTheDocument();
  });

  it('prompts account switch (instead of redirecting to Admin Dashboard) when Admin opens Candidate Login', async () => {
    mockedPost.mockResolvedValueOnce({
      data: {
        accessToken: 'tok',
        user: { id: '1', fullName: 'Admin User', email: 'admin@test.com', role: 'Admin' },
      },
    });
    mockedPost.mockResolvedValueOnce({ data: undefined }); // logout

    renderWithRoutes(['/candidate/login']);

    await waitFor(() => {
      expect(screen.getByText('Switch to Candidate Portal?')).toBeInTheDocument();
    });
    expect(screen.queryByText('Admin Dashboard View')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sign Out & Continue/i }));

    await waitFor(() => {
      expect(screen.getByText('Candidate Sign In')).toBeInTheDocument();
    });
    expect(mockedPost).toHaveBeenCalledWith('/api/auth/logout', {});
  });

  it('prompts account switch when Admin opens Recruiter Login', async () => {
    mockedPost.mockResolvedValueOnce({
      data: {
        accessToken: 'tok',
        user: { id: '1', fullName: 'Admin User', email: 'admin@test.com', role: 'Admin' },
      },
    });

    renderWithRoutes(['/recruiter/login']);

    await waitFor(() => {
      expect(screen.getByText('Switch to Recruiter Portal?')).toBeInTheDocument();
    });
    expect(screen.queryByText('Admin Dashboard View')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated protected access to role-specific login and blocks cross-role access with /unauthorized', async () => {
    mockedPost.mockRejectedValueOnce(new Error('401'));
    renderWithRoutes(['/admin/dashboard']);

    await waitFor(() => {
      expect(screen.getByText('Administrator Sign In')).toBeInTheDocument();
    });

    vi.clearAllMocks();
    mockedPost.mockResolvedValueOnce({
      data: {
        accessToken: 'tok',
        user: { id: '2', fullName: 'Cand', email: 'c@test.com', role: 'Candidate' },
      },
    });
    renderWithRoutes(['/admin/dashboard']);

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });
  });

  it('never defaults unknown roles to Admin Dashboard and validates return URLs', () => {
    expect(isValidUserRole('Candidate')).toBe(true);
    expect(isValidUserRole('UnknownRole')).toBe(false);
    expect(getDashboardPathForRole('UnknownRole')).toBe('/');
    expect(isPermittedReturnUrl('/admin/dashboard', 'Candidate')).toBe(false);
    expect(isPermittedReturnUrl('//evil.com', 'Candidate')).toBe(false);
    expect(isPermittedReturnUrl('/jobs/123', 'Candidate')).toBe(true);
    expect(isPermittedReturnUrl('/recruiter/jobs', 'Recruiter')).toBe(true);
  });

  it('ignores stale in-flight refresh responses after logout', async () => {
    let resolveRefresh!: (val: unknown) => void;
    mockedPost.mockImplementationOnce(
      () =>
        new Promise((res) => {
          resolveRefresh = res;
        })
    );
    mockedPost.mockResolvedValueOnce({ data: undefined }); // logout

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/candidate/login']}>
            <Routes>
              <Route path="/candidate/login" element={<LoginPage requiredRole="Candidate" />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    // Even if refresh resolves late, AuthProvider sessionEpoch protects against stale overwrite
    resolveRefresh({
      data: {
        accessToken: 'stale-admin',
        user: { id: '1', fullName: 'Admin', email: 'a@test.com', role: 'Admin' },
      },
    });

    await waitFor(() => {
      expect(screen.getByText('Candidate Sign In')).toBeInTheDocument();
    });
  });
});

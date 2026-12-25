import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../ui/ToastContext';
import { ConfirmationDialog, SemanticStatusBadge } from '../ui/EmeraldPrimitives';
import { JobSearchPage } from '../../pages/jobs/JobSearchPage';
import { CandidateApplicationDetailsPage } from '../../pages/candidate/CandidateApplicationDetailsPage';
import { jobService } from '../../services/jobService';
import { applicationService } from '../../services/applicationService';
import { interviewService } from '../../services/interviewService';

vi.mock('../../features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', fullName: 'Test Candidate', email: 'cand@test.local', role: 'Candidate' },
    isAuthenticated: true,
    isInitializing: false,
  }),
}));

vi.mock('../../services/jobService', () => ({
  jobService: {
    searchPublicJobs: vi.fn(),
    saveJob: vi.fn(),
    removeSavedJob: vi.fn(),
  },
}));

vi.mock('../../services/applicationService', () => ({
  applicationService: {
    getCandidateApplicationById: vi.fn(),
    withdraw: vi.fn(),
    reapply: vi.fn(),
  },
}));

vi.mock('../../services/interviewService', () => ({
  interviewService: {
    getCandidateInterviews: vi.fn().mockResolvedValue([]),
    getCandidateOffers: vi.fn().mockResolvedValue([]),
  },
}));

function renderWithProviders(ui: React.ReactElement, initialPath = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('Phase 9.9 UI & Workflow Regression Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders semantic status badges cleanly for core recruitment statuses', () => {
    render(
      <div>
        <SemanticStatusBadge status="Applied" />
        <SemanticStatusBadge status="Shortlisted" />
        <SemanticStatusBadge status="Rejected" />
        <SemanticStatusBadge status="UnderReview" />
      </div>
    );
    expect(screen.getByText('Applied')).toBeInTheDocument();
    expect(screen.getByText('Shortlisted')).toBeInTheDocument();
    expect(screen.getByText('Rejected')).toBeInTheDocument();
    expect(screen.getByText('UnderReview')).toBeInTheDocument();
  });

  it('disables confirmation dialog actions while pending and invokes callbacks when idle', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(
      <ConfirmationDialog
        open
        title="Withdraw Application?"
        description="Confirm withdrawal."
        confirmLabel="Confirm Withdraw"
        loadingLabel="Withdrawing..."
        isPending={false}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Withdraw' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmationDialog
        open
        title="Withdraw Application?"
        description="Confirm withdrawal."
        confirmLabel="Confirm Withdraw"
        loadingLabel="Withdrawing..."
        isPending
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByRole('button', { name: 'Withdrawing...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('distinguishes API errors from genuine empty state and supports quick skill filter chips in JobSearchPage', async () => {
    const mockedSearch = vi.mocked(jobService.searchPublicJobs);
    mockedSearch.mockRejectedValueOnce(new Error('Network down'));

    renderWithProviders(<JobSearchPage isPublic />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load published jobs.')).toBeInTheDocument();
    });
    expect(screen.queryByText('No published jobs available')).not.toBeInTheDocument();

    // Retry returns genuine empty result
    mockedSearch.mockResolvedValueOnce({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    });
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('No published jobs available')).toBeInTheDocument();
    });

    // Click C# shortcut chip
    mockedSearch.mockResolvedValueOnce({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    });
    fireEvent.click(screen.getByRole('button', { name: 'C#' }));

    await waitFor(() => {
      expect(screen.getByText('Skills: C#')).toBeInTheDocument();
    });
  });

  it('shows Withdraw vs Reapply actions accurately in CandidateApplicationDetailsPage', async () => {
    const mockedGetApp = vi.mocked(applicationService.getCandidateApplicationById);
    mockedGetApp.mockResolvedValueOnce({
      id: 'app-1',
      jobId: 'job-1',
      jobTitle: 'Junior ASP.NET Core Developer',
      companyId: 'comp-1',
      companyName: 'TechNova',
      jobLocation: 'Gandhinagar',
      jobType: 'FullTime',
      workMode: 'OnSite',
      status: 'Withdrawn',
      appliedAt: '2026-12-24T10:00:00Z',
      updatedAt: '2026-12-24T11:00:00Z',
      resumeId: 'res-1',
      resumeFileName: 'resume.pdf',
      canWithdraw: false,
      canReapply: true,
      history: [],
    });

    vi.mocked(interviewService.getCandidateInterviews).mockResolvedValueOnce([]);
    vi.mocked(interviewService.getCandidateOffers).mockResolvedValueOnce([]);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/candidate/applications/app-1']}>
            <Routes>
              <Route path="/candidate/applications/:id" element={<CandidateApplicationDetailsPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Junior ASP.NET Core Developer')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Reapply for This Role/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Withdraw Application/i })).not.toBeInTheDocument();
  });
});

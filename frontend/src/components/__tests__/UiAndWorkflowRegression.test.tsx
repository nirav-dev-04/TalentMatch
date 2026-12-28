import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../ui/ToastContext';
import { ConfirmationDialog, SemanticStatusBadge } from '../ui/EmeraldPrimitives';
import { JobTitleAutocomplete } from '../jobs/JobTitleAutocomplete';
import { LocationAutocomplete } from '../jobs/LocationAutocomplete';
import { JobSearchPage } from '../../pages/jobs/JobSearchPage';
import { JobFiltersSidebar } from '../jobs/JobFiltersSidebar';
import { CandidateApplicationDetailsPage } from '../../pages/candidate/CandidateApplicationDetailsPage';
import { CandidateLayout } from '../../layouts/CandidateLayout';
import { RecruiterLayout } from '../../layouts/RecruiterLayout';
import AdminLayout from '../../layouts/AdminLayout';
import { UserAvatar } from '../profile/UserAvatar';
import { GoogleSignInButton } from '../auth/GoogleSignInButton';
import { LoginPage } from '../../pages/auth/LoginPage';
import { AdminLoginPage } from '../../pages/auth/AdminLoginPage';
import { ProblemsSolutionsSection } from '../home/ProblemsSolutionsSection';
import { ProductWorkflowSection } from '../home/ProductWorkflowSection';
import { MatchingEngineSection } from '../home/MatchingEngineSection';
import { HowItWorksSection } from '../home/HowItWorksSection';
import { calculateWeightedRelevance } from '../home/animations/AnimatedScoreBreakdown';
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
    getPublicJobSuggestions: vi.fn().mockResolvedValue({
      jobTitles: ['ASP.NET Core Developer', 'ASP.NET MVC Developer'],
      skills: ['ASP.NET Core'],
      companies: ['TechNova'],
      locations: ['Gandhinagar'],
    }),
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
    if (typeof globalThis.IntersectionObserver === 'undefined') {
      globalThis.IntersectionObserver = class IntersectionObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof IntersectionObserver;
    }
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

    // Expand Skills category first, then click C# shortcut chip in sidebar
    mockedSearch.mockResolvedValueOnce({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    });
    const skillsAccordion = screen.getByRole('button', { name: /^Skills/i });
    expect(skillsAccordion).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(skillsAccordion);
    expect(skillsAccordion).toHaveAttribute('aria-expanded', 'true');

    const csharpButtons = await screen.findAllByRole('button', { name: 'C#' });
    fireEvent.click(csharpButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Skills: C#')).toBeInTheDocument();
    });
  });

  it('supports keyboard-navigable job title autocomplete suggestions', async () => {
    const onChange = vi.fn();
    renderWithProviders(<JobTitleAutocomplete value="Asp" onChange={onChange} />);

    const input = screen.getByRole('combobox', { name: /Job title, skill, or keyword/i });
    fireEvent.focus(input);

    await waitFor(() => {
      expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    });

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith('ASP.NET Core Developer');
  });

  it('displays Indian cities including Gujarat & aliases in LocationAutocomplete', async () => {
    const onChange = vi.fn();
    const onSelectRemote = vi.fn();
    renderWithProviders(
      <LocationAutocomplete value="A" onChange={onChange} onSelectRemote={onSelectRemote} />
    );

    const input = screen.getByRole('combobox', { name: /City or location/i });
    fireEvent.focus(input);

    await waitFor(() => {
      const options = screen.getAllByRole('option');
      const labels = options.map((o) => o.textContent ?? '');
      expect(labels.some((l) => /Ahmedabad, Gujarat/i.test(l))).toBe(true);
      expect(labels.some((l) => /Amreli, Gujarat/i.test(l))).toBe(true);
      expect(labels.some((l) => /Ajmer, Rajasthan/i.test(l))).toBe(true);
    });

    const ahmedabadOpt = screen
      .getAllByRole('option')
      .find((o) => /Ahmedabad, Gujarat/i.test(o.textContent ?? ''));
    expect(ahmedabadOpt).toBeDefined();
    fireEvent.mouseDown(ahmedabadOpt!);
    expect(onChange).toHaveBeenCalledWith('Ahmedabad');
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

  it('animates ProblemsSolutionsSection blocks on hover, resets on leave, and renders no Pause/Replay buttons', () => {
    render(<ProblemsSolutionsSection />);

    expect(screen.getByText(/01 · Manual Resume Screening/i)).toBeInTheDocument();
    expect(screen.getByText(/02 · Irrelevant Job Applications/i)).toBeInTheDocument();
    expect(screen.getByText(/03 · Fragmented Recruitment Processes/i)).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /pause|replay|start animation/i })).not.toBeInTheDocument();

    const block1Heading = screen.getByText(/Turn unstructured PDFs into reviewable candidate profiles/i);
    const block1Container = block1Heading.closest('[tabindex="0"]');
    expect(block1Container).not.toBeNull();

    fireEvent.mouseEnter(block1Container!);
    expect(screen.getByText('C#')).toBeInTheDocument();
    expect(screen.getByText('ASP.NET Core')).toBeInTheDocument();

    fireEvent.mouseLeave(block1Container!);
    expect(block1Container).toBeInTheDocument();
  });

  it('animates ProductWorkflowSection blocks on hover, resets on leave, and renders no Pause/Replay buttons', () => {
    render(<ProductWorkflowSection />);

    expect(screen.getByText('Step 01')).toBeInTheDocument();
    expect(screen.getByText('Step 02')).toBeInTheDocument();
    expect(screen.getByText('Step 03')).toBeInTheDocument();
    expect(screen.getByText('Step 04')).toBeInTheDocument();
    expect(screen.getByText('Step 05')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /pause|replay|start animation/i })).not.toBeInTheDocument();

    const step1 = screen.getByLabelText(/Step 01: Upload and analyze a resume/i);
    fireEvent.mouseEnter(step1);
    expect(screen.getByText(/C# & ASP\.NET Core/i)).toBeInTheDocument();
    fireEvent.mouseLeave(step1);

    const step2 = screen.getByLabelText(/Step 02: Discover relevant opportunities/i);
    fireEvent.mouseEnter(step2);
    expect(screen.getByText(/Remote & Hybrid Roles/i)).toBeInTheDocument();
    fireEvent.mouseLeave(step2);
  });

  it('computes mathematically consistent weighted relevance and switches tabs in MatchingEngineSection', () => {
    expect(
      calculateWeightedRelevance([
        { label: 'Required Skills (60%)', weight: 0.6, score: 90 },
        { label: 'Relevant Experience (15%)', weight: 0.15, score: 80 },
        { label: 'Project & Work Evidence (15%)', weight: 0.15, score: 85 },
        { label: 'Preferred Skills (10%)', weight: 0.1, score: 65 },
      ])
    ).toBe(85.25);

    render(<MatchingEngineSection />);
    expect(screen.queryByRole('button', { name: /pause|replay|start animation/i })).not.toBeInTheDocument();
    expect(screen.getByText('Junior ASP.NET Core Developer')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Frontend Engineer' }));
    expect(screen.getByText('Frontend TypeScript Engineer')).toBeInTheDocument();
    expect(screen.getByText('TanStack Query')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Full-Stack Developer' }));
    expect(screen.getByText('Full-Stack Software Engineer')).toBeInTheDocument();
  });

  it('renders 6 stages in HowItWorksSection and updates shared stage preview on interaction', async () => {
    render(<HowItWorksSection />);
    expect(screen.queryByRole('button', { name: /pause|replay|start animation/i })).not.toBeInTheDocument();

    expect(screen.getAllByText(/Stage 01/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Stage 06/i)).toBeInTheDocument();

    const stage4Btn = screen.getByRole('button', { name: /Stage 04/i });
    fireEvent.click(stage4Btn);
    expect(await screen.findByText(/Deterministic Compatibility/i)).toBeInTheDocument();

    const stage6Btn = screen.getByRole('button', { name: /Stage 06/i });
    fireEvent.click(stage6Btn);
    expect(await screen.findByText(/Formal Offer Letter/i)).toBeInTheDocument();
  });

  it('starts all JobFiltersSidebar categories collapsed, preserves selections on collapse, and shows active count badges', async () => {
    const onToggleWorkMode = vi.fn();
    const onClearAll = vi.fn();

    render(
      <JobFiltersSidebar
        skillsInput="C#, React"
        onSkillsChange={vi.fn()}
        companyInput=""
        onCompanyChange={vi.fn()}
        selectedWorkModes={['Remote', 'Hybrid']}
        onToggleWorkMode={onToggleWorkMode}
        selectedJobTypes={[]}
        onToggleJobType={vi.fn()}
        selectedExperienceLevels={[]}
        onToggleExperienceLevel={vi.fn()}
        postedWithinDays={7}
        onPostedWithinDaysChange={vi.fn()}
        salaryPeriod=""
        onSalaryPeriodChange={vi.fn()}
        minSalaryInput=""
        onMinSalaryChange={vi.fn()}
        activeFilterCount={5}
        onClearAll={onClearAll}
      />
    );

    const categories = [
      'Work Mode',
      'Employment Type',
      'Experience Level',
      'Date Posted',
      'Skills',
      'Salary & Company',
    ];

    for (const cat of categories) {
      const btn = screen.getByRole('button', { name: new RegExp(`^${cat}`, 'i') });
      expect(btn).toHaveAttribute('aria-expanded', 'false');
    }

    // Subfilter inputs/checkboxes should not be visible while collapsed
    expect(screen.queryByRole('checkbox', { name: 'Remote' })).not.toBeInTheDocument();

    // Active count badges remain visible while collapsed
    expect(screen.getByLabelText('2 active in Work Mode')).toHaveTextContent('2');
    expect(screen.getByLabelText('2 active in Skills')).toHaveTextContent('2');
    expect(screen.getByLabelText('1 active in Date Posted')).toHaveTextContent('1');

    // Expand Work Mode and Employment Type simultaneously
    const workModeBtn = screen.getByRole('button', { name: /^Work Mode/i });
    const empTypeBtn = screen.getByRole('button', { name: /^Employment Type/i });
    fireEvent.click(workModeBtn);
    fireEvent.click(empTypeBtn);

    expect(workModeBtn).toHaveAttribute('aria-expanded', 'true');
    expect(empTypeBtn).toHaveAttribute('aria-expanded', 'true');

    const remoteCheckbox = await screen.findByRole('checkbox', { name: 'Remote' });
    expect(remoteCheckbox).toBeChecked();
    expect(await screen.findByRole('checkbox', { name: 'Full-time' })).not.toBeChecked();

    // Collapse Work Mode again -> preserves count badge and does not clear
    fireEvent.click(workModeBtn);
    expect(workModeBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('2 active in Work Mode')).toHaveTextContent('2');
    expect(onClearAll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Clear all/i }));
    expect(onClearAll).toHaveBeenCalledTimes(1);
  });

  it('relocates sidebar toggle to top header and persists per-role collapsed preference across Candidate, Recruiter, and Admin layouts', () => {
    window.localStorage.clear();

    const { unmount: unmountCandidate } = renderWithProviders(<CandidateLayout />, '/candidate/dashboard');
    const candToggle = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(candToggle.closest('header')).not.toBeNull();
    expect(candToggle.closest('aside')).toBeNull();
    expect(screen.getAllByRole('link', { name: /Find Jobs/i }).length).toBeGreaterThan(0);

    fireEvent.click(candToggle);
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(window.localStorage.getItem('talentmatch_sidebar_collapsed_candidate')).toBe('true');
    unmountCandidate();

    // Re-mount CandidateLayout -> restores persisted collapsed state
    const { unmount: unmountCandidate2 } = renderWithProviders(<CandidateLayout />, '/candidate/jobs');
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    unmountCandidate2();

    // RecruiterLayout has independent preference (defaults to expanded)
    const { unmount: unmountRecruiter } = renderWithProviders(<RecruiterLayout />, '/recruiter/dashboard');
    const recToggle = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(recToggle.closest('header')).not.toBeNull();
    fireEvent.click(recToggle);
    expect(window.localStorage.getItem('talentmatch_sidebar_collapsed_recruiter')).toBe('true');
    unmountRecruiter();

    // AdminLayout has independent preference (defaults to expanded)
    renderWithProviders(<AdminLayout />, '/admin/dashboard');
    const adminToggle = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(adminToggle.closest('header')).not.toBeNull();
    fireEvent.click(adminToggle);
    expect(window.localStorage.getItem('talentmatch_sidebar_collapsed_admin')).toBe('true');
  });

  it('renders UserAvatar with image, initials fallback on error, and graceful unconfigured GoogleSignInButton', () => {
    const { rerender } = render(
      <UserAvatar name="Aarav Shah" avatarUrl="https://lh3.googleusercontent.com/photo.jpg" size="md" />
    );
    const img = screen.getByAltText("Aarav Shah's profile photo");
    expect(img).toHaveAttribute('src', 'https://lh3.googleusercontent.com/photo.jpg');

    // Broken image falls back to initials
    fireEvent.error(img);
    expect(screen.getByText('AS')).toBeInTheDocument();

    rerender(<UserAvatar name="Priya Mehta" avatarUrl={null} size="sm" />);
    expect(screen.getByText('PM')).toBeInTheDocument();

    // GoogleSignInButton gracefully disables when VITE_GOOGLE_CLIENT_ID is unset
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    render(<GoogleSignInButton onCredential={vi.fn()} />);
    expect(screen.getByLabelText('Google sign-in unavailable')).toBeInTheDocument();
    vi.unstubAllEnvs();
  });

  it('includes Google sign-in section on Candidate/Recruiter LoginPage and excludes it from AdminLoginPage', () => {
    const { unmount } = renderWithProviders(<LoginPage requiredRole="Candidate" />, '/candidate/login');
    expect(screen.getByText('or continue with email')).toBeInTheDocument();
    unmount();

    renderWithProviders(<AdminLoginPage />, '/admin/login');
    expect(screen.queryByText('or continue with email')).not.toBeInTheDocument();
  });
});

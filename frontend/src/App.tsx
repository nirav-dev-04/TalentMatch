import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthLoader } from './components/auth/AuthLoader';
import { ToastProvider } from './components/ui/ToastContext';
import { AuthProvider } from './features/auth/AuthContext';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ProtectedRoute, RoleAuthRoute, RoleGuard } from './routes/ProtectedRoute';

// Route-level code splitting for authentication, job discovery, and role portals
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/auth/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

const JobSearchPage = lazy(() =>
  import('./pages/jobs/JobSearchPage').then((m) => ({ default: m.JobSearchPage }))
);
const JobDetailsPage = lazy(() =>
  import('./pages/jobs/JobDetailsPage').then((m) => ({ default: m.JobDetailsPage }))
);
const SavedJobsPage = lazy(() =>
  import('./pages/jobs/SavedJobsPage').then((m) => ({ default: m.SavedJobsPage }))
);
const AccountSettingsPage = lazy(() => import('./pages/AccountSettingsPage'));

// Candidate Portal
const CandidateLayout = lazy(() =>
  import('./layouts/CandidateLayout').then((m) => ({ default: m.CandidateLayout }))
);
const CandidateDashboardPage = lazy(() =>
  import('./pages/candidate/CandidateDashboardPage').then((m) => ({
    default: m.CandidateDashboardPage,
  }))
);
const CandidateApplicationsPage = lazy(() =>
  import('./pages/candidate/CandidateApplicationsPage').then((m) => ({
    default: m.CandidateApplicationsPage,
  }))
);
const CandidateApplicationDetailsPage = lazy(() =>
  import('./pages/candidate/CandidateApplicationDetailsPage').then((m) => ({
    default: m.CandidateApplicationDetailsPage,
  }))
);
const CandidateProfilePage = lazy(() =>
  import('./pages/candidate/CandidateProfilePage').then((m) => ({
    default: m.CandidateProfilePage,
  }))
);
const CandidateResumesPage = lazy(() =>
  import('./pages/candidate/CandidateResumesPage').then((m) => ({
    default: m.CandidateResumesPage,
  }))
);
const CandidateMatchesPage = lazy(() =>
  import('./pages/candidate/CandidateMatchesPage').then((m) => ({
    default: m.CandidateMatchesPage,
  }))
);
const CandidateInterviewsPage = lazy(() =>
  import('./pages/candidate/CandidateInterviewsPage').then((m) => ({
    default: m.CandidateInterviewsPage,
  }))
);
const CandidateOffersPage = lazy(() =>
  import('./pages/candidate/CandidateOffersPage').then((m) => ({
    default: m.CandidateOffersPage,
  }))
);

// Recruiter Portal
const RecruiterLayout = lazy(() =>
  import('./layouts/RecruiterLayout').then((m) => ({ default: m.RecruiterLayout }))
);
const RecruiterDashboardPage = lazy(() =>
  import('./pages/recruiter/RecruiterDashboardPage').then((m) => ({
    default: m.RecruiterDashboardPage,
  }))
);
const RecruiterCompanyPage = lazy(() =>
  import('./pages/recruiter/RecruiterCompanyPage').then((m) => ({
    default: m.RecruiterCompanyPage,
  }))
);
const RecruiterJobsPage = lazy(() =>
  import('./pages/recruiter/RecruiterJobsPage').then((m) => ({ default: m.RecruiterJobsPage }))
);
const RecruiterJobWizardPage = lazy(() =>
  import('./pages/recruiter/RecruiterJobWizardPage').then((m) => ({
    default: m.RecruiterJobWizardPage,
  }))
);
const RecruiterJobDetailsPage = lazy(() =>
  import('./pages/recruiter/RecruiterJobDetailsPage').then((m) => ({
    default: m.RecruiterJobDetailsPage,
  }))
);
const RecruiterJobMatchingPage = lazy(() =>
  import('./pages/recruiter/RecruiterJobMatchingPage').then((m) => ({
    default: m.RecruiterJobMatchingPage,
  }))
);
const RecruiterApplicantsPage = lazy(() =>
  import('./pages/recruiter/RecruiterApplicantsPage').then((m) => ({
    default: m.RecruiterApplicantsPage,
  }))
);
const RecruiterApplicationDetailsPage = lazy(() =>
  import('./pages/recruiter/RecruiterApplicationDetailsPage').then((m) => ({
    default: m.RecruiterApplicationDetailsPage,
  }))
);
const RecruiterPipelinePage = lazy(() =>
  import('./pages/recruiter/RecruiterPipelinePage').then((m) => ({
    default: m.RecruiterPipelinePage,
  }))
);
const RecruiterInterviewsPage = lazy(() =>
  import('./pages/recruiter/RecruiterInterviewsPage').then((m) => ({
    default: m.RecruiterInterviewsPage,
  }))
);
const RecruiterAnalyticsPage = lazy(() => import('./pages/recruiter/RecruiterAnalyticsPage'));

// Admin Portal
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminCompaniesPage = lazy(() => import('./pages/admin/AdminCompaniesPage'));
const AdminJobsPage = lazy(() => import('./pages/admin/AdminJobsPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminAiPage = lazy(() => import('./pages/admin/AdminAiPage'));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function DocumentTitleUpdater() {
  const { pathname } = useLocation();
  useEffect(() => {
    let title = 'TalentMatch — AI-Powered Recruitment & Applicant Tracking';
    if (pathname === '/jobs' || pathname.startsWith('/candidate/jobs')) title = 'Find Jobs | TalentMatch';
    else if (pathname.startsWith('/jobs/')) title = 'Job Details | TalentMatch';
    else if (pathname === '/candidate/login') title = 'Candidate Sign In | TalentMatch';
    else if (pathname === '/candidate/register') title = 'Create Candidate Account | TalentMatch';
    else if (pathname === '/recruiter/login') title = 'Recruiter Sign In | TalentMatch';
    else if (pathname === '/recruiter/register') title = 'Create Recruiter Account | TalentMatch';
    else if (pathname === '/admin/login') title = 'Administrator Sign In | TalentMatch';
    else if (pathname.startsWith('/candidate/dashboard')) title = 'Candidate Dashboard | TalentMatch';
    else if (pathname.startsWith('/candidate/')) title = 'Candidate Portal | TalentMatch';
    else if (pathname.startsWith('/recruiter/dashboard')) title = 'Recruiter Dashboard | TalentMatch';
    else if (pathname.startsWith('/recruiter/')) title = 'Recruiter Portal | TalentMatch';
    else if (pathname.startsWith('/admin/dashboard')) title = 'Admin Dashboard | TalentMatch';
    else if (pathname.startsWith('/admin/')) title = 'Admin Console | TalentMatch';
    document.title = title;
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <DocumentTitleUpdater />
              <Suspense fallback={<AuthLoader label="Loading workspace..." />}>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/jobs" element={<JobSearchPage isPublic />} />
                  <Route path="/jobs/:id" element={<JobDetailsPage isPublic />} />
                </Route>

                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                <Route path="/login" element={<Navigate to="/candidate/login" replace />} />
                <Route path="/register" element={<Navigate to="/candidate/register" replace />} />

                <Route element={<RoleAuthRoute />}>
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                </Route>

                <Route element={<RoleAuthRoute targetRole="Candidate" />}>
                  <Route path="/candidate/login" element={<LoginPage requiredRole="Candidate" />} />
                  <Route
                    path="/candidate/register"
                    element={<RegisterPage fixedRole="Candidate" />}
                  />
                </Route>

                <Route element={<RoleAuthRoute targetRole="Recruiter" />}>
                  <Route path="/recruiter/login" element={<LoginPage requiredRole="Recruiter" />} />
                  <Route
                    path="/recruiter/register"
                    element={<RegisterPage fixedRole="Recruiter" />}
                  />
                </Route>

                <Route element={<RoleAuthRoute targetRole="Admin" />}>
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['Candidate']} />}>
                  <Route element={<RoleGuard allowedRoles={['Candidate']} />}>
                    <Route path="/candidate" element={<CandidateLayout />}>
                      <Route index element={<Navigate to="/candidate/dashboard" replace />} />
                      <Route path="dashboard" element={<CandidateDashboardPage />} />
                      <Route path="jobs" element={<JobSearchPage />} />
                      <Route path="jobs/:id" element={<JobDetailsPage />} />
                      <Route path="saved-jobs" element={<SavedJobsPage />} />
                      <Route path="applications" element={<CandidateApplicationsPage />} />
                      <Route path="applications/:id" element={<CandidateApplicationDetailsPage />} />
                      <Route path="profile" element={<CandidateProfilePage />} />
                      <Route path="resumes" element={<CandidateResumesPage />} />
                      <Route path="matches" element={<CandidateMatchesPage />} />
                      <Route path="ai-matches" element={<CandidateMatchesPage />} />
                      <Route path="interviews" element={<CandidateInterviewsPage />} />
                      <Route path="offers" element={<CandidateOffersPage />} />
                      <Route path="settings" element={<AccountSettingsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['Recruiter']} />}>
                  <Route element={<RoleGuard allowedRoles={['Recruiter']} />}>
                    <Route path="/recruiter" element={<RecruiterLayout />}>
                      <Route index element={<Navigate to="/recruiter/dashboard" replace />} />
                      <Route path="dashboard" element={<RecruiterDashboardPage />} />
                      <Route path="company" element={<RecruiterCompanyPage />} />
                      <Route path="jobs" element={<RecruiterJobsPage />} />
                      <Route path="jobs/create" element={<RecruiterJobWizardPage />} />
                      <Route path="jobs/:id/edit" element={<RecruiterJobWizardPage />} />
                      <Route path="jobs/:id/applicants" element={<RecruiterApplicantsPage />} />
                      <Route path="jobs/:id/matching" element={<RecruiterJobMatchingPage />} />
                      <Route path="jobs/:id" element={<RecruiterJobDetailsPage />} />
                      <Route path="applicants" element={<RecruiterApplicantsPage />} />
                      <Route path="applications/:id" element={<RecruiterApplicationDetailsPage />} />
                      <Route path="pipeline" element={<RecruiterPipelinePage />} />
                      <Route path="interviews" element={<RecruiterInterviewsPage />} />
                      <Route
                        path="candidates"
                        element={<Navigate to="/recruiter/applicants" replace />}
                      />
                      <Route path="ai-matching" element={<RecruiterJobMatchingPage />} />
                      <Route path="analytics" element={<RecruiterAnalyticsPage />} />
                      <Route path="settings" element={<AccountSettingsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                  <Route element={<RoleGuard allowedRoles={['Admin']} />}>
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="dashboard" element={<AdminDashboardPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route path="companies" element={<AdminCompaniesPage />} />
                      <Route path="jobs" element={<AdminJobsPage />} />
                      <Route path="reports" element={<AdminReportsPage />} />
                      <Route path="analytics" element={<AdminAnalyticsPage />} />
                      <Route path="ai" element={<AdminAiPage />} />
                      <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                      <Route path="settings" element={<AccountSettingsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;

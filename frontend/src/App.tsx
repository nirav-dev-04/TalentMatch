import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui/ToastContext';
import { AuthProvider } from './features/auth/AuthContext';
import { CandidateLayout } from './layouts/CandidateLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { RecruiterLayout } from './layouts/RecruiterLayout';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { CandidateApplicationDetailsPage } from './pages/candidate/CandidateApplicationDetailsPage';
import { CandidateApplicationsPage } from './pages/candidate/CandidateApplicationsPage';
import { CandidateDashboardPage } from './pages/candidate/CandidateDashboardPage';
import { CandidateInterviewsPage } from './pages/candidate/CandidateInterviewsPage';
import { CandidateMatchesPage } from './pages/candidate/CandidateMatchesPage';
import { CandidateOffersPage } from './pages/candidate/CandidateOffersPage';
import { CandidateProfilePage } from './pages/candidate/CandidateProfilePage';
import { CandidateResumesPage } from './pages/candidate/CandidateResumesPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import AdminLayout from './layouts/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminAiPage from './pages/admin/AdminAiPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';
import RecruiterAnalyticsPage from './pages/recruiter/RecruiterAnalyticsPage';
import { JobDetailsPage } from './pages/jobs/JobDetailsPage';
import { JobSearchPage } from './pages/jobs/JobSearchPage';
import { SavedJobsPage } from './pages/jobs/SavedJobsPage';
import { RecruiterApplicantsPage } from './pages/recruiter/RecruiterApplicantsPage';
import { RecruiterApplicationDetailsPage } from './pages/recruiter/RecruiterApplicationDetailsPage';
import { RecruiterCompanyPage } from './pages/recruiter/RecruiterCompanyPage';
import { RecruiterDashboardPage } from './pages/recruiter/RecruiterDashboardPage';
import { RecruiterInterviewsPage } from './pages/recruiter/RecruiterInterviewsPage';
import { RecruiterJobDetailsPage } from './pages/recruiter/RecruiterJobDetailsPage';
import { RecruiterJobsPage } from './pages/recruiter/RecruiterJobsPage';
import { RecruiterJobMatchingPage } from './pages/recruiter/RecruiterJobMatchingPage';
import { RecruiterJobWizardPage } from './pages/recruiter/RecruiterJobWizardPage';
import { RecruiterPipelinePage } from './pages/recruiter/RecruiterPipelinePage';
import { ProtectedRoute, RoleAuthRoute, RoleGuard } from './routes/ProtectedRoute';

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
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
              <Route path="/candidate/register" element={<RegisterPage fixedRole="Candidate" />} />
            </Route>

            <Route element={<RoleAuthRoute targetRole="Recruiter" />}>
              <Route path="/recruiter/login" element={<LoginPage requiredRole="Recruiter" />} />
              <Route path="/recruiter/register" element={<RegisterPage fixedRole="Recruiter" />} />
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
                  <Route path="candidates" element={<Navigate to="/recruiter/applicants" replace />} />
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
        </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;

import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Archive,
  Briefcase,
  Building2,
  CheckCircle2,
  FileEdit,
  Loader2,
  Plus,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';

export function RecruiterDashboardPage() {
  const { user } = useAuth();

  const { data: dashboard, isLoading, isError, error } = useQuery({
    queryKey: ['recruiter-dashboard'],
    queryFn: recruiterService.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  if (isError || !dashboard) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 flex items-start gap-3 text-sm text-[#DC2626]">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{extractApiErrorMessage(error, 'Failed to load recruiter dashboard.')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">
            Welcome, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your company profile and job postings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/recruiter/jobs"
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#111827]"
          >
            Manage Jobs
          </Link>
          {dashboard.hasCompany && (
            <Link
              to="/recruiter/jobs/create"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Create Job
            </Link>
          )}
        </div>
      </div>

      {!dashboard.hasCompany ? (
        <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#4F46E5]/10 text-[#4F46E5] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#111827]">Complete Company Onboarding</h2>
              <p className="text-sm text-slate-600">
                Create your company profile before drafting or publishing job postings. New companies start with Pending verification status.
              </p>
            </div>
          </div>
          <Link
            to="/recruiter/company"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
          >
            <Building2 className="w-4 h-4" />
            Set Up Company Profile
          </Link>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Company Verification Status</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                dashboard.companyVerificationStatus === 'Verified'
                  ? 'bg-emerald-100 text-emerald-800'
                  : dashboard.companyVerificationStatus === 'Pending'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {dashboard.companyVerificationStatus}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Total Jobs" value={dashboard.totalJobs} icon={Briefcase} />
            <StatCard label="Draft Jobs" value={dashboard.draftJobs} icon={FileEdit} />
            <StatCard label="Published Jobs" value={dashboard.publishedJobs} icon={CheckCircle2} />
            <StatCard label="Closed Jobs" value={dashboard.closedJobs} icon={XCircle} />
            <StatCard label="Archived Jobs" value={dashboard.archivedJobs} icon={Archive} />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111827]">Applicant Overview</h2>
              <Link to="/recruiter/applicants" className="text-xs font-medium text-[#4F46E5] hover:underline">
                View All Applicants
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-lg font-semibold text-[#111827]">{dashboard.totalApplicants}</p>
                <p className="text-xs text-slate-500">Total Applicants</p>
              </div>
              <div className="p-3 rounded-xl bg-[#4F46E5]/5 border border-[#4F46E5]/20">
                <p className="text-lg font-semibold text-[#4F46E5]">{dashboard.newApplications}</p>
                <p className="text-xs text-slate-600">New (Applied)</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-lg font-semibold text-amber-800">{dashboard.underReviewApplications}</p>
                <p className="text-xs text-amber-700">Under Review</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-lg font-semibold text-emerald-800">{dashboard.shortlistedApplications}</p>
                <p className="text-xs text-emerald-700">Shortlisted</p>
              </div>
              <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                <p className="text-lg font-semibold text-[#DC2626]">{dashboard.rejectedApplications}</p>
                <p className="text-xs text-red-700">Rejected</p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="text-lg font-semibold text-[#4F46E5]">{dashboard.upcomingInterviews ?? 0}</p>
                <p className="text-xs text-[#4F46E5]">Upcoming Int.</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-lg font-semibold text-[#111827]">{dashboard.completedInterviews ?? 0}</p>
                <p className="text-xs text-slate-500">Completed Int.</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-lg font-semibold text-emerald-800">{dashboard.offersIssued ?? 0}</p>
                <p className="text-xs text-emerald-700">Offers Issued</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-100 border border-emerald-300">
                <p className="text-lg font-semibold text-emerald-900">{dashboard.hiredCandidates ?? 0}</p>
                <p className="text-xs text-emerald-900">Hired</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2">Recent Applications</h3>
                {!dashboard.recentApplications || dashboard.recentApplications.length === 0 ? (
                  <p className="text-sm text-slate-500">No applications received yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-200 text-sm">
                    {dashboard.recentApplications.map((a) => (
                      <li key={a.id} className="py-2 flex items-center justify-between">
                        <div>
                          <Link to={`/recruiter/applications/${a.id}`} className="font-medium text-[#111827] hover:text-[#4F46E5]">
                            {a.candidateName}
                          </Link>
                          <p className="text-xs text-slate-500">{a.jobTitle}</p>
                        </div>
                        <span className="text-xs font-medium text-slate-600">{a.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2">Job-wise Applicants</h3>
                {!dashboard.jobApplicantCounts || dashboard.jobApplicantCounts.length === 0 ? (
                  <p className="text-sm text-slate-500">No jobs created yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-200 text-sm">
                    {dashboard.jobApplicantCounts.map((j) => (
                      <li key={j.jobId} className="py-2 flex items-center justify-between">
                        <Link to={`/recruiter/jobs/${j.jobId}/applicants`} className="font-medium text-[#111827] hover:text-[#4F46E5]">
                          {j.jobTitle}
                        </Link>
                        <span className="text-xs font-semibold text-slate-700">{j.applicantCount}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className="h-8 w-8 rounded-lg bg-[#4F46E5]/10 text-[#4F46E5] flex items-center justify-center">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-semibold text-[#111827]">{value}</p>
    </div>
  );
}

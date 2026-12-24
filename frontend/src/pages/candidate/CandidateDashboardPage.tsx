import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Award,
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  Loader2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { candidateService } from '../../services/candidateService';
import { StatusBadge } from './CandidateApplicationsPage';

export function CandidateDashboardPage() {
  const { user } = useAuth();

  const {
    data: profile,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['candidate-profile'],
    queryFn: candidateService.getMyProfile,
  });

  const { data: appSummary } = useQuery({
    queryKey: ['candidate-dashboard-summary'],
    queryFn: applicationService.getCandidateDashboardSummary,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 flex items-start gap-3 text-sm text-[#DC2626]">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
        <span>{extractApiErrorMessage(error, 'Failed to load candidate dashboard.')}</span>
      </div>
    );
  }

  const activeResume = profile.resumes.find((r) => r.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">
            Welcome back, {user?.fullName ?? profile.fullName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {profile.professionalHeadline || 'Complete your profile and upload a resume to get started.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/candidate/profile"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#111827]"
          >
            <UserCheck className="w-4 h-4 text-[#4F46E5]" />
            Complete Profile
          </Link>
          <Link
            to="/candidate/resumes"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            Upload Resume
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          label="Profile Completion"
          value={`${profile.completion.percentage}%`}
          sub={`${profile.completion.completedSections.length} of 6 sections`}
          icon={UserCheck}
        />
        <SummaryCard
          label="Active Resume"
          value={activeResume ? 'Uploaded' : 'None'}
          sub={activeResume ? activeResume.originalFileName : 'Upload a PDF resume'}
          icon={FileText}
        />
        <SummaryCard
          label="Technical Skills"
          value={`${profile.skills.length}`}
          sub="Verified on profile"
          icon={Award}
        />
        <SummaryCard
          label="Education & Experience"
          value={`${profile.educations.length} / ${profile.experiences.length}`}
          sub={`${profile.projects.length} project(s) listed`}
          icon={GraduationCap}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#111827]">Profile Completion</h2>
            <span className="text-sm font-semibold text-[#4F46E5]">
              {profile.completion.percentage}%
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
              style={{ width: `${profile.completion.percentage}%` }}
            />
          </div>

          {profile.completion.missingSections.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Missing Sections
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {profile.completion.missingSections.map((section) => (
                  <div
                    key={section}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {section}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-[#10B981] font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Your candidate profile is 100% complete.
            </div>
          )}

          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-2.5">
              Skills Summary
            </p>
            {profile.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="px-2.5 py-1 rounded-lg bg-[#4F46E5]/10 text-[#4F46E5] text-xs font-medium"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No skills added yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Active Resume Status</h2>
          {activeResume ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="text-sm font-medium text-[#111827] truncate">
                  {activeResume.originalFileName}
                </p>
                <p className="text-xs text-slate-500">
                  Uploaded {new Date(activeResume.uploadedAt).toLocaleDateString()} ·{' '}
                  {(activeResume.fileSize / 1024).toFixed(1)} KB
                </p>
                <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-slate-200 text-slate-700">
                  Parsing: {activeResume.parsingStatus}
                </span>
              </div>
              <Link
                to="/candidate/resumes"
                className="block text-center w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-[#111827]"
              >
                Manage Resumes
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-500">
                You haven&apos;t uploaded a resume yet. Upload a PDF resume (max 5 MB) to complete your profile.
              </p>
              <Link
                to="/candidate/resumes"
                className="block text-center w-full py-2 px-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
              >
                Upload PDF Resume
              </Link>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                Education entries
              </span>
              <span className="font-semibold">{profile.educations.length}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                Experience entries
              </span>
              <span className="font-semibold">{profile.experiences.length}</span>
            </div>
          </div>
        </div>
      </div>

      {appSummary && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#111827]">Application Activity</h2>
            <Link to="/candidate/applications" className="text-xs font-medium text-[#4F46E5] hover:underline">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-lg font-semibold text-[#111827]">{appSummary.totalApplications}</p>
              <p className="text-xs text-slate-500">Total Applied</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <p className="text-lg font-semibold text-amber-800">{appSummary.underReviewApplications}</p>
              <p className="text-xs text-amber-700">Under Review</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-lg font-semibold text-emerald-800">{appSummary.shortlistedApplications}</p>
              <p className="text-xs text-emerald-700">Shortlisted</p>
            </div>
            <div className="p-3 rounded-xl bg-red-50 border border-red-200">
              <p className="text-lg font-semibold text-[#DC2626]">{appSummary.rejectedApplications}</p>
              <p className="text-xs text-red-700">Rejected</p>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
              <p className="text-lg font-semibold text-[#4F46E5]">{appSummary.upcomingInterviews ?? 0}</p>
              <p className="text-xs text-[#4F46E5]">Upcoming Int.</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-lg font-semibold text-[#111827]">{appSummary.completedInterviews ?? 0}</p>
              <p className="text-xs text-slate-500">Completed Int.</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-lg font-semibold text-emerald-800">{appSummary.receivedOffers ?? 0}</p>
              <p className="text-xs text-emerald-700">Offers</p>
            </div>
          </div>

          {appSummary.recentApplications.length > 0 && (
            <ul className="divide-y divide-slate-200">
              {appSummary.recentApplications.map((a) => (
                <li key={a.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <Link to={`/candidate/applications/${a.id}`} className="font-medium text-[#111827] hover:text-[#4F46E5]">
                      {a.jobTitle}
                    </Link>
                    <p className="text-xs text-slate-500">{a.companyName}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub: string;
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
      <p className="text-xl font-semibold text-[#111827] truncate">{value}</p>
      <p className="text-xs text-slate-500 truncate">{sub}</p>
    </div>
  );
}

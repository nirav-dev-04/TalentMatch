import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  Search,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  ProgressRing,
  SemanticStatusBadge,
  SkillTag,
  StatCard,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { useAuth } from '../../features/auth/AuthContext';
import { aiService } from '../../services/aiService';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { candidateService } from '../../services/candidateService';
import { interviewService } from '../../services/interviewService';
import { jobService } from '../../services/jobService';

export function CandidateDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['candidate-profile'],
    queryFn: candidateService.getMyProfile,
  });

  const { data: appSummary } = useQuery({
    queryKey: ['candidate-dashboard-summary'],
    queryFn: applicationService.getCandidateDashboardSummary,
  });

  const { data: savedJobs = [] } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: jobService.getSavedJobs,
  });

  const { data: interviews = [] } = useQuery({
    queryKey: ['candidate-interviews'],
    queryFn: interviewService.getCandidateInterviews,
  });

  const { data: recommendations } = useQuery({
    queryKey: ['candidate-recommendations-dashboard'],
    queryFn: () => aiService.getRecommendations({ page: 1, pageSize: 3 }),
  });

  const { data: notifications } = useQuery({
    queryKey: ['notifications-dashboard'],
    queryFn: () => interviewService.getNotifications(false, 1, 5),
  });

  const saveMutation = useMutation({
    mutationFn: (jobId: string) => jobService.saveJob(jobId),
    onSuccess: () => {
      showToast('Job saved to your bookmarks.');
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Unable to save job.'), 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-3xl border border-[#DDE7E1] bg-white" />
        <StatGridSkeleton />
        <CardListSkeleton count={2} />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <ErrorState
        message={extractApiErrorMessage(error, 'Failed to load candidate dashboard.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const now = new Date();
  const upcomingInterviews = interviews.filter(
    (i) => i.status === 'Scheduled' && new Date(i.scheduledEndAt) >= now
  );
  const activeResume = profile.resumes.find((r) => r.isActive);
  const savedIds = new Set(savedJobs.map((s) => s.jobId));

  return (
    <div className="space-y-7">
      {/* 1. Career Command Center Banner */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-2xl border border-[#102C24] bg-[#102C24] p-6 text-white shadow-sm sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#0D8A62]/20 blur-3xl" />
        <div className="relative grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#D2AF70]">
              <Sparkles className="h-3.5 w-3.5" />
              Career Command Center
            </span>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome back, {user?.fullName ?? profile.fullName}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              {profile.professionalHeadline ||
                'Complete your profile and upload a PDF resume to unlock AI-assisted extraction and job compatibility insights.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/candidate/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#075E46] transition-colors hover:bg-[#E8F4EE]"
              >
                <Search className="h-4 w-4" />
                Find Jobs
              </Link>
              <Link
                to="/candidate/matches"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <Sparkles className="h-4 w-4 text-[#D2AF70]" />
                View AI Matches
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D2AF70]">
                    Profile Strength
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-white tabular-nums">
                    {profile.completion.percentage}%
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {profile.completion.completedSections.length} of 6 sections ready
                  </p>
                </div>
                <Link
                  to="/candidate/profile"
                  className="rounded-xl bg-[#0D8A62] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#075E46]"
                >
                  {profile.completion.percentage < 100 ? 'Complete' : 'Edit Profile'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 2. Key Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Applications"
          value={appSummary?.totalApplications ?? 0}
          sub={`${appSummary?.underReviewApplications ?? 0} under review · ${appSummary?.shortlistedApplications ?? 0} shortlisted`}
          icon={Briefcase}
          to="/candidate/applications"
          delay={0}
        />
        <StatCard
          label="Saved Jobs"
          value={savedJobs.length}
          sub="Bookmarked opportunities"
          icon={Bookmark}
          to="/candidate/saved-jobs"
          delay={0.05}
        />
        <StatCard
          label="Upcoming Interviews"
          value={upcomingInterviews.length}
          sub={upcomingInterviews[0] ? `Next: ${new Date(upcomingInterviews[0].scheduledStartAt).toLocaleDateString()}` : 'No scheduled interviews'}
          icon={Calendar}
          to="/candidate/interviews"
          delay={0.1}
        />
        <StatCard
          label="AI Job Matches"
          value={recommendations?.totalCount ?? 0}
          sub="Based on your profile"
          icon={Sparkles}
          to="/candidate/matches"
          delay={0.15}
        />
      </section>

      {/* 3. Profile Completion + Active Resume */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-heading text-base font-bold text-[#172B24]">Profile Completion</h2>
              <p className="text-xs text-[#64746C]">
                {profile.completion.completedSections.length} of 6 sections completed
              </p>
            </div>
            <ProgressRing percentage={profile.completion.percentage} size={58} strokeWidth={5} />
          </div>

          {profile.completion.missingSections.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                Missing Sections
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {profile.completion.missingSections.map((section) => (
                  <Link
                    key={section}
                    to="/candidate/profile"
                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-[#D97706] hover:bg-amber-100/60"
                  >
                    <span className="flex items-center gap-2">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {section}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-[#E8F4EE] px-4 py-2.5 text-sm font-medium text-[#075E46]">
              <CheckCircle2 className="h-4 w-4 text-[#0D8A62]" />
              Your candidate profile is 100% complete.
            </div>
          )}

          <div className="border-t border-[#DDE7E1] pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                Skills Summary ({profile.skills.length})
              </p>
              <Link to="/candidate/profile" className="text-xs font-semibold text-[#075E46] hover:underline">
                Edit Skills
              </Link>
            </div>
            {profile.skills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((skill) => (
                  <SkillTag key={skill.id} label={skill.name} variant="matched" />
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#64746C]">No skills added yet.</p>
            )}
          </div>
        </div>

        {/* Active Resume Card */}
        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#DDE7E1] bg-white p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#172B24]">Active Resume</h2>
              <FileText className="h-4 w-4 text-[#075E46]" />
            </div>

            {activeResume ? (
              <div className="space-y-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-4">
                <p className="truncate text-sm font-semibold text-[#172B24]">
                  {activeResume.originalFileName}
                </p>
                <p className="text-xs text-[#64746C]">
                  Uploaded {new Date(activeResume.uploadedAt).toLocaleDateString()} ·{' '}
                  {(activeResume.fileSize / 1024).toFixed(1)} KB
                </p>
                <SemanticStatusBadge status={activeResume.parsingStatus} />
              </div>
            ) : (
              <p className="text-sm text-[#64746C]">
                Upload a text-readable PDF resume (max 5 MB) to apply for jobs and run AI parsing.
              </p>
            )}
          </div>

          <Link
            to="/candidate/resumes"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
          >
            {activeResume ? <UserCheck className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            {activeResume ? 'Manage Resumes' : 'Upload PDF Resume'}
          </Link>
        </div>
      </div>

      {/* 4. Recommended Jobs */}
      <section className="rounded-2xl border border-[#DDE7E1] bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-[#172B24]">Recommended Jobs</h2>
            <p className="text-xs text-[#64746C]">Matched against your approved profile and skills</p>
          </div>
          <Link to="/candidate/jobs" className="text-xs font-semibold text-[#075E46] hover:underline">
            View All Jobs
          </Link>
        </div>

        {!recommendations || recommendations.items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Sparkles}
              title="No job recommendations yet"
              description="Add skills or projects to your profile to discover compatible roles."
              action={
                <Link
                  to="/candidate/jobs"
                  className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                >
                  Browse All Jobs
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {recommendations.items.map((rec) => (
              <div
                key={rec.jobId}
                className="flex flex-col justify-between rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 transition-colors hover:border-[#0D8A62]"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/candidate/jobs/${rec.jobId}`}
                      className="font-heading text-sm font-bold text-[#172B24] hover:text-[#075E46]"
                    >
                      {rec.title}
                    </Link>
                    {rec.relevanceScore !== null && rec.relevanceScore !== undefined && (
                      <span className="shrink-0 rounded-full bg-[#E8F4EE] px-2 py-0.5 text-[11px] font-bold text-[#075E46]">
                        {rec.relevanceScore}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64746C]">
                    {rec.companyName} · <MapPin className="inline h-3 w-3" /> {rec.location}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {rec.matchingSkills.slice(0, 3).map((s) => (
                      <SkillTag key={s} label={s} variant="matched" />
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[#DDE7E1]">
                  <button
                    type="button"
                    disabled={savedIds.has(rec.jobId) || saveMutation.isPending}
                    onClick={() => saveMutation.mutate(rec.jobId)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#64746C] hover:text-[#075E46] disabled:opacity-50 cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {savedIds.has(rec.jobId) ? 'Saved' : 'Save'}
                  </button>
                  <Link
                    to={`/candidate/jobs/${rec.jobId}`}
                    className="text-xs font-semibold text-[#075E46] hover:underline"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Recent Applications, Upcoming Interviews & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Applications */}
        <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#172B24]">Recent Applications</h2>
            <Link to="/candidate/applications" className="text-xs font-semibold text-[#075E46] hover:underline">
              View All
            </Link>
          </div>
          {!appSummary || appSummary.recentApplications.length === 0 ? (
            <p className="mt-4 text-sm text-[#64746C]">No applications submitted yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#DDE7E1]/60">
              {appSummary.recentApplications.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      to={`/candidate/applications/${a.id}`}
                      className="block truncate text-sm font-semibold text-[#172B24] hover:text-[#075E46]"
                    >
                      {a.jobTitle}
                    </Link>
                    <p className="truncate text-xs text-[#64746C]">
                      {a.companyName} · {new Date(a.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <SemanticStatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming Interviews */}
        <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#172B24]">Upcoming Interviews</h2>
            <Link to="/candidate/interviews" className="text-xs font-semibold text-[#075E46] hover:underline">
              View All
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <p className="mt-4 text-sm text-[#64746C]">No upcoming interviews scheduled.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcomingInterviews.slice(0, 3).map((i) => (
                <li key={i.id} className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3">
                  <p className="text-sm font-semibold text-[#172B24]">{i.jobTitle}</p>
                  <p className="text-xs text-[#64746C]">
                    {i.companyName} · {i.roundName} ({i.interviewType})
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#075E46]">
                    {new Date(i.scheduledStartAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Notifications */}
        <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#172B24]">Recent Notifications</h2>
            <Bell className="h-4 w-4 text-[#075E46]" />
          </div>
          {!notifications || notifications.items.length === 0 ? (
            <p className="mt-4 text-sm text-[#64746C]">No notifications yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#DDE7E1]/60">
              {notifications.items.slice(0, 4).map((n) => (
                <li key={n.id} className="py-2.5">
                  <p className="text-xs font-semibold text-[#172B24]">{n.title}</p>
                  <p className="mt-0.5 text-xs text-[#64746C] line-clamp-2">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

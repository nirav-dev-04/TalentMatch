import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Kanban,
  MapPin,
  Plus,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { interviewService } from '../../services/interviewService';
import { recruiterAnalyticsService } from '../../services/phase8Service';
import { recruiterService } from '../../services/recruiterService';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  SemanticStatusBadge,
  StatCard,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

type DateRangeOption = '30' | '90' | 'all';

function getStartDateIso(range: DateRangeOption): string | undefined {
  if (range === 'all') return undefined;
  const days = range === '30' ? 30 : 90;
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function RecruiterDashboardPage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [dateRange, setDateRange] = useState<DateRangeOption>('30');

  const startDate = getStartDateIso(dateRange);

  const dashboardQuery = useQuery({
    queryKey: ['recruiter-dashboard'],
    queryFn: recruiterService.getDashboard,
  });

  const companyQuery = useQuery({
    queryKey: ['recruiter-company'],
    queryFn: recruiterService.getMyCompany,
    enabled: Boolean(dashboardQuery.data?.hasCompany),
    retry: false,
  });

  const jobsQuery = useQuery({
    queryKey: ['recruiter-dashboard-jobs'],
    queryFn: () => recruiterService.getRecruiterJobs({ page: 1, pageSize: 5 }),
    enabled: Boolean(dashboardQuery.data?.hasCompany),
  });

  const interviewsQuery = useQuery({
    queryKey: ['recruiter-dashboard-interviews'],
    queryFn: () => interviewService.getRecruiterInterviews({ upcomingOnly: true, page: 1, pageSize: 5 }),
    enabled: Boolean(dashboardQuery.data?.hasCompany),
  });

  const activityQuery = useQuery({
    queryKey: ['recruiter-dashboard-activity', dateRange],
    queryFn: () =>
      recruiterAnalyticsService.getApplicationsOverTime({
        startDate,
        groupBy: dateRange === '90' || dateRange === 'all' ? 'Week' : 'Day',
      }),
    enabled: Boolean(dashboardQuery.data?.hasCompany),
  });

  const funnelQuery = useQuery({
    queryKey: ['recruiter-dashboard-funnel', dateRange],
    queryFn: () => recruiterAnalyticsService.getFunnel({ startDate }),
    enabled: Boolean(dashboardQuery.data?.hasCompany),
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-44 rounded-2xl bg-white border border-[#DDE7E1] animate-pulse" />
        <StatGridSkeleton />
        <CardListSkeleton count={3} />
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <ErrorState
        message={extractApiErrorMessage(dashboardQuery.error, 'Failed to load recruiter dashboard.')}
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const dashboard = dashboardQuery.data;
  const company = companyQuery.data;

  const funnelData = funnelQuery.data?.stages
    ? funnelQuery.data.stages.map((s) => ({ stage: s.stage, count: s.historicalCount }))
    : [];

  const applicantCountMap = new Map(
    (dashboard.jobApplicantCounts ?? []).map((j) => [j.jobId, j.applicantCount])
  );

  return (
    <div className="space-y-6">
      {/* Section A: Executive Hiring Command Banner */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="relative overflow-hidden rounded-2xl border border-[#102C24] bg-[#102C24] p-6 text-white shadow-sm sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#0D8A62]/20 blur-3xl" />
        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#D2AF70]">
              <Sparkles className="h-3.5 w-3.5" />
              {company?.name ? company.name : 'Recruiter Workspace'}
            </div>

            <div>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Welcome back, {user?.fullName?.split(' ')[0] || 'Recruiter'}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-300">
                {dashboard.hasCompany
                  ? `You have ${dashboard.publishedJobs} published opening${dashboard.publishedJobs === 1 ? '' : 's'} and ${dashboard.newApplications} new application${dashboard.newApplications === 1 ? '' : 's'} awaiting review.`
                  : 'Complete your company profile to start posting jobs, running AI candidate matching, and scheduling interviews.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {dashboard.hasCompany ? (
                <>
                  <Link
                    to="/recruiter/jobs/create"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#075E46] transition-colors hover:bg-[#E8F4EE]"
                  >
                    <Plus className="h-4 w-4" />
                    Create Job
                  </Link>
                  <Link
                    to="/recruiter/pipeline"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    <Kanban className="h-4 w-4 text-[#D2AF70]" />
                    View Hiring Pipeline
                  </Link>
                </>
              ) : (
                <Link
                  to="/recruiter/company"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#075E46] transition-colors hover:bg-[#E8F4EE]"
                >
                  <Building2 className="h-4 w-4" />
                  Set Up Company Profile
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Published Jobs
                </span>
                <span className="mt-1 block font-heading text-2xl font-extrabold text-white tabular-nums">
                  {dashboard.publishedJobs}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  New Applicants
                </span>
                <span className="mt-1 block font-heading text-2xl font-extrabold text-[#D2AF70] tabular-nums">
                  {dashboard.newApplications}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Shortlisted
                </span>
                <span className="mt-1 block font-heading text-xl font-bold text-white tabular-nums">
                  {dashboard.shortlistedApplications ?? 0}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Total Applicants
                </span>
                <span className="mt-1 block font-heading text-xl font-bold text-white tabular-nums">
                  {dashboard.totalApplicants ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Onboarding Prompt if no company */}
      {!dashboard.hasCompany ? (
        <div className="rounded-2xl border border-[#0D8A62]/30 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-heading text-base font-bold text-[#172B24]">
                Complete Company Onboarding
              </h2>
              <p className="text-sm text-[#64746C]">
                Create your company profile before drafting or publishing job postings. New companies start with Pending verification status until an administrator verifies them.
              </p>
            </div>
          </div>
          <Link
            to="/recruiter/company"
            className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62]"
          >
            <Building2 className="h-4 w-4" />
            Create Company Profile
          </Link>
        </div>
      ) : (
        <>
          {/* Section B: Company Verification Status */}
          <div
            className={`rounded-2xl border p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
              dashboard.companyVerificationStatus === 'Verified'
                ? 'border-[#0D8A62]/30 bg-[#E8F4EE]/60'
                : dashboard.companyVerificationStatus === 'Pending'
                  ? 'border-amber-200 bg-amber-50/70'
                  : 'border-red-200 bg-red-50/70'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3">
              {dashboard.companyVerificationStatus === 'Verified' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#075E46]" />
              ) : dashboard.companyVerificationStatus === 'Pending' ? (
                <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706]" />
              ) : (
                <ShieldAlert className="h-5 w-5 shrink-0 text-[#DC2626]" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#172B24]">
                    Company Verification Status:
                  </span>
                  <SemanticStatusBadge status={dashboard.companyVerificationStatus ?? 'Pending'} />
                </div>
                <p className="text-xs text-[#64746C] mt-0.5">
                  {dashboard.companyVerificationStatus === 'Verified'
                    ? 'Your company is verified. Published jobs are visible to candidates.'
                    : dashboard.companyVerificationStatus === 'Pending'
                      ? 'You can prepare draft jobs now, but your postings will not appear publicly until an administrator verifies your company.'
                      : 'Job publication and hiring actions are restricted. Review your Company Profile for details.'}
                </p>
              </div>
            </div>
            <Link
              to="/recruiter/company"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075E46] hover:underline shrink-0"
            >
              Company Profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Section C: Primary KPIs (4-col) + Secondary Outcomes (3-col) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Active Jobs"
              value={dashboard.publishedJobs}
              sub={`${dashboard.draftJobs} draft · ${dashboard.totalJobs} total`}
              icon={Briefcase}
              to="/recruiter/jobs"
              delay={0}
            />
            <StatCard
              label="Total Applicants"
              value={dashboard.totalApplicants}
              sub={`${dashboard.newApplications} new awaiting review`}
              icon={Users}
              to="/recruiter/applicants"
              delay={0.04}
            />
            <StatCard
              label="Shortlisted"
              value={dashboard.shortlistedApplications}
              sub={`${dashboard.underReviewApplications} under review`}
              icon={UserCheck}
              to="/recruiter/pipeline"
              delay={0.08}
            />
            <StatCard
              label="Upcoming Interviews"
              value={dashboard.upcomingInterviews ?? 0}
              sub={`${dashboard.completedInterviews ?? 0} completed`}
              icon={Calendar}
              to="/recruiter/interviews"
              delay={0.12}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="New Applications"
              value={dashboard.newApplications}
              sub="Ready for initial screening"
              icon={Clock}
              to="/recruiter/applicants"
              delay={0.16}
            />
            <StatCard
              label="Offers Extended"
              value={dashboard.offersIssued ?? 0}
              sub="Pending or accepted offers"
              icon={Award}
              to="/recruiter/pipeline"
              delay={0.2}
            />
            <StatCard
              label="Candidates Hired"
              value={dashboard.hiredCandidates ?? 0}
              sub="Confirmed placements"
              icon={CheckCircle2}
              to="/recruiter/analytics"
              delay={0.24}
            />
          </div>

          {/* Section D & E: Application Activity & Hiring Funnel */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Application Activity */}
            <div className="lg:col-span-7 rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-bold text-[#172B24]">
                    Application Activity
                  </h2>
                  <p className="text-xs text-[#64746C]">
                    Incoming applications across your company postings
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-1 text-xs font-medium">
                  {(
                    [
                      { id: '30', label: '30d' },
                      { id: '90', label: '90d' },
                      { id: 'all', label: 'All' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDateRange(opt.id)}
                      className={`rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                        dateRange === opt.id
                          ? 'bg-white text-[#075E46] shadow-xs font-semibold'
                          : 'text-[#64746C] hover:text-[#172B24]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {activityQuery.isLoading ? (
                <div className="h-60 rounded-xl bg-[#F5F8F6] animate-pulse" />
              ) : activityQuery.isError ? (
                <ErrorState
                  message={extractApiErrorMessage(activityQuery.error, 'Could not load application activity.')}
                  onRetry={() => activityQuery.refetch()}
                />
              ) : !activityQuery.data || activityQuery.data.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No application activity yet"
                  description="Once candidates apply to your published jobs, daily and weekly trends will appear here."
                />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activityQuery.data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="emeraldActivity" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#075E46" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#075E46" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64746C' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          borderColor: '#DDE7E1',
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Applications"
                        stroke="#075E46"
                        strokeWidth={2}
                        fill="url(#emeraldActivity)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Hiring Funnel */}
            <div className="lg:col-span-5 rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-base font-bold text-[#172B24]">
                    Hiring Funnel
                  </h2>
                  <p className="text-xs text-[#64746C]">
                    Historical progression across recruitment stages
                  </p>
                </div>
                <Link
                  to="/recruiter/analytics"
                  className="text-xs font-semibold text-[#075E46] hover:underline"
                >
                  Full Analytics
                </Link>
              </div>

              {funnelQuery.isLoading ? (
                <div className="h-60 rounded-xl bg-[#F5F8F6] animate-pulse" />
              ) : funnelQuery.isError ? (
                <ErrorState
                  message={extractApiErrorMessage(funnelQuery.error, 'Could not load hiring funnel.')}
                  onRetry={() => funnelQuery.refetch()}
                />
              ) : funnelData.every((d) => d.count === 0) ? (
                <EmptyState
                  icon={Kanban}
                  title="No funnel activity yet"
                  description="Stage progression counts appear as applicants move through your pipeline."
                />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={funnelData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                      <YAxis
                        type="category"
                        dataKey="stage"
                        width={76}
                        tick={{ fontSize: 11, fill: '#172B24' }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          borderColor: '#DDE7E1',
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Candidates"
                        fill="#0D8A62"
                        radius={[0, 6, 6, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Section F, G, H: Active Jobs, Upcoming Interviews & Recent Applications */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Active & Recent Jobs */}
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Recent Jobs</h2>
                <Link to="/recruiter/jobs" className="text-xs font-semibold text-[#075E46] hover:underline">
                  Manage All
                </Link>
              </div>

              {jobsQuery.isLoading ? (
                <CardListSkeleton count={3} />
              ) : jobsQuery.isError ? (
                <ErrorState
                  message={extractApiErrorMessage(jobsQuery.error, 'Could not load jobs.')}
                  onRetry={() => jobsQuery.refetch()}
                />
              ) : !jobsQuery.data?.items || jobsQuery.data.items.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No jobs created"
                  description="Create your first job posting to start receiving applications."
                  action={
                    <Link
                      to="/recruiter/jobs/create"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Create Job
                    </Link>
                  }
                />
              ) : (
                <ul className="space-y-3">
                  {jobsQuery.data.items.map((job) => (
                    <li
                      key={job.id}
                      className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/50 p-3.5 transition-colors hover:border-[#0D8A62]/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/recruiter/jobs/${job.id}`}
                            className="block truncate text-sm font-semibold text-[#172B24] hover:text-[#075E46]"
                          >
                            {job.title}
                          </Link>
                          <p className="text-xs text-[#64746C] truncate">
                            {job.department || 'General'} · {applicantCountMap.get(job.id) ?? 0} applicant
                            {(applicantCountMap.get(job.id) ?? 0) === 1 ? '' : 's'}
                          </p>
                        </div>
                        <SemanticStatusBadge status={job.status} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-xs text-[#64746C]">
                        <span>
                          {job.applicationDeadline
                            ? `Due ${new Date(job.applicationDeadline).toLocaleDateString()}`
                            : 'No deadline'}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <Link
                            to={`/recruiter/jobs/${job.id}/applicants`}
                            className="font-semibold text-[#075E46] hover:underline"
                          >
                            Applicants
                          </Link>
                          <Link
                            to={`/recruiter/jobs/${job.id}`}
                            className="font-medium text-[#172B24] hover:text-[#075E46]"
                          >
                            Manage
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Upcoming Interviews */}
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Upcoming Interviews
                </h2>
                <Link
                  to="/recruiter/interviews"
                  className="text-xs font-semibold text-[#075E46] hover:underline"
                >
                  View Schedule
                </Link>
              </div>

              {interviewsQuery.isLoading ? (
                <CardListSkeleton count={3} />
              ) : interviewsQuery.isError ? (
                <ErrorState
                  message={extractApiErrorMessage(interviewsQuery.error, 'Could not load interviews.')}
                  onRetry={() => interviewsQuery.refetch()}
                />
              ) : !interviewsQuery.data?.items || interviewsQuery.data.items.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No upcoming interviews"
                  description="Shortlist candidates and schedule interviews from their application details."
                  action={
                    <Link
                      to="/recruiter/applicants"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:border-[#0D8A62] hover:text-[#075E46]"
                    >
                      View Candidates
                    </Link>
                  }
                />
              ) : (
                <ul className="space-y-3">
                  {interviewsQuery.data.items.map((interview) => (
                    <li
                      key={interview.id}
                      className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/50 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            to={`/recruiter/applications/${interview.applicationId}`}
                            className="block truncate text-sm font-semibold text-[#172B24] hover:text-[#075E46]"
                          >
                            {interview.candidateName}
                          </Link>
                          <p className="text-xs text-[#64746C] truncate">
                            {interview.jobTitle} · Round {interview.roundNumber}: {interview.roundName}
                          </p>
                        </div>
                        <SemanticStatusBadge status={interview.status} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64746C]">
                        <span className="inline-flex items-center gap-1">
                          {interview.interviewType === 'Online' ? (
                            <Video className="h-3.5 w-3.5 text-[#075E46]" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 text-[#075E46]" />
                          )}
                          {new Date(interview.scheduledStartAt).toLocaleString()}
                        </span>
                        <Link
                          to={`/recruiter/applications/${interview.applicationId}`}
                          className="font-semibold text-[#075E46] hover:underline"
                        >
                          Details
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Applications */}
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Recent Applications
                </h2>
                <Link
                  to="/recruiter/applicants"
                  className="text-xs font-semibold text-[#075E46] hover:underline"
                >
                  All Applicants
                </Link>
              </div>

              {!dashboard.recentApplications || dashboard.recentApplications.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No applications yet"
                  description="Recent candidate submissions will appear here as soon as applicants apply."
                />
              ) : (
                <ul className="space-y-3">
                  {dashboard.recentApplications.map((app) => (
                    <li
                      key={app.id}
                      className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/50 p-3.5 flex items-center justify-between gap-3 transition-colors hover:border-[#0D8A62]/50"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/recruiter/applications/${app.id}`}
                          className="block truncate text-sm font-semibold text-[#172B24] hover:text-[#075E46]"
                        >
                          {app.candidateName}
                        </Link>
                        <p className="truncate text-xs text-[#64746C]">{app.jobTitle}</p>
                        <p className="text-[11px] text-[#64746C] mt-0.5">
                          Applied {new Date(app.appliedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <SemanticStatusBadge status={app.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

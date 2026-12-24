import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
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
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterAnalyticsService } from '../../services/phase8Service';
import { recruiterService } from '../../services/recruiterService';
import type { AnalyticsGroupBy } from '../../types/phase8';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  StatCard,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

export default function RecruiterAnalyticsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [jobId, setJobId] = useState('');
  const [groupBy, setGroupBy] = useState<AnalyticsGroupBy>('Day');

  const queryParams = {
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    jobId: jobId || undefined,
  };

  const { data: jobsData } = useQuery({
    queryKey: ['recruiter-jobs-filter'],
    queryFn: () => recruiterService.getRecruiterJobs({ page: 1, pageSize: 100 }),
  });

  const {
    data: overview,
    isLoading: overviewLoading,
    isError: overviewIsError,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['recruiter-analytics-overview', queryParams],
    queryFn: () => recruiterAnalyticsService.getOverview(queryParams),
  });

  const { data: overTime, isLoading: overTimeLoading } = useQuery({
    queryKey: ['recruiter-analytics-over-time', queryParams, groupBy],
    queryFn: () => recruiterAnalyticsService.getApplicationsOverTime({ ...queryParams, groupBy }),
  });

  const { data: funnel, isLoading: funnelLoading } = useQuery({
    queryKey: ['recruiter-analytics-funnel', queryParams],
    queryFn: () => recruiterAnalyticsService.getFunnel(queryParams),
  });

  const { data: jobPerf, isLoading: perfLoading } = useQuery({
    queryKey: ['recruiter-analytics-job-perf', startDate, endDate],
    queryFn: () =>
      recruiterAnalyticsService.getJobPerformance({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
  });

  const jobs = jobsData?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment Analytics"
        description="Real-time company hiring metrics, historical stage conversions, and AI match score coverage."
      />

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">Job Filter</label>
          <select
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
          >
            <option value="">All Company Jobs</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">Group Trend By</label>
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as AnalyticsGroupBy)}
            className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
          >
            <option value="Day">Day</option>
            <option value="Week">Week</option>
            <option value="Month">Month</option>
          </select>
        </div>
      </div>

      {overviewLoading ? (
        <StatGridSkeleton />
      ) : overviewIsError || !overview ? (
        <ErrorState
          message={extractApiErrorMessage(overviewError, 'Failed to load recruitment analytics.')}
          onRetry={() => refetchOverview()}
        />
      ) : (
        <>
          {/* Primary KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Jobs"
              value={overview.totalJobs}
              sub={`Active: ${overview.activeJobs} · Draft: ${overview.draftJobs} · Closed: ${overview.closedJobs}`}
              icon={Briefcase}
            />
            <StatCard
              label="Total Applicants"
              value={overview.totalApplicants}
              sub={`Shortlisted: ${overview.shortlistedCount}`}
              icon={Users}
            />
            <StatCard
              label="Interview Completion"
              value={
                overview.interviewCompletionRatePercent !== null
                  ? `${overview.interviewCompletionRatePercent}%`
                  : 'Unavailable'
              }
              sub={`Scheduled: ${overview.scheduledInterviewsCount} · Completed: ${overview.completedInterviewsCount}`}
              icon={CheckCircle2}
            />
            <StatCard
              label="Offer Acceptance"
              value={
                overview.offerAcceptanceRatePercent !== null
                  ? `${overview.offerAcceptanceRatePercent}%`
                  : 'Unavailable'
              }
              sub={`Issued: ${overview.offersIssuedCount} · Accepted: ${overview.acceptedOffersCount} · Hired: ${overview.hiredCount}`}
              icon={BarChart3}
            />
          </div>

          {/* Time Metrics & AI Coverage */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                <Clock className="h-4 w-4 text-[#075E46]" />
                Avg. Time to Shortlist
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-[#172B24]">
                {overview.averageTimeToShortlistDays !== null
                  ? `${overview.averageTimeToShortlistDays} days`
                  : 'Insufficient data'}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                <Clock className="h-4 w-4 text-[#0D8A62]" />
                Avg. Time to Hire
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-[#172B24]">
                {overview.averageTimeToHireDays !== null
                  ? `${overview.averageTimeToHireDays} days`
                  : 'Insufficient data'}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                <Sparkles className="h-4 w-4 text-[#075E46]" />
                AI Score Coverage
              </div>
              <p className="mt-2 font-heading text-2xl font-extrabold text-[#172B24]">
                {overview.scoredApplicationsCount} scored
              </p>
              <p className="mt-1 text-xs text-[#64746C]">
                Excluded (missing or stale): {overview.excludedMissingOrStaleScoreCount}
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Applications Over Time */}
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm">
              <h2 className="font-heading text-base font-bold text-[#172B24]">
                Applications Over Time
              </h2>
              <div className="mt-4 h-64">
                {overTimeLoading ? (
                  <div className="h-full rounded-xl bg-[#F5F8F6] animate-pulse" />
                ) : !overTime || overTime.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No application trend data"
                    description="No applications recorded in the selected date range."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overTime} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="emeraldAnalytics" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#075E46" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#075E46" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64746C' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                      <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="Applications"
                        stroke="#075E46"
                        strokeWidth={2}
                        fill="url(#emeraldAnalytics)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Historical Funnel vs Current */}
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm">
              <h2 className="font-heading text-base font-bold text-[#172B24]">
                Recruitment Funnel
              </h2>
              <p className="text-xs text-[#64746C]">
                Historical counts reflect all applications that reached each stage; current counts reflect active status.
              </p>
              <div className="mt-4 h-64">
                {funnelLoading ? (
                  <div className="h-full rounded-xl bg-[#F5F8F6] animate-pulse" />
                ) : !funnel || funnel.stages.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No funnel data yet"
                    description="Funnel metrics appear as candidates move through stages."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnel.stages}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                      <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64746C' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                      <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                      <Bar
                        dataKey="historicalCount"
                        name="Historical Reached"
                        fill="#075E46"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="currentCount"
                        name="Currently In Stage"
                        fill="#0D8A62"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Job-Wise Performance Table */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              Job-Wise Performance
            </h2>
            {perfLoading ? (
              <div className="mt-4 h-32 rounded-xl bg-[#F5F8F6] animate-pulse" />
            ) : !jobPerf || jobPerf.length === 0 ? (
              <p className="mt-3 text-sm text-[#64746C]">No jobs found in the selected period.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-[#DDE7E1] text-sm">
                  <thead className="bg-[#F5F8F6] text-left text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                    <tr>
                      <th className="px-4 py-3">Job Title</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Moderation</th>
                      <th className="px-4 py-3">Applicants</th>
                      <th className="px-4 py-3">Shortlisted</th>
                      <th className="px-4 py-3">Interviews</th>
                      <th className="px-4 py-3">Offers</th>
                      <th className="px-4 py-3">Hired</th>
                      <th className="px-4 py-3">Rejected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE7E1]">
                    {jobPerf.map((j) => (
                      <tr key={j.jobId} className="hover:bg-[#F5F8F6]/60">
                        <td className="px-4 py-3 font-semibold text-[#172B24]">{j.jobTitle}</td>
                        <td className="px-4 py-3">
                          <SemanticStatusBadge status={j.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-[#64746C]">{j.moderationStatus}</td>
                        <td className="px-4 py-3 font-bold text-[#172B24]">{j.totalApplicants}</td>
                        <td className="px-4 py-3 text-[#64746C]">{j.shortlistedCount}</td>
                        <td className="px-4 py-3 text-[#64746C]">{j.interviewCount}</td>
                        <td className="px-4 py-3 text-[#64746C]">{j.offerCount}</td>
                        <td className="px-4 py-3 font-bold text-[#075E46]">{j.hiredCount}</td>
                        <td className="px-4 py-3 text-[#64746C]">{j.rejectedCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

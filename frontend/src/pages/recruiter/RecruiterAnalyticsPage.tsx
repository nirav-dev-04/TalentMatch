import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Briefcase, CheckCircle2, Clock, Sparkles, Users } from 'lucide-react';
import { recruiterAnalyticsService } from '../../services/phase8Service';
import { recruiterService } from '../../services/recruiterService';
import type { AnalyticsGroupBy } from '../../types/phase8';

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
    error: overviewError,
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recruitment Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">
            Company-wide hiring metrics, historical funnel conversions, and AI match distribution.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Job Filter</label>
          <select
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
          <label className="mb-1 block text-xs font-medium text-slate-600">Time Grouping</label>
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as AnalyticsGroupBy)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="Day">Daily</option>
            <option value="Week">Weekly</option>
            <option value="Month">Monthly</option>
          </select>
        </div>
      </div>

      {overviewError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Failed to load analytics. Ensure your company onboarding is complete and date range is valid.
        </div>
      )}

      {overviewLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading recruitment analytics...
        </div>
      ) : overview ? (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium uppercase">Jobs</span>
                <Briefcase className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{overview.totalJobs}</p>
              <p className="mt-1 text-xs text-slate-500">
                Active: {overview.activeJobs} · Draft: {overview.draftJobs} · Closed: {overview.closedJobs}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium uppercase">Total Applicants</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{overview.totalApplicants}</p>
              <p className="mt-1 text-xs text-slate-500">
                Under Review: {overview.underReviewCount} · Shortlisted: {overview.shortlistedCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium uppercase">Interview Completion</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {overview.interviewCompletionRatePercent !== null
                  ? `${overview.interviewCompletionRatePercent}%`
                  : 'Unavailable'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Scheduled: {overview.scheduledInterviewsCount} · Completed: {overview.completedInterviewsCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium uppercase">Offer Acceptance</span>
                <BarChart3 className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {overview.offerAcceptanceRatePercent !== null
                  ? `${overview.offerAcceptanceRatePercent}%`
                  : 'Unavailable'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Issued: {overview.offersIssuedCount} · Accepted: {overview.acceptedOffersCount} · Hired: {overview.hiredCount}
              </p>
            </div>
          </div>

          {/* Time Metrics & Terminal Statuses */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase text-slate-500">
                <Clock className="h-4 w-4 text-indigo-600" />
                Avg. Time to Shortlist
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {overview.averageTimeToShortlistDays !== null
                  ? `${overview.averageTimeToShortlistDays} days`
                  : 'Insufficient data'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase text-slate-500">
                <Clock className="h-4 w-4 text-emerald-600" />
                Avg. Time to Hire
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {overview.averageTimeToHireDays !== null
                  ? `${overview.averageTimeToHireDays} days`
                  : 'Insufficient data'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase text-slate-500">
                <Sparkles className="h-4 w-4 text-amber-600" />
                AI Score Coverage
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {overview.scoredApplicationsCount} scored
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Excluded (missing or stale): {overview.excludedMissingOrStaleScoreCount}
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Applications Over Time */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Applications Over Time</h2>
              <div className="mt-4 h-64">
                {overTimeLoading ? (
                  <p className="text-sm text-slate-500">Loading trend...</p>
                ) : !overTime || overTime.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No applications in the selected range.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overTime}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" name="Applications" stroke="#4f46e5" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* AI Score Distribution */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">AI Relevance Score Distribution</h2>
              <p className="text-xs text-slate-500">
                Excludes {overview.excludedMissingOrStaleScoreCount} missing or stale score(s).
              </p>
              <div className="mt-4 h-64">
                {overview.scoredApplicationsCount === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No up-to-date AI match scores available yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.aiScoreDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="rangeLabel" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Candidates" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Historical Funnel vs Current Status */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Recruitment Funnel</h2>
            <p className="text-xs text-slate-500">
              Historical counts reflect all applications that reached each stage; current counts reflect active status.
            </p>
            {funnelLoading ? (
              <p className="mt-4 text-sm text-slate-500">Loading funnel...</p>
            ) : funnel ? (
              <>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnel.stages}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="historicalCount" name="Historical Reached" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="currentCount" name="Currently In Stage" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-6">
                  {funnel.stages.map((s) => (
                    <div key={s.stage} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-center">
                      <p className="text-xs font-medium text-slate-600">{s.stage}</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">{s.historicalCount}</p>
                      <p className="text-[11px] text-slate-500">Current: {s.currentCount}</p>
                      {s.conversionFromPreviousPercent !== null && (
                        <p className="text-[11px] font-medium text-indigo-600">
                          {s.conversionFromPreviousPercent}% conv.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Terminal outcomes: Rejected ({funnel.rejectedCount}) · Withdrawn ({funnel.withdrawnCount})
                </p>
              </>
            ) : null}
          </div>

          {/* Job Performance Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Job-Wise Performance</h2>
            {perfLoading ? (
              <p className="mt-3 text-sm text-slate-500">Loading job performance...</p>
            ) : !jobPerf || jobPerf.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No jobs found.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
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
                  <tbody className="divide-y divide-slate-100">
                    {jobPerf.map((j) => (
                      <tr key={j.jobId} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{j.jobTitle}</td>
                        <td className="px-4 py-3 text-slate-600">{j.status}</td>
                        <td className="px-4 py-3 text-slate-600">{j.moderationStatus}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{j.totalApplicants}</td>
                        <td className="px-4 py-3 text-slate-700">{j.shortlistedCount}</td>
                        <td className="px-4 py-3 text-slate-700">{j.interviewCount}</td>
                        <td className="px-4 py-3 text-slate-700">{j.offerCount}</td>
                        <td className="px-4 py-3 font-semibold text-emerald-700">{j.hiredCount}</td>
                        <td className="px-4 py-3 text-slate-600">{j.rejectedCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

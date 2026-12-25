import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  ClipboardList,
  Flag,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import {
  EmptyState,
  ErrorState,
  SemanticStatusBadge,
  StatCard,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

const VERIFICATION_COLORS = ['#D97706', '#075E46', '#DC2626', '#64746C'];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const analyticsQuery = useQuery({
    queryKey: ['admin-dashboard-analytics'],
    queryFn: () => adminService.getAnalytics({ groupBy: 'Day' }),
  });

  const aiQuery = useQuery({
    queryKey: ['admin-dashboard-ai'],
    queryFn: adminService.getAiOverview,
  });

  const auditQuery = useQuery({
    queryKey: ['admin-dashboard-audit'],
    queryFn: () => adminService.getAuditLogs({ page: 1, pageSize: 5 }),
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-2xl bg-white border border-[#DDE7E1] animate-pulse" />
        <StatGridSkeleton />
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <ErrorState
        message={extractApiErrorMessage(dashboardQuery.error, 'Failed to load admin dashboard statistics.')}
        onRetry={() => dashboardQuery.refetch()}
      />
    );
  }

  const d = dashboardQuery.data;

  const verificationData = [
    { name: 'Pending', value: d.pendingCompanies },
    { name: 'Verified', value: d.verifiedCompanies },
    { name: 'Suspended', value: d.suspendedCompanies },
    { name: 'Rejected', value: d.rejectedCompanies },
  ].filter((item) => item.value > 0);

  const attentionItems = [
    {
      label: 'Companies awaiting verification',
      count: d.pendingCompanies,
      to: '/admin/companies',
      tone: d.pendingCompanies > 0 ? 'amber' : 'ok',
    },
    {
      label: 'Pending & under-review job reports',
      count: d.pendingJobReports + d.underReviewJobReports,
      to: '/admin/reports',
      tone: d.pendingJobReports + d.underReviewJobReports > 0 ? 'red' : 'ok',
    },
    {
      label: 'Failed AI operations',
      count: aiQuery.data?.failedCount ?? 0,
      to: '/admin/ai',
      tone: (aiQuery.data?.failedCount ?? 0) > 0 ? 'red' : 'ok',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Section A: Platform Governance Command Banner */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden rounded-2xl border border-[#102C24] bg-[#102C24] p-6 text-white shadow-sm sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#0D8A62]/20 blur-3xl" />
        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-[#D2AF70]">
                <ShieldCheck className="h-3.5 w-3.5" /> Platform Administration
              </span>
              <span className="text-slate-300">
                {new Date().toLocaleDateString(undefined, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-white sm:text-3xl">
                Welcome back, {user?.fullName?.split(' ')[0] || 'Administrator'}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Monitor platform health, verify companies, moderate job listings, and track AI operations.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                to="/admin/companies"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#075E46] hover:bg-[#E8F4EE] transition-colors"
              >
                <Building2 className="h-3.5 w-3.5" /> Verify Companies ({d.pendingCompanies})
              </Link>
              <Link
                to="/admin/reports"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <Flag className="h-3.5 w-3.5 text-[#D2AF70]" /> Review Reports ({d.pendingJobReports})
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Verified Cos.
                </span>
                <span className="mt-1 block font-heading text-2xl font-extrabold text-white tabular-nums">
                  {d.verifiedCompanies}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Pending Review
                </span>
                <span className="mt-1 block font-heading text-2xl font-extrabold text-[#D2AF70] tabular-nums">
                  {d.pendingCompanies}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Open Reports
                </span>
                <span className="mt-1 block font-heading text-xl font-bold text-white tabular-nums">
                  {d.pendingJobReports + d.underReviewJobReports}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  AI Failed Ops
                </span>
                <span className="mt-1 block font-heading text-xl font-bold text-white tabular-nums">
                  {aiQuery.data?.failedCount ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Section B: Platform KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Registered Users"
          value={d.totalUsers}
          sub={`${d.totalCandidates} candidates · ${d.totalRecruiters} recruiters · ${d.suspendedAccounts} suspended`}
          icon={Users}
          to="/admin/users"
        />
        <StatCard
          label="Companies"
          value={d.totalCompanies}
          sub={`${d.verifiedCompanies} verified · ${d.pendingCompanies} pending`}
          icon={Building2}
          to="/admin/companies"
        />
        <StatCard
          label="Published Jobs"
          value={d.totalPublishedJobs}
          sub={`${d.totalApplications} total applications`}
          icon={Briefcase}
          to="/admin/jobs"
        />
        <StatCard
          label="Interviews & Hires"
          value={d.totalHires}
          sub={`${d.totalInterviews} interviews scheduled`}
          icon={Award}
          to="/admin/analytics"
        />
      </div>

      {/* Section C, D, E: Trends & Verification Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[#172B24]">
                User Registration &amp; Application Activity
              </h2>
              <p className="text-xs text-[#64746C]">
                Daily platform registrations and candidate applications
              </p>
            </div>
            <Link to="/admin/analytics" className="text-xs font-semibold text-[#075E46] hover:underline">
              Full Analytics
            </Link>
          </div>

          {analyticsQuery.isLoading ? (
            <div className="h-60 rounded-xl bg-[#F5F8F6] animate-pulse" />
          ) : analyticsQuery.isError ? (
            <ErrorState
              message={extractApiErrorMessage(analyticsQuery.error, 'Could not load activity trends.')}
              onRetry={() => analyticsQuery.refetch()}
            />
          ) : !analyticsQuery.data?.applicationsOverTime?.length &&
            !analyticsQuery.data?.userRegistrationsOverTime?.length ? (
            <EmptyState
              icon={Users}
              title="No trend data yet"
              description="Platform activity trends will appear as users register and apply."
            />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analyticsQuery.data.applicationsOverTime}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="adminEmerald" x1="0" y1="0" x2="0" y2="1">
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
                    fill="url(#adminEmerald)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Company Verification Overview */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              Company Verification
            </h2>
            <Link to="/admin/companies" className="text-xs font-semibold text-[#075E46] hover:underline">
              Manage
            </Link>
          </div>

          {verificationData.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No companies registered"
              description="Registered companies will appear here for verification."
            />
          ) : (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={verificationData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={3}
                      isAnimationActive={false}
                    >
                      {verificationData.map((entry, idx) => (
                        <Cell key={entry.name} fill={VERIFICATION_COLORS[idx % VERIFICATION_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-800 flex justify-between">
                  <span>Pending</span>
                  <strong>{d.pendingCompanies}</strong>
                </div>
                <div className="rounded-xl bg-[#E8F4EE] p-2.5 text-[#075E46] flex justify-between">
                  <span>Verified</span>
                  <strong>{d.verifiedCompanies}</strong>
                </div>
                <div className="rounded-xl bg-red-50 p-2.5 text-[#DC2626] flex justify-between">
                  <span>Suspended</span>
                  <strong>{d.suspendedCompanies}</strong>
                </div>
                <div className="rounded-xl bg-[#F5F8F6] p-2.5 text-[#64746C] flex justify-between">
                  <span>Rejected</span>
                  <strong>{d.rejectedCompanies}</strong>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Section F, G, H: Tasks Requiring Attention, AI Usage & Recent Audit Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Tasks Requiring Attention */}
        <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
          <h2 className="font-heading text-base font-bold text-[#172B24]">
            Tasks Requiring Attention
          </h2>
          <ul className="space-y-2.5">
            {attentionItems.map((item) => (
              <li key={item.label}>
                <Link
                  to={item.to}
                  className="flex items-center justify-between rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-3.5 text-xs transition-colors hover:border-[#0D8A62] hover:bg-[#E8F4EE]/40"
                >
                  <span className="font-semibold text-[#172B24]">{item.label}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        item.count === 0
                          ? 'bg-[#E8F4EE] text-[#075E46]'
                          : item.tone === 'amber'
                            ? 'bg-amber-100 text-[#D97706]'
                            : 'bg-red-100 text-[#DC2626]'
                      }`}
                    >
                      {item.count}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#64746C]" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* AI Usage Overview */}
        <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              AI Usage Overview
            </h2>
            <Link to="/admin/ai" className="text-xs font-semibold text-[#075E46] hover:underline">
              AI Operations
            </Link>
          </div>
          {aiQuery.isLoading ? (
            <div className="h-32 rounded-xl bg-[#F5F8F6] animate-pulse" />
          ) : aiQuery.isError || !aiQuery.data ? (
            <ErrorState
              message={extractApiErrorMessage(aiQuery.error, 'Could not load AI metrics.')}
              onRetry={() => aiQuery.refetch()}
            />
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-[#F5F8F6] p-3 border border-[#DDE7E1]">
                <span className="font-medium text-[#64746C]">Provider &amp; Model</span>
                <span className="font-semibold text-[#172B24]">
                  {aiQuery.data.providerName} · {aiQuery.data.modelName}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#DDE7E1] p-3">
                  <p className="text-[#64746C]">Requests Today</p>
                  <p className="mt-1 font-heading text-lg font-extrabold text-[#172B24] tabular-nums">
                    {aiQuery.data.requestsUsedToday}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] p-3">
                  <p className="text-[#64746C]">Tokens Today</p>
                  <p className="mt-1 font-heading text-lg font-extrabold text-[#075E46] tabular-nums">
                    {aiQuery.data.tokensUsedToday.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] p-3">
                  <p className="text-[#64746C]">Completed Jobs</p>
                  <p className="mt-1 font-heading text-lg font-extrabold text-[#15803D] tabular-nums">
                    {aiQuery.data.completedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] p-3">
                  <p className="text-[#64746C]">Failed Jobs</p>
                  <p className="mt-1 font-heading text-lg font-extrabold text-[#DC2626] tabular-nums">
                    {aiQuery.data.failedCount}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent Administrative Activity */}
        <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              Recent Audit Activity
            </h2>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#075E46] hover:underline">
              View All
            </Link>
          </div>
          {auditQuery.isLoading ? (
            <div className="h-32 rounded-xl bg-[#F5F8F6] animate-pulse" />
          ) : auditQuery.isError ? (
            <ErrorState
              message={extractApiErrorMessage(auditQuery.error, 'Could not load audit logs.')}
              onRetry={() => auditQuery.refetch()}
            />
          ) : !auditQuery.data?.items?.length ? (
            <EmptyState
              icon={ClipboardList}
              title="No audit events yet"
              description="Administrative actions will be logged here chronologically."
            />
          ) : (
            <ul className="space-y-2.5">
              {auditQuery.data.items.map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <SemanticStatusBadge status={log.action} />
                    <span className="text-[11px] text-[#64746C]">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="truncate font-medium text-[#172B24]">{log.summary}</p>
                  <p className="truncate text-[11px] text-[#64746C]">
                    By {log.actorEmail ?? 'System'} · {log.entityType}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

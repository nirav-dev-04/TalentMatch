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
import { BarChart3, Briefcase, Building2, Users } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AnalyticsGroupBy } from '../../types/phase8';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  StatCard,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

export default function AdminAnalyticsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [groupBy, setGroupBy] = useState<AnalyticsGroupBy>('Day');

  const dashQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const analyticsQuery = useQuery({
    queryKey: ['admin-analytics', startDate, endDate, groupBy],
    queryFn: () =>
      adminService.getAnalytics({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        groupBy,
      }),
  });

  const d = dashQuery.data;
  const a = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Analytics"
        description="Platform-wide registration growth, job publication trends, and application lifecycle distribution."
      />

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#64746C]">Group Trend By</label>
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as AnalyticsGroupBy)}
            className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-sm text-[#172B24]"
          >
            <option value="Day">Day</option>
            <option value="Week">Week</option>
            <option value="Month">Month</option>
          </select>
        </div>
      </div>

      {d && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered Users" value={d.totalUsers} icon={Users} />
          <StatCard label="Companies" value={d.totalCompanies} icon={Building2} />
          <StatCard label="Published Jobs" value={d.totalPublishedJobs} icon={Briefcase} />
          <StatCard
            label="Applications & Hires"
            value={d.totalApplications}
            sub={`${d.totalHires} confirmed hires`}
            icon={BarChart3}
          />
        </div>
      )}

      {analyticsQuery.isLoading ? (
        <StatGridSkeleton />
      ) : analyticsQuery.isError || !a ? (
        <ErrorState
          message={extractApiErrorMessage(analyticsQuery.error, 'Failed to load platform analytics.')}
          onRetry={() => analyticsQuery.refetch()}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* User Registrations */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              User Registrations Over Time
            </h2>
            {a.userRegistrationsOverTime.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No data is available for the selected period"
                description="No user registrations recorded in this timeframe."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={a.userRegistrationsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64746C' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Users"
                      stroke="#075E46"
                      fill="#E8F4EE"
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Applications Over Time */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              Applications Over Time
            </h2>
            {a.applicationsOverTime.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No data is available for the selected period"
                description="No candidate applications recorded in this timeframe."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={a.applicationsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64746C' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Applications"
                      stroke="#0D8A62"
                      fill="#E8F4EE"
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Jobs by Status */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-heading text-base font-bold text-[#172B24]">Jobs by Status</h2>
            {a.jobsByStatus.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No jobs recorded"
                description="Job status counts will appear here."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={a.jobsByStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64746C' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                    <Bar dataKey="count" name="Jobs" fill="#075E46" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Applications by Status */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              Applications by Status
            </h2>
            {a.applicationsByStatus.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No applications recorded"
                description="Application lifecycle status counts will appear here."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={a.applicationsByStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE7E1" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64746C' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64746C' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#DDE7E1', fontSize: 12 }} />
                    <Bar dataKey="count" name="Applications" fill="#0D8A62" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

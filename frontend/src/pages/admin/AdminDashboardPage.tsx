import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Briefcase, Building2, Calendar, CheckCircle2, FileText, Flag, Users } from 'lucide-react';
import { adminService } from '../../services/phase8Service';

export default function AdminDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading platform overview...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Failed to load admin dashboard statistics.
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Users',
      value: data.totalUsers,
      sub: `Candidates: ${data.totalCandidates} · Recruiters: ${data.totalRecruiters} · Admins: ${data.totalAdmins}`,
      icon: Users,
      link: '/admin/users',
    },
    {
      label: 'Account Status',
      value: data.activeAccounts,
      sub: `Active: ${data.activeAccounts} · Suspended: ${data.suspendedAccounts}`,
      icon: CheckCircle2,
      link: '/admin/users',
    },
    {
      label: 'Companies',
      value: data.totalCompanies,
      sub: `Verified: ${data.verifiedCompanies} · Pending: ${data.pendingCompanies} · Suspended: ${data.suspendedCompanies}`,
      icon: Building2,
      link: '/admin/companies',
    },
    {
      label: 'Published Jobs',
      value: data.totalPublishedJobs,
      sub: 'Currently published across platform',
      icon: Briefcase,
      link: '/admin/jobs',
    },
    {
      label: 'Applications',
      value: data.totalApplications,
      sub: `Total hires: ${data.totalHires}`,
      icon: FileText,
      link: '/admin/analytics',
    },
    {
      label: 'Interviews',
      value: data.totalInterviews,
      sub: 'Scheduled and completed interviews',
      icon: Calendar,
      link: '/admin/analytics',
    },
    {
      label: 'Open Job Reports',
      value: data.pendingJobReports + data.underReviewJobReports,
      sub: `Pending: ${data.pendingJobReports} · Under Review: ${data.underReviewJobReports}`,
      icon: Flag,
      link: '/admin/reports',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Platform-wide metrics, moderation queues, and operational shortcuts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.link}
              className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium uppercase">{c.label}</span>
                <Icon className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{c.value}</p>
              <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

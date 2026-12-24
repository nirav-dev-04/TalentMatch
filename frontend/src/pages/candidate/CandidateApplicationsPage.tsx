import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Eye, Loader2, MapPin, RotateCcw, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import type { ApplicationStatus } from '../../types/applications';

export function CandidateApplicationsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [page, setPage] = useState(1);
  const [reapplyFeedback, setReapplyFeedback] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['candidate-applications', search, status, page],
    queryFn: () =>
      applicationService.getCandidateApplications({ search, status, page, pageSize: 10 }),
  });

  const reapplyMutation = useMutation({
    mutationFn: (applicationId: string) => applicationService.reapply(applicationId),
    onSuccess: (updated) => {
      setReapplyFeedback(`Reapplied to ${updated.jobTitle}.`);
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-application', updated.id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['public-job', updated.jobId] });
    },
    onError: (err) => {
      setReapplyFeedback(extractApiErrorMessage(err, 'Unable to reapply for this job.'));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">My Applications</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track your submitted job applications and recruitment progress.
        </p>
      </div>

      {reapplyFeedback && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          {reapplyFeedback}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by job title or company name..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ApplicationStatus | '');
            setPage(1);
          }}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Applied">Applied</option>
          <option value="UnderReview">Under Review</option>
          <option value="Shortlisted">Shortlisted</option>
          <option value="Rejected">Rejected</option>
          <option value="Withdrawn">Withdrawn</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">No applications found.</p>
            <Link
              to="/candidate/jobs"
              className="inline-flex px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium"
            >
              Find Jobs
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {data.items.map((app) => (
              <li
                key={app.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-base font-semibold text-[#111827]">{app.jobTitle}</span>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {app.companyName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {app.jobLocation}
                    </span>
                    <span>Applied {new Date(app.appliedAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {app.canReapply && (
                    <button
                      type="button"
                      disabled={reapplyMutation.isPending}
                      onClick={() => reapplyMutation.mutate(app.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reapply
                    </button>
                  )}
                  <Link
                    to={`/candidate/applications/${app.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-medium"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Details
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Page {data.page} of {data.totalPages} ({data.totalCount} applications)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const styles =
    status === 'Shortlisted' || status === 'Hired' || status === 'OfferIssued'
      ? 'bg-emerald-100 text-emerald-800'
      : status === 'Rejected' || status === 'Withdrawn'
      ? 'bg-red-100 text-[#DC2626]'
      : status === 'UnderReview'
      ? 'bg-amber-100 text-amber-800'
      : 'bg-[#4F46E5]/10 text-[#4F46E5]';

  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${styles}`}>{status}</span>;
}

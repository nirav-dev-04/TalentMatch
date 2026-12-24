import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AdminJobSummaryDto, JobModerationStatus } from '../../types/phase8';

export default function AdminJobsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [moderationStatus, setModerationStatus] = useState<JobModerationStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionJob, setActionJob] = useState<{
    job: AdminJobSummaryDto;
    targetModeration: JobModerationStatus;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-jobs', search, status, moderationStatus, page],
    queryFn: () =>
      adminService.getJobs({
        search: search || undefined,
        status: status || undefined,
        moderationStatus: moderationStatus || undefined,
        page,
        pageSize: 20,
      }),
  });

  const errorStatus = (error as { response?: { status?: number } } | null)?.response?.status;
  const errorMessage = isError
    ? errorStatus === 401 || errorStatus === 403
      ? 'Authorization failure: Admin access is required to view jobs.'
      : extractApiErrorMessage(error, 'Failed to load jobs from the server.')
    : null;

  const { data: detail } = useQuery({
    queryKey: ['admin-job-detail', selectedId],
    queryFn: () => adminService.getJobById(selectedId!),
    enabled: !!selectedId,
  });

  const modMutation = useMutation({
    mutationFn: ({
      id,
      targetModeration,
      reasonText,
    }: {
      id: string;
      targetModeration: JobModerationStatus;
      reasonText?: string;
    }) => adminService.updateJobModeration(id, { moderationStatus: targetModeration, reason: reasonText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-job-detail'] });
      setActionJob(null);
      setReason('');
      setFeedback('Job moderation status updated.');
    },
    onError: (err: any) => {
      setFeedback(err?.response?.data?.detail || 'Failed to update job moderation.');
    },
  });

  const modBadge = (m: JobModerationStatus) => {
    switch (m) {
      case 'Restricted':
        return 'bg-red-50 text-red-700';
      case 'UnderReview':
        return 'bg-amber-50 text-amber-700';
      default:
        return 'bg-emerald-50 text-emerald-700';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Moderation</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review job listings across companies, mark suspicious posts under review, or restrict public access.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search job title, company, location..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Operational Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Published">Published</option>
          <option value="Closed">Closed</option>
          <option value="Archived">Archived</option>
        </select>
        <select
          value={moderationStatus}
          onChange={(e) => {
            setModerationStatus(e.target.value as JobModerationStatus | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Moderation Statuses</option>
          <option value="Normal">Normal</option>
          <option value="UnderReview">UnderReview</option>
          <option value="Restricted">Restricted</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading jobs...</div>
        ) : isError ? (
          <div className="p-6 text-center text-sm text-red-700 bg-red-50 rounded-xl border border-red-200">
            {errorMessage}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No jobs matched your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Job / Company</th>
                  <th className="px-4 py-3">Operational</th>
                  <th className="px-4 py-3">Moderation</th>
                  <th className="px-4 py-3">Apps / Reports</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">
                        {j.companyName} ({j.companyVerificationStatus}) · {j.location || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{j.status}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${modBadge(j.moderationStatus)}`}>
                        {j.moderationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {j.applicationCount} apps · {j.pendingReportCount} open reports
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(j.id)}
                          className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Details
                        </button>
                        {j.moderationStatus !== 'UnderReview' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionJob({ job: j, targetModeration: 'UnderReview' });
                              setReason('');
                            }}
                            className="rounded bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700"
                          >
                            Mark Under Review
                          </button>
                        )}
                        {j.moderationStatus !== 'Restricted' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionJob({ job: j, targetModeration: 'Restricted' });
                              setReason('');
                            }}
                            className="rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Restrict
                          </button>
                        )}
                        {j.moderationStatus !== 'Normal' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionJob({ job: j, targetModeration: 'Normal' });
                              setReason('');
                            }}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedId && detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">{detail.title}</h2>
            <p className="text-sm text-slate-600">
              {detail.companyName} · {detail.jobType} · {detail.workMode} · {detail.location}
            </p>
            {detail.moderationReason && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Moderation Reason ({detail.moderationStatus}): {detail.moderationReason}
              </div>
            )}
            <div className="mt-4 whitespace-pre-wrap text-sm text-slate-700">{detail.description}</div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {actionJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Set Moderation to {actionJob.targetModeration}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Job: <span className="font-medium">{actionJob.job.title}</span>
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                actionJob.targetModeration === 'Normal'
                  ? 'Optional restoration note...'
                  : 'Required moderation reason...'
              }
              className="mt-4 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionJob(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  modMutation.isPending ||
                  (actionJob.targetModeration !== 'Normal' && !reason.trim())
                }
                onClick={() =>
                  modMutation.mutate({
                    id: actionJob.job.id,
                    targetModeration: actionJob.targetModeration,
                    reasonText: reason.trim() || undefined,
                  })
                }
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {modMutation.isPending ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

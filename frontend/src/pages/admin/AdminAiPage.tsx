import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, ServerCog } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';

export default function AdminAiPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: overview, isError: overviewError, error: overviewErrObj } = useQuery({
    queryKey: ['admin-ai-overview'],
    queryFn: adminService.getAiOverview,
  });

  const { data: jobs, isLoading, isError: jobsError, error: jobsErrObj } = useQuery({
    queryKey: ['admin-ai-jobs', status, page],
    queryFn: () => adminService.getAiJobs({ status: status || undefined, page, pageSize: 25 }),
  });

  const jobsErrorMessage = jobsError
    ? extractApiErrorMessage(jobsErrObj, 'Failed to load AI processing jobs.')
    : null;

  const retryMutation = useMutation({
    mutationFn: (id: string) => adminService.retryAiJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ai-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ai-jobs'] });
      setFeedback('Failed AI processing job re-queued.');
    },
    onError: (err: any) => {
      setFeedback(err?.response?.data?.detail || 'Unable to retry AI job.');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Operations Monitoring</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor background AI processing jobs, safe error codes, and provider configuration status.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          {feedback}
        </div>
      )}

      {overviewError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {extractApiErrorMessage(overviewErrObj, 'Failed to load AI overview.')}
        </div>
      )}

      {overview && (
        <div className="grid gap-4 sm:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase text-slate-500">
              <ServerCog className="h-4 w-4 text-indigo-600" />
              Provider Configuration
            </div>
            <p className="mt-2 text-base font-semibold text-slate-900">
              {overview.providerConfigured ? 'Configured' : 'Not Configured'}
            </p>
            <p className="text-xs text-slate-500">
              {overview.providerName || 'None'} · {overview.modelName || 'No model'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Pending / Processing</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {overview.pendingCount + overview.processingCount}
            </p>
            <p className="text-xs text-slate-500">
              Pending: {overview.pendingCount} · Running: {overview.processingCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Completed</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">{overview.completedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium uppercase text-slate-500">Failed</p>
            <p className="mt-2 text-2xl font-bold text-red-700">{overview.failedCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-900">Locally Tracked Usage (UTC Today):</span>{' '}
                {overview.requestsUsedToday} requests · {overview.tokensUsedToday.toLocaleString()} tokens
                {' '}(All-time: {overview.totalTokensAllTime.toLocaleString()} tokens)
              </div>
              <div>
                <span className="font-semibold text-slate-900">Estimated Remaining Local Budget:</span>{' '}
                {overview.estimatedRemainingDailyRequests} reqs ·{' '}
                {overview.estimatedRemainingDailyTokens.toLocaleString()} tokens
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Job Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Processing">Processing</option>
          <option value="Completed">Completed</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading AI jobs...</div>
        ) : jobsError ? (
          <div className="p-6 text-center text-sm text-red-700 bg-red-50 rounded-xl border border-red-200">
            {jobsErrorMessage}
          </div>
        ) : !jobs || jobs.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No AI processing jobs found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Job Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Attempts</th>
                  <th className="px-4 py-3">Safe Error Code</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.items.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{j.jobType}</td>
                    <td className="px-4 py-3 text-slate-700">{j.status}</td>
                    <td className="px-4 py-3 text-slate-700">{j.attemptCount}</td>
                    <td className="px-4 py-3 text-xs text-red-700">{j.safeErrorCode || '—'}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(j.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      {j.canRetry && (
                        <button
                          type="button"
                          disabled={retryMutation.isPending}
                          onClick={() => retryMutation.mutate(j.id)}
                          className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

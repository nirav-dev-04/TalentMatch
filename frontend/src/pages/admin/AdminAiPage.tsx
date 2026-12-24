import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Eye,
  RefreshCw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AdminAiJobDto } from '../../types/phase8';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  StatCard,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

export default function AdminAiPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showArchPanel, setShowArchPanel] = useState(false);
  const [detailJob, setDetailJob] = useState<AdminAiJobDto | null>(null);
  const [retryTarget, setRetryTarget] = useState<AdminAiJobDto | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['admin-ai-overview'],
    queryFn: adminService.getAiOverview,
  });

  const jobsQuery = useQuery({
    queryKey: ['admin-ai-jobs', statusFilter, page],
    queryFn: () =>
      adminService.getAiJobs({
        status: statusFilter || undefined,
        page,
        pageSize: 15,
      }),
  });

  const retryMutation = useMutation({
    mutationFn: adminService.retryAiJob,
    onSuccess: () => {
      setRetryTarget(null);
      showToast('AI operation queued for retry.', 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-ai-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-ai-overview'] });
    },
    onError: (err) => {
      setRetryTarget(null);
      showToast(extractApiErrorMessage(err, 'Unable to retry AI operation.'), 'error');
    },
  });

  const o = overviewQuery.data;
  const totalReqBudget = o ? o.requestsUsedToday + o.estimatedRemainingDailyRequests : 0;
  const totalTokBudget = o ? o.tokensUsedToday + o.estimatedRemainingDailyTokens : 0;
  const reqPct = totalReqBudget > 0 ? Math.min(100, Math.round((o!.requestsUsedToday / totalReqBudget) * 100)) : 0;
  const tokPct = totalTokBudget > 0 ? Math.min(100, Math.round((o!.tokensUsedToday / totalTokBudget) * 100)) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Operations & Quota Monitoring"
        description="Monitor external generative AI usage, locally tracked daily budgets, and background processing jobs."
      />

      {/* Architecture Transparency Accordion */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowArchPanel((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#075E46]" />
            AI Architecture Transparency: Generative AI vs Deterministic Matching
          </span>
          {showArchPanel ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showArchPanel && (
          <div className="grid gap-4 border-t border-[#DDE7E1] bg-[#F5F8F6]/60 p-5 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-[#DDE7E1] bg-white p-4 space-y-1.5">
              <p className="font-bold text-[#075E46]">Generative AI (Consumes Provider Tokens)</p>
              <p className="text-[#64746C] leading-relaxed">
                Used for structured resume parsing and recruiter job description generation via the configured provider. Subject to per-minute and daily token budgets.
              </p>
            </div>
            <div className="rounded-xl border border-[#DDE7E1] bg-white p-4 space-y-1.5">
              <p className="font-bold text-[#172B24]">Deterministic Matching Engine (Zero Tokens)</p>
              <p className="text-[#64746C] leading-relaxed">
                Candidate-job relevance scoring (60% Required Skills, 15% Experience, 15% Project/Work Evidence, 10% Preferred Skills) executes deterministically in C# without external LLM calls.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Overview KPIs & Quota */}
      {overviewQuery.isLoading ? (
        <StatGridSkeleton />
      ) : overviewQuery.isError || !o ? (
        <ErrorState
          message={extractApiErrorMessage(overviewQuery.error, 'Failed to load AI overview.')}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Provider & Model"
              value={o.providerConfigured ? o.providerName : 'Not Configured'}
              sub={o.modelName || 'No model configured'}
              icon={Cpu}
            />
            <StatCard
              label="Total Jobs"
              value={o.totalCount}
              sub={`Pending: ${o.pendingCount} · Processing: ${o.processingCount}`}
              icon={Activity}
            />
            <StatCard
              label="Completed"
              value={o.completedCount}
              sub={`All-time tokens: ${o.totalTokensAllTime.toLocaleString()}`}
              icon={CheckCircle2}
            />
            <StatCard
              label="Failed Operations"
              value={o.failedCount}
              icon={XCircle}
            />
          </div>

          {/* Locally Tracked Daily Quota */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#172B24]">
                  Application-Tracked Requests Today
                </span>
                <span className="font-bold text-[#075E46] tabular-nums">
                  {o.requestsUsedToday} / {totalReqBudget} ({o.estimatedRemainingDailyRequests} remaining)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#E8F4EE] overflow-hidden">
                <div className="h-full rounded-full bg-[#075E46]" style={{ width: `${reqPct}%` }} />
              </div>
              <p className="text-[11px] text-[#64746C]">
                Based on local configured daily request budget and persisted AI usage logs (UTC day).
              </p>
            </div>

            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#172B24]">
                  Application-Tracked Tokens Today
                </span>
                <span className="font-bold text-[#075E46] tabular-nums">
                  {o.tokensUsedToday.toLocaleString()} / {totalTokBudget.toLocaleString()} (
                  {o.estimatedRemainingDailyTokens.toLocaleString()} remaining)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#E8F4EE] overflow-hidden">
                <div className="h-full rounded-full bg-[#0D8A62]" style={{ width: `${tokPct}%` }} />
              </div>
              <p className="text-[11px] text-[#64746C]">
                API credentials are stored securely in server secrets and never exposed.
              </p>
            </div>
          </div>
        </>
      )}

      {/* Job Queue Filter + Table */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm">
        <span className="text-sm font-semibold text-[#172B24]">Background AI Job Queue</span>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter AI jobs by status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B24]"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Processing">Processing</option>
          <option value="Completed">Completed</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
        {jobsQuery.isLoading ? (
          <div className="p-6">
            <CardListSkeleton count={4} />
          </div>
        ) : jobsQuery.isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(jobsQuery.error, 'Failed to load AI job queue.')}
              onRetry={() => jobsQuery.refetch()}
            />
          </div>
        ) : !jobsQuery.data || jobsQuery.data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Activity}
              title="No AI operations have been recorded"
              description="Background resume parsing and bulk matching jobs will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  <th className="py-3.5 px-5">Operation</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Attempts</th>
                  <th className="py-3.5 px-4">Safe Error Code</th>
                  <th className="py-3.5 px-4">Created</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E1] text-sm">
                {jobsQuery.data.items.map((j) => (
                  <tr key={j.id} className="hover:bg-[#F5F8F6]/60">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-[#172B24]">{j.jobType}</p>
                      <p className="text-[11px] text-[#64746C] font-mono">{j.id.slice(0, 8)}...</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <SemanticStatusBadge status={j.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64746C] tabular-nums">
                      {j.attemptCount}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#DC2626] font-mono">
                      {j.safeErrorCode || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64746C]">
                      {new Date(j.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailJob(j)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      {j.canRetry && (
                        <button
                          type="button"
                          onClick={() => setRetryTarget(j)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Retry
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

      {/* Operation Details Drawer */}
      {detailJob && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#102C24]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="AI operation details"
        >
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="font-heading text-lg font-bold text-[#172B24]">AI Operation Details</h2>
              <button
                type="button"
                onClick={() => setDetailJob(null)}
                className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Operation Type</dt>
                <dd className="font-semibold text-[#172B24]">{detailJob.jobType}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Status</dt>
                <dd>
                  <SemanticStatusBadge status={detailJob.status} />
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Attempts</dt>
                <dd className="font-semibold text-[#172B24]">{detailJob.attemptCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Created</dt>
                <dd className="text-[#172B24]">{new Date(detailJob.createdAt).toLocaleString()}</dd>
              </div>
              {detailJob.startedAt && (
                <div className="flex justify-between">
                  <dt className="text-[#64746C]">Started</dt>
                  <dd className="text-[#172B24]">{new Date(detailJob.startedAt).toLocaleString()}</dd>
                </div>
              )}
              {detailJob.completedAt && (
                <div className="flex justify-between">
                  <dt className="text-[#64746C]">Completed</dt>
                  <dd className="text-[#172B24]">{new Date(detailJob.completedAt).toLocaleString()}</dd>
                </div>
              )}
              {detailJob.safeErrorCode && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-[#DC2626]">
                  <p className="font-semibold">Sanitized Error Category</p>
                  <p className="mt-0.5 font-mono">{detailJob.safeErrorCode}</p>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Safe Retry Confirmation */}
      <ConfirmationDialog
        open={Boolean(retryTarget)}
        title="Retry Failed AI Operation"
        description={
          retryTarget
            ? `Re-queue ${retryTarget.jobType} operation (${retryTarget.id.slice(0, 8)}...)? This will execute subject to local quota limits.`
            : ''
        }
        confirmLabel="Retry Operation"
        variant="primary"
        isPending={retryMutation.isPending}
        onCancel={() => setRetryTarget(null)}
        onConfirm={() => {
          if (retryTarget) retryMutation.mutate(retryTarget.id);
        }}
      />
    </div>
  );
}

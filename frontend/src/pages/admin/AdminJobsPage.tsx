import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Briefcase,
  Eye,
  Flag,
  Loader2,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AdminJobSummaryDto, JobModerationStatus } from '../../types/phase8';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';

export default function AdminJobsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [moderationStatus, setModerationStatus] = useState<JobModerationStatus | ''>('');
  const [page, setPage] = useState(1);

  const [detailJobId, setDetailJobId] = useState<string | null>(null);
  const [modTarget, setModTarget] = useState<{
    job: AdminJobSummaryDto;
    nextStatus: JobModerationStatus;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-jobs', search, status, moderationStatus, page],
    queryFn: () =>
      adminService.getJobs({
        search: search || undefined,
        status: status || undefined,
        moderationStatus: moderationStatus || undefined,
        page,
        pageSize: 15,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['admin-job-detail', detailJobId],
    queryFn: () => adminService.getJobById(detailJobId!),
    enabled: Boolean(detailJobId),
  });

  const modMutation = useMutation({
    mutationFn: ({
      id,
      nextMod,
      reasonText,
    }: {
      id: string;
      nextMod: JobModerationStatus;
      reasonText?: string;
    }) => adminService.updateJobModeration(id, { moderationStatus: nextMod, reason: reasonText }),
    onSuccess: (updated) => {
      setModTarget(null);
      setReason('');
      setModalError(null);
      showToast(`"${updated.title}" moderation status set to ${updated.moderationStatus}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-job-detail'] });
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, 'Failed to update job moderation status.');
      setModalError(msg);
      showToast(msg, 'error');
    },
  });

  const hasFilters = Boolean(search.trim() || status || moderationStatus);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Moderation"
        description="Oversee platform job postings. Administrative moderation status operates independently of recruiter operational job status."
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by job title or company..."
            className="w-full rounded-xl border border-[#DDE7E1] py-2.5 pl-10 pr-3.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by operational status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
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
          aria-label="Filter by moderation status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
        >
          <option value="">All Moderation Statuses</option>
          <option value="Normal">Normal</option>
          <option value="UnderReview">Under Review</option>
          <option value="Restricted">Restricted</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatus('');
              setModerationStatus('');
              setPage(1);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2.5 text-xs font-semibold text-[#64746C] hover:text-[#172B24] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
        {isLoading ? (
          <div className="p-6">
            <CardListSkeleton count={5} />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(error, 'Failed to load jobs.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Briefcase}
              title="No jobs match your selected filters"
              description="Adjust your operational or moderation status filters to view postings."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  <th className="py-3.5 px-5">Job &amp; Company</th>
                  <th className="py-3.5 px-4">Operational</th>
                  <th className="py-3.5 px-4">Moderation</th>
                  <th className="py-3.5 px-4">Apps / Reports</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E1] text-sm">
                {data.items.map((j) => (
                  <tr key={j.id} className="hover:bg-[#F5F8F6]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-[#172B24]">{j.title}</p>
                      <p className="text-xs text-[#64746C]">
                        {j.companyName} ({j.companyVerificationStatus}) · {j.location || 'Remote'}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <SemanticStatusBadge status={j.status} />
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          j.moderationStatus === 'Restricted'
                            ? 'bg-red-50 text-[#DC2626] border border-red-200'
                            : j.moderationStatus === 'UnderReview'
                              ? 'bg-amber-50 text-[#D97706] border border-amber-200'
                              : 'bg-[#E8F4EE] text-[#075E46] border border-[#0D8A62]/25'
                        }`}
                      >
                        {j.moderationStatus}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#64746C]">
                      <span>{j.applicationCount} apps</span>
                      {j.pendingReportCount > 0 && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 font-semibold text-[#DC2626]">
                          <Flag className="h-3 w-3" /> {j.pendingReportCount}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailJobId(j.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </button>
                      {j.moderationStatus !== 'UnderReview' && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError(null);
                            setReason('');
                            setModTarget({ job: j, nextStatus: 'UnderReview' });
                          }}
                          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#D97706] hover:bg-amber-100 cursor-pointer"
                        >
                          Review
                        </button>
                      )}
                      {j.moderationStatus !== 'Restricted' && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError(null);
                            setReason('');
                            setModTarget({ job: j, nextStatus: 'Restricted' });
                          }}
                          className="rounded-xl border border-red-200 bg-red-50/50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100 cursor-pointer"
                        >
                          Restrict
                        </button>
                      )}
                      {j.moderationStatus !== 'Normal' && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError(null);
                            setReason('');
                            setModTarget({ job: j, nextStatus: 'Normal' });
                          }}
                          className="rounded-xl bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                        >
                          Restore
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

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#64746C]">
          <span>
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Job Details Drawer */}
      {detailJobId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#102C24]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Job moderation details"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="font-heading text-lg font-bold text-[#172B24]">Job Moderation Details</h2>
              <button
                type="button"
                onClick={() => setDetailJobId(null)}
                className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailQuery.isLoading ? (
              <CardListSkeleton count={2} />
            ) : detailQuery.isError || !detailQuery.data ? (
              <ErrorState
                message={extractApiErrorMessage(detailQuery.error, 'Could not load job details.')}
                onRetry={() => detailQuery.refetch()}
              />
            ) : (
              <div className="space-y-4 text-xs">
                <div className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 space-y-2">
                  <h3 className="font-heading text-base font-bold text-[#172B24]">
                    {detailQuery.data.title}
                  </h3>
                  <p className="text-[#64746C]">
                    {detailQuery.data.companyName} · {detailQuery.data.jobType} · {detailQuery.data.workMode}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <SemanticStatusBadge status={detailQuery.data.status} />
                    <SemanticStatusBadge status={detailQuery.data.moderationStatus} />
                  </div>
                </div>

                {detailQuery.data.moderationReason && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    <strong>Moderation Reason:</strong> {detailQuery.data.moderationReason}
                  </div>
                )}

                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[#64746C]">Description</p>
                  <p className="leading-relaxed text-[#172B24] whitespace-pre-line">
                    {detailQuery.data.description}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Moderation Confirmation Modal */}
      {modTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-mod-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 id="job-mod-modal-title" className="font-heading text-base font-bold text-[#172B24]">
                  Set Moderation Status to {modTarget.nextStatus}
                </h3>
                <p className="mt-1 text-xs text-[#64746C]">
                  {modTarget.nextStatus === 'Restricted'
                    ? 'Restricting this job hides it from public candidate search and prevents new applications while preserving recruitment history.'
                    : modTarget.nextStatus === 'UnderReview'
                      ? 'Marking this job Under Review flags it for administrative investigation.'
                      : 'Restoring Normal status allows eligible published jobs to appear publicly.'}
                </p>
              </div>
            </div>

            {modalError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                Moderation Reason / Audit Note
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Document the moderation reason..."
                className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm focus:border-[#075E46] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#DDE7E1] pt-3">
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={modMutation.isPending}
                onClick={() =>
                  modMutation.mutate({
                    id: modTarget.job.id,
                    nextMod: modTarget.nextStatus,
                    reasonText: reason.trim() || undefined,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
                  modTarget.nextStatus === 'Restricted'
                    ? 'bg-[#DC2626] hover:bg-red-700'
                    : modTarget.nextStatus === 'UnderReview'
                      ? 'bg-[#D97706] hover:bg-amber-700'
                      : 'bg-[#075E46] hover:bg-[#0D8A62]'
                }`}
              >
                {modMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm {modTarget.nextStatus}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

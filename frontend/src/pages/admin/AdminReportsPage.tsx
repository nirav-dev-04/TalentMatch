import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Flag,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { JobReportDto, JobReportReason, JobReportStatus } from '../../types/phase8';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  StatCard,
} from '../../components/ui/EmeraldPrimitives';

export default function AdminReportsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [status, setStatus] = useState<JobReportStatus | ''>('');
  const [reasonFilter, setReasonFilter] = useState<JobReportReason | ''>('');
  const [page, setPage] = useState(1);

  const [detailReport, setDetailReport] = useState<JobReportDto | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    report: JobReportDto;
    nextStatus: JobReportStatus;
  } | null>(null);
  const [resolutionMsg, setResolutionMsg] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const dashQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-reports', status, reasonFilter, page],
    queryFn: () =>
      adminService.getReports({
        status: status || undefined,
        reason: reasonFilter || undefined,
        page,
        pageSize: 15,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      nextStatus,
      message,
    }: {
      id: string;
      nextStatus: JobReportStatus;
      message?: string;
    }) => adminService.updateReportStatus(id, { status: nextStatus, resolutionMessage: message }),
    onSuccess: (updated) => {
      setActionTarget(null);
      setResolutionMsg('');
      setModalError(null);
      showToast(`Report marked as ${updated.status}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      if (detailReport?.id === updated.id) setDetailReport(updated);
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, 'Failed to update report status.');
      setModalError(msg);
      showToast(msg, 'error');
    },
  });

  const dash = dashQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Reports & Trust & Safety"
        description="Investigate candidate-submitted job reports and coordinate moderation decisions."
      />

      {dash && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Pending Reports" value={dash.pendingJobReports} icon={Flag} />
          <StatCard label="Under Review" value={dash.underReviewJobReports} icon={Eye} />
          <StatCard
            label="Total Visible"
            value={data?.totalCount ?? 0}
            sub="Matching current filters"
            icon={CheckCircle2}
          />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as JobReportStatus | '');
            setPage(1);
          }}
          aria-label="Filter by report status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
        >
          <option value="">All Report Statuses</option>
          <option value="Pending">Pending</option>
          <option value="UnderReview">Under Review</option>
          <option value="Resolved">Resolved</option>
          <option value="Dismissed">Dismissed</option>
        </select>

        <select
          value={reasonFilter}
          onChange={(e) => {
            setReasonFilter(e.target.value as JobReportReason | '');
            setPage(1);
          }}
          aria-label="Filter by report reason"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
        >
          <option value="">All Reasons</option>
          <option value="FakeJob">Fake Job</option>
          <option value="MisleadingInformation">Misleading Information</option>
          <option value="SuspiciousCompany">Suspicious Company</option>
          <option value="InappropriateContent">Inappropriate Content</option>
          <option value="Discrimination">Discrimination</option>
          <option value="Other">Other</option>
        </select>

        {(status || reasonFilter) && (
          <button
            type="button"
            onClick={() => {
              setStatus('');
              setReasonFilter('');
              setPage(1);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2.5 text-xs font-semibold text-[#64746C] hover:text-[#172B24] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Reports Table */}
      <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
        {isLoading ? (
          <div className="p-6">
            <CardListSkeleton count={4} />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(error, 'Failed to load job reports.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Flag}
              title="No reports require attention"
              description="Submitted job reports will appear here for trust and safety review."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  <th className="py-3.5 px-5">Reported Job</th>
                  <th className="py-3.5 px-4">Reason</th>
                  <th className="py-3.5 px-4">Reporter</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E1] text-sm">
                {data.items.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F5F8F6]/60">
                    <td className="py-4 px-5">
                      <p className="font-semibold text-[#172B24]">{r.jobTitle}</p>
                      <p className="text-xs text-[#64746C]">
                        {r.companyName} · Mod: {r.jobModerationStatus}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-[#172B24]">{r.reason}</td>
                    <td className="py-4 px-4 text-xs text-[#64746C]">
                      <p className="font-medium text-[#172B24]">{r.reporterName}</p>
                      <p>{r.reporterEmail}</p>
                    </td>
                    <td className="py-4 px-4">
                      <SemanticStatusBadge status={r.status} />
                    </td>
                    <td className="py-4 px-4 text-xs text-[#64746C]">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailReport(r)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Review
                      </button>
                      {r.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            statusMutation.mutate({ id: r.id, nextStatus: 'UnderReview' })
                          }
                          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#D97706] hover:bg-amber-100 cursor-pointer"
                        >
                          Start Review
                        </button>
                      )}
                      {(r.status === 'Pending' || r.status === 'UnderReview') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setModalError(null);
                              setResolutionMsg('');
                              setActionTarget({ report: r, nextStatus: 'Resolved' });
                            }}
                            className="rounded-xl bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalError(null);
                              setResolutionMsg('');
                              setActionTarget({ report: r, nextStatus: 'Dismissed' });
                            }}
                            className="rounded-xl border border-[#DDE7E1] px-3 py-1.5 text-xs font-semibold text-[#64746C] hover:bg-[#F5F8F6] cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report Investigation Drawer */}
      {detailReport && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#102C24]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Report details"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="font-heading text-lg font-bold text-[#172B24]">Report Investigation</h2>
              <button
                type="button"
                onClick={() => setDetailReport(null)}
                className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-heading text-sm font-bold text-[#172B24]">
                    {detailReport.jobTitle}
                  </span>
                  <SemanticStatusBadge status={detailReport.status} />
                </div>
                <p className="text-[#64746C]">
                  {detailReport.companyName} · Job: {detailReport.jobStatus} · Moderation:{' '}
                  {detailReport.jobModerationStatus}
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-semibold uppercase tracking-wider text-[#64746C]">
                  Reason: {detailReport.reason}
                </p>
                <p className="rounded-xl border border-[#DDE7E1] bg-white p-3.5 text-[#172B24] leading-relaxed whitespace-pre-line">
                  {detailReport.description}
                </p>
              </div>

              {detailReport.resolutionMessage && (
                <div className="rounded-xl border border-[#0D8A62]/30 bg-[#E8F4EE]/50 p-3.5">
                  <p className="font-semibold text-[#075E46]">Resolution Note</p>
                  <p className="mt-1 text-[#172B24]">{detailReport.resolutionMessage}</p>
                </div>
              )}

              <div className="pt-2">
                <Link
                  to="/admin/jobs"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                >
                  Open Job Moderation
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resolve / Dismiss Modal */}
      {actionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-action-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  actionTarget.nextStatus === 'Resolved'
                    ? 'bg-[#E8F4EE] text-[#075E46]'
                    : 'bg-[#F5F8F6] text-[#64746C]'
                }`}
              >
                {actionTarget.nextStatus === 'Resolved' ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <XCircle className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 id="report-action-title" className="font-heading text-base font-bold text-[#172B24]">
                  {actionTarget.nextStatus === 'Resolved' ? 'Resolve Report' : 'Dismiss Report'}
                </h3>
                <p className="mt-1 text-xs text-[#64746C]">
                  Update report status for <strong>{actionTarget.report.jobTitle}</strong> to{' '}
                  <strong>{actionTarget.nextStatus}</strong>.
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
                Resolution / Decision Note
              </label>
              <textarea
                rows={3}
                value={resolutionMsg}
                onChange={(e) => setResolutionMsg(e.target.value)}
                placeholder="Summarize investigation findings and action taken..."
                className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm focus:border-[#075E46] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#DDE7E1] pt-3">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: actionTarget.report.id,
                    nextStatus: actionTarget.nextStatus,
                    message: resolutionMsg.trim() || undefined,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
              >
                {statusMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm {actionTarget.nextStatus}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

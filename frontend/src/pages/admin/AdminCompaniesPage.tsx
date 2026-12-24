import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  Globe,
  Loader2,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AdminCompanySummaryDto } from '../../types/phase8';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';

type VerificationStatus = 'Pending' | 'Verified' | 'Rejected' | 'Suspended';

export default function AdminCompaniesPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const [detailCompanyId, setDetailCompanyId] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    company: AdminCompanySummaryDto;
    nextStatus: VerificationStatus;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const dashQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-companies', search, statusFilter, page],
    queryFn: () =>
      adminService.getCompanies({
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        pageSize: 15,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['admin-company-detail', detailCompanyId],
    queryFn: () => adminService.getCompanyById(detailCompanyId!),
    enabled: Boolean(detailCompanyId),
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      id,
      verificationStatus,
      reasonText,
    }: {
      id: string;
      verificationStatus: VerificationStatus;
      reasonText?: string;
    }) => adminService.verifyCompany(id, { verificationStatus, reason: reasonText }),
    onSuccess: (_, vars) => {
      setActionTarget(null);
      setReason('');
      setModalError(null);
      showToast(`Company status updated to ${vars.verificationStatus}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-company-detail'] });
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, 'Failed to update company verification status.');
      setModalError(msg);
      showToast(msg, 'error');
    },
  });

  const dash = dashQuery.data;
  const statusPills: { label: string; value: string; count?: number }[] = [
    { label: 'All Companies', value: '', count: dash?.totalCompanies },
    { label: 'Pending Queue', value: 'Pending', count: dash?.pendingCompanies },
    { label: 'Verified', value: 'Verified', count: dash?.verifiedCompanies },
    { label: 'Suspended', value: 'Suspended', count: dash?.suspendedCompanies },
    { label: 'Rejected', value: 'Rejected', count: dash?.rejectedCompanies },
  ];

  const requiresReason =
    actionTarget?.nextStatus === 'Rejected' || actionTarget?.nextStatus === 'Suspended';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Verification & Management"
        description="Review organization details, approve pending companies, and enforce platform suspension policies."
      />

      {/* Clickable Summary Filters */}
      <div className="flex flex-wrap gap-2">
        {statusPills.map((pill) => {
          const active = statusFilter === pill.value;
          return (
            <button
              key={pill.label}
              type="button"
              onClick={() => {
                setStatusFilter(pill.value);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                  : 'border-[#DDE7E1] bg-white text-[#64746C] hover:border-[#0D8A62] hover:text-[#172B24]'
              }`}
            >
              <span>{pill.label}</span>
              {typeof pill.count === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    active ? 'bg-[#075E46] text-white' : 'bg-[#F5F8F6] text-[#172B24]'
                  }`}
                >
                  {pill.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search Toolbar */}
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
            placeholder="Search by company name, industry, or location..."
            className="w-full rounded-xl border border-[#DDE7E1] py-2.5 pl-10 pr-3.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
          />
        </div>
        {(search || statusFilter) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('');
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
            <CardListSkeleton count={4} />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(error, 'Failed to load companies.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Building2}
              title={
                statusFilter === 'Pending'
                  ? 'No companies are awaiting verification'
                  : 'No companies match the selected filters'
              }
              description="Companies registered by recruiters will appear here for administrative review."
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                    <th className="py-3.5 px-5">Company</th>
                    <th className="py-3.5 px-4">Industry &amp; Location</th>
                    <th className="py-3.5 px-4">Verification</th>
                    <th className="py-3.5 px-4">Recruiters / Jobs</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE7E1] text-sm">
                  {data.items.map((c) => {
                    const initials = c.name
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0].toUpperCase())
                      .join('');
                    return (
                      <tr key={c.id} className="hover:bg-[#F5F8F6]/60">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F4EE] text-xs font-bold text-[#075E46] font-heading">
                              {initials}
                            </span>
                            <div>
                              <p className="font-semibold text-[#172B24]">{c.name}</p>
                              <p className="text-xs text-[#64746C]">{c.contactEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs text-[#64746C]">
                          <p className="font-medium text-[#172B24]">{c.industry || '—'}</p>
                          <p>{c.location || '—'}</p>
                        </td>
                        <td className="py-4 px-4">
                          <SemanticStatusBadge status={c.verificationStatus} />
                        </td>
                        <td className="py-4 px-4 text-xs text-[#64746C]">
                          {c.recruiterCount} recruiter(s) · {c.publishedJobCount}/{c.jobCount} published
                        </td>
                        <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDetailCompanyId(c.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Details
                          </button>
                          {c.verificationStatus !== 'Verified' && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setReason('');
                                setActionTarget({ company: c, nextStatus: 'Verified' });
                              }}
                              className="rounded-xl bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                            >
                              {c.verificationStatus === 'Suspended' ? 'Restore' : 'Verify'}
                            </button>
                          )}
                          {c.verificationStatus === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setReason('');
                                setActionTarget({ company: c, nextStatus: 'Rejected' });
                              }}
                              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#D97706] hover:bg-amber-100 cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                          {c.verificationStatus !== 'Suspended' && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setReason('');
                                setActionTarget({ company: c, nextStatus: 'Suspended' });
                              }}
                              className="rounded-xl border border-red-200 bg-red-50/50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100 cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#DDE7E1] lg:hidden">
              {data.items.map((c) => (
                <div key={c.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#172B24]">{c.name}</p>
                      <p className="text-xs text-[#64746C]">{c.industry} · {c.location}</p>
                    </div>
                    <SemanticStatusBadge status={c.verificationStatus} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailCompanyId(c.id)}
                      className="rounded-lg border border-[#DDE7E1] px-2.5 py-1 text-xs font-semibold text-[#172B24] cursor-pointer"
                    >
                      Details
                    </button>
                    {c.verificationStatus !== 'Verified' && (
                      <button
                        type="button"
                        onClick={() => setActionTarget({ company: c, nextStatus: 'Verified' })}
                        className="rounded-lg bg-[#075E46] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        Verify
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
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

      {/* Company Details Drawer */}
      {detailCompanyId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#102C24]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Company details"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="font-heading text-lg font-bold text-[#172B24]">Company Details</h2>
              <button
                type="button"
                onClick={() => setDetailCompanyId(null)}
                className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailQuery.isLoading ? (
              <CardListSkeleton count={2} />
            ) : detailQuery.isError || !detailQuery.data ? (
              <ErrorState
                message={extractApiErrorMessage(detailQuery.error, 'Could not load company details.')}
                onRetry={() => detailQuery.refetch()}
              />
            ) : (
              <div className="space-y-4 text-sm">
                <div className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-bold text-[#172B24]">
                      {detailQuery.data.name}
                    </h3>
                    <SemanticStatusBadge status={detailQuery.data.verificationStatus} />
                  </div>
                  <p className="text-xs text-[#64746C]">
                    {detailQuery.data.industry} · {detailQuery.data.location}
                  </p>
                  <p className="text-xs text-[#64746C]">{detailQuery.data.contactEmail}</p>
                  {detailQuery.data.website && (
                    <a
                      href={detailQuery.data.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#075E46] hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" /> {detailQuery.data.website}
                    </a>
                  )}
                </div>

                {detailQuery.data.description && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                      Description
                    </p>
                    <p className="text-xs leading-relaxed text-[#172B24] whitespace-pre-line">
                      {detailQuery.data.description}
                    </p>
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#DDE7E1] p-4 text-xs">
                  <div>
                    <dt className="text-[#64746C]">Recruiters</dt>
                    <dd className="font-bold text-[#172B24]">{detailQuery.data.recruiterCount}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64746C]">Published / Total Jobs</dt>
                    <dd className="font-bold text-[#172B24]">
                      {detailQuery.data.publishedJobCount} / {detailQuery.data.jobCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64746C]">Company Size</dt>
                    <dd className="font-medium text-[#172B24]">
                      {detailQuery.data.companySize || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64746C]">Registered</dt>
                    <dd className="text-[#172B24]">
                      {new Date(detailQuery.data.createdAt).toLocaleDateString()}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Verification Action Modal */}
      {actionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="company-verify-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  actionTarget.nextStatus === 'Verified'
                    ? 'bg-[#E8F4EE] text-[#075E46]'
                    : actionTarget.nextStatus === 'Rejected'
                      ? 'bg-amber-50 text-[#D97706]'
                      : 'bg-red-50 text-[#DC2626]'
                }`}
              >
                {actionTarget.nextStatus === 'Verified' ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <ShieldAlert className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 id="company-verify-modal-title" className="font-heading text-base font-bold text-[#172B24]">
                  Set {actionTarget.company.name} to {actionTarget.nextStatus}
                </h3>
                <p className="mt-1 text-xs text-[#64746C]">
                  {actionTarget.nextStatus === 'Verified'
                    ? 'Eligible published jobs from this company will become publicly visible to candidates. Draft, closed, and archived jobs remain unchanged.'
                    : actionTarget.nextStatus === 'Suspended'
                      ? 'Suspending this company removes its jobs from public search, blocks new applications, and restricts job publication while preserving history.'
                      : 'Rejecting verification prevents public job visibility until issues are resolved.'}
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
                Administrative Reason {requiresReason ? <span className="text-[#DC2626]">*</span> : '(Optional)'}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Provide an audit note explaining this decision..."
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
                disabled={verifyMutation.isPending || (requiresReason && !reason.trim())}
                onClick={() =>
                  verifyMutation.mutate({
                    id: actionTarget.company.id,
                    verificationStatus: actionTarget.nextStatus,
                    reasonText: reason.trim() || undefined,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
                  actionTarget.nextStatus === 'Verified'
                    ? 'bg-[#075E46] hover:bg-[#0D8A62]'
                    : actionTarget.nextStatus === 'Rejected'
                      ? 'bg-[#D97706] hover:bg-amber-700'
                      : 'bg-[#DC2626] hover:bg-red-700'
                }`}
              >
                {verifyMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm {actionTarget.nextStatus}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

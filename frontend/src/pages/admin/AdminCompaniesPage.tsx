import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Search } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AdminCompanySummaryDto } from '../../types/phase8';

export default function AdminCompaniesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionCompany, setActionCompany] = useState<{
    company: AdminCompanySummaryDto;
    targetStatus: 'Verified' | 'Rejected' | 'Suspended';
  } | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-companies', search, status, page],
    queryFn: () =>
      adminService.getCompanies({
        search: search || undefined,
        status: status || undefined,
        page,
        pageSize: 20,
      }),
  });

  const errorStatus = (error as { response?: { status?: number } } | null)?.response?.status;
  const errorMessage = isError
    ? errorStatus === 401 || errorStatus === 403
      ? 'Authorization failure: Admin access is required to view companies.'
      : extractApiErrorMessage(error, 'Failed to load companies from the server.')
    : null;

  const { data: detail } = useQuery({
    queryKey: ['admin-company-detail', selectedId],
    queryFn: () => adminService.getCompanyById(selectedId!),
    enabled: !!selectedId,
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      id,
      verificationStatus,
      reasonText,
    }: {
      id: string;
      verificationStatus: 'Verified' | 'Rejected' | 'Suspended';
      reasonText?: string;
    }) => adminService.verifyCompany(id, { verificationStatus, reason: reasonText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
      queryClient.invalidateQueries({ queryKey: ['admin-company-detail'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setActionCompany(null);
      setReason('');
      setFeedback('Company verification status updated.');
    },
    onError: (err: any) => {
      setFeedback(err?.response?.data?.detail || 'Failed to update company status.');
    },
  });

  const badgeClass = (s: string) => {
    switch (s) {
      case 'Verified':
        return 'bg-emerald-50 text-emerald-700';
      case 'Suspended':
      case 'Rejected':
        return 'bg-red-50 text-red-700';
      default:
        return 'bg-amber-50 text-amber-700';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Company Verification & Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review registered companies, verify pending profiles, or suspend/restore accounts.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search company name, industry, or email..."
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
          <option value="">All Verification Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Verified">Verified</option>
          <option value="Rejected">Rejected</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading companies...</div>
        ) : isError ? (
          <div className="p-6 text-center text-sm text-red-700 bg-red-50 rounded-xl border border-red-200">
            {errorMessage}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No companies found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Industry / Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Recruiters</th>
                  <th className="px-4 py-3">Jobs</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.contactEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.industry || '—'} · {c.location || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeClass(c.verificationStatus)}`}>
                        {c.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{c.recruiterCount}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {c.jobCount} ({c.publishedJobCount} pub.)
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Details
                        </button>
                        {(c.verificationStatus === 'Pending' || c.verificationStatus === 'Rejected') && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionCompany({ company: c, targetStatus: 'Verified' });
                              setReason('');
                            }}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            Verify
                          </button>
                        )}
                        {c.verificationStatus === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionCompany({ company: c, targetStatus: 'Rejected' });
                              setReason('');
                            }}
                            className="rounded bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700"
                          >
                            Reject
                          </button>
                        )}
                        {c.verificationStatus === 'Verified' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionCompany({ company: c, targetStatus: 'Suspended' });
                              setReason('');
                            }}
                            className="rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Suspend
                          </button>
                        )}
                        {c.verificationStatus === 'Suspended' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionCompany({ company: c, targetStatus: 'Verified' });
                              setReason('');
                            }}
                            className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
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
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-semibold text-slate-900">{detail.name}</h2>
            </div>
            <p className="mt-2 text-sm text-slate-600">{detail.description || 'No description provided.'}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="font-medium">{detail.verificationStatus}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Contact Email</dt>
                <dd>{detail.contactEmail}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Website</dt>
                <dd>{detail.website || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Size</dt>
                <dd>{detail.companySize || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Recruiters</dt>
                <dd>{detail.recruiterCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Jobs</dt>
                <dd>{detail.jobCount} ({detail.publishedJobCount} published)</dd>
              </div>
            </dl>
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

      {actionCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Set {actionCompany.company.name} to {actionCompany.targetStatus}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {actionCompany.targetStatus === 'Rejected' || actionCompany.targetStatus === 'Suspended'
                ? 'An administrative reason is required and will be logged and sent to company recruiters.'
                : 'Optionally add a note for the audit log.'}
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Administrative reason..."
              className="mt-4 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionCompany(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  verifyMutation.isPending ||
                  ((actionCompany.targetStatus === 'Rejected' || actionCompany.targetStatus === 'Suspended') &&
                    !reason.trim())
                }
                onClick={() =>
                  verifyMutation.mutate({
                    id: actionCompany.company.id,
                    verificationStatus: actionCompany.targetStatus,
                    reasonText: reason.trim() || undefined,
                  })
                }
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {verifyMutation.isPending ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

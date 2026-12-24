import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Eye,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AdminUserSummaryDto } from '../../types/phase8';
import { useAuth } from '../../features/auth/AuthContext';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  StatCard,
} from '../../components/ui/EmeraldPrimitives';

function RolePill({ role }: { role: string }) {
  const cls =
    role === 'Admin'
      ? 'bg-[#102C24] text-white'
      : role === 'Recruiter'
        ? 'bg-[#E8F4EE] text-[#075E46] border border-[#0D8A62]/25'
        : 'bg-[#F5F8F6] text-[#172B24] border border-[#DDE7E1]';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {role}
    </span>
  );
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [page, setPage] = useState(1);

  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminUserSummaryDto | null>(null);
  const [reason, setReason] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const isActiveParam =
    statusFilter === 'all' ? undefined : statusFilter === 'active';

  const dashQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminService.getDashboard,
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-users', search, role, statusFilter, page],
    queryFn: () =>
      adminService.getUsers({
        search: search || undefined,
        role: role || undefined,
        isActive: isActiveParam,
        page,
        pageSize: 15,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['admin-user-detail', detailUserId],
    queryFn: () => adminService.getUserById(detailUserId!),
    enabled: Boolean(detailUserId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive, reasonText }: { id: string; isActive: boolean; reasonText?: string }) =>
      adminService.updateUserStatus(id, { isActive, reason: reasonText }),
    onSuccess: (updated) => {
      setConfirmTarget(null);
      setReason('');
      setModalError(null);
      showToast(
        `${updated.fullName} has been ${updated.isActive ? 'reactivated' : 'suspended'}.`,
        'success'
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-user-detail'] });
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, 'Failed to update user account status.');
      setModalError(msg);
      showToast(msg, 'error');
    },
  });

  const hasFilters = Boolean(search.trim() || role || statusFilter !== 'all');
  const dash = dashQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Search platform accounts, inspect roles, and suspend or restore access with full audit logging."
      />

      {dash && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard label="Total Users" value={dash.totalUsers} icon={Users} />
          <StatCard label="Candidates" value={dash.totalCandidates} icon={Users} />
          <StatCard label="Recruiters" value={dash.totalRecruiters} icon={Users} />
          <StatCard label="Active" value={dash.activeAccounts} icon={UserCheck} />
          <StatCard label="Suspended" value={dash.suspendedAccounts} icon={UserX} />
        </div>
      )}

      {/* Search & Filters */}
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
            placeholder="Search by full name or email..."
            className="w-full rounded-xl border border-[#DDE7E1] py-2.5 pl-10 pr-3.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
          />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by role"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
        >
          <option value="">All Roles</option>
          <option value="Candidate">Candidate</option>
          <option value="Recruiter">Recruiter</option>
          <option value="Admin">Admin</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | 'active' | 'suspended');
            setPage(1);
          }}
          aria-label="Filter by account status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setRole('');
              setStatusFilter('all');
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
              message={extractApiErrorMessage(error, 'Failed to load users.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title="No users match your search"
              description="Try clearing or adjusting your role, status, or search filters."
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                    <th className="py-3.5 px-5">User</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Account Status</th>
                    <th className="py-3.5 px-4">Registered</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE7E1] text-sm">
                  {data.items.map((u) => {
                    const initials = u.fullName
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0].toUpperCase())
                      .join('');
                    const isSelf = currentUser?.email === u.email;
                    const isProtectedAdmin = u.role === 'Admin';

                    return (
                      <tr key={u.id} className="hover:bg-[#F5F8F6]/60">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F4EE] text-xs font-bold text-[#075E46] font-heading">
                              {initials}
                            </span>
                            <div>
                              <p className="font-semibold text-[#172B24]">{u.fullName}</p>
                              <p className="text-xs text-[#64746C]">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <RolePill role={u.role} />
                        </td>
                        <td className="py-3.5 px-4">
                          <SemanticStatusBadge status={u.isActive ? 'Completed' : 'Failed'} />
                          <span className="ml-2 text-xs font-medium text-[#64746C]">
                            {u.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#64746C]">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDetailUserId(u.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Details
                          </button>
                          {!isProtectedAdmin && !isSelf && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setReason('');
                                setConfirmTarget(u);
                              }}
                              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                                u.isActive
                                  ? 'border border-red-200 bg-red-50/50 text-[#DC2626] hover:bg-red-100'
                                  : 'bg-[#075E46] text-white hover:bg-[#0D8A62]'
                              }`}
                            >
                              {u.isActive ? 'Suspend' : 'Reactivate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#DDE7E1] lg:hidden">
              {data.items.map((u) => (
                <div key={u.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#172B24]">{u.fullName}</p>
                      <p className="text-xs text-[#64746C]">{u.email}</p>
                    </div>
                    <RolePill role={u.role} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className={u.isActive ? 'font-semibold text-[#075E46]' : 'font-semibold text-[#DC2626]'}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailUserId(u.id)}
                      className="font-semibold text-[#075E46] hover:underline cursor-pointer"
                    >
                      View Details
                    </button>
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
            Page {data.page} of {data.totalPages} ({data.totalCount} users)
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

      {/* User Details Drawer */}
      {detailUserId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#102C24]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="User details"
        >
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="font-heading text-lg font-bold text-[#172B24]">User Details</h2>
              <button
                type="button"
                onClick={() => setDetailUserId(null)}
                className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailQuery.isLoading ? (
              <CardListSkeleton count={2} />
            ) : detailQuery.isError || !detailQuery.data ? (
              <ErrorState
                message={extractApiErrorMessage(detailQuery.error, 'Could not load user details.')}
                onRetry={() => detailQuery.refetch()}
              />
            ) : (
              <div className="space-y-4 text-sm">
                <div className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-heading font-bold text-[#172B24]">{detailQuery.data.fullName}</p>
                    <RolePill role={detailQuery.data.role} />
                  </div>
                  <p className="text-xs text-[#64746C]">{detailQuery.data.email}</p>
                  <p className="text-xs font-semibold">
                    Status:{' '}
                    <span className={detailQuery.data.isActive ? 'text-[#075E46]' : 'text-[#DC2626]'}>
                      {detailQuery.data.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </p>
                </div>

                <dl className="space-y-2.5 text-xs">
                  {detailQuery.data.companyName && (
                    <div className="flex justify-between">
                      <dt className="text-[#64746C]">Company</dt>
                      <dd className="font-semibold text-[#172B24]">{detailQuery.data.companyName}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[#64746C]">Active Refresh Tokens</dt>
                    <dd className="font-semibold text-[#172B24]">
                      {detailQuery.data.activeRefreshTokensCount}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64746C]">Registered</dt>
                    <dd className="text-[#172B24]">
                      {new Date(detailQuery.data.createdAt).toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64746C]">Last Updated</dt>
                    <dd className="text-[#172B24]">
                      {new Date(detailQuery.data.updatedAt).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Suspend / Reactivate Confirmation Modal */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-status-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  confirmTarget.isActive ? 'bg-red-50 text-[#DC2626]' : 'bg-[#E8F4EE] text-[#075E46]'
                }`}
              >
                {confirmTarget.isActive ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
              </div>
              <div>
                <h3 id="user-status-modal-title" className="font-heading text-base font-bold text-[#172B24]">
                  {confirmTarget.isActive ? 'Suspend User Account' : 'Reactivate User Account'}
                </h3>
                <p className="mt-1 text-xs text-[#64746C]">
                  {confirmTarget.isActive
                    ? `Suspending ${confirmTarget.fullName} revokes active refresh tokens and blocks protected API access.`
                    : `Restoring ${confirmTarget.fullName} allows them to sign in and resume platform access.`}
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
                Administrative Reason / Audit Note
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Document the reason for this account status change..."
                className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm focus:border-[#075E46] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#DDE7E1] pt-3">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: confirmTarget.id,
                    isActive: !confirmTarget.isActive,
                    reasonText: reason.trim() || undefined,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
                  confirmTarget.isActive ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#075E46] hover:bg-[#0D8A62]'
                }`}
              >
                {statusMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {confirmTarget.isActive ? 'Confirm Suspend' : 'Confirm Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Eye, ShieldCheck, X } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { AuditLogDto } from '../../types/phase8';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';

export default function AdminAuditLogsPage() {
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-audit-logs', action, entityType, startDate, endDate, page],
    queryFn: () =>
      adminService.getAuditLogs({
        action: action || undefined,
        entityType: entityType || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        pageSize: 20,
      }),
  });

  const hasFilters = Boolean(action.trim() || entityType.trim() || startDate || endDate);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Append-only security and administrative activity trail. Audit records cannot be modified or deleted."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D8A62]/25 bg-[#E8F4EE] px-3 py-1.5 text-xs font-semibold text-[#075E46]">
            <ShieldCheck className="h-3.5 w-3.5" /> Append-Only Integrity
          </span>
        }
      />

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:grid-cols-4">
        <input
          type="text"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by action..."
          className="rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
        />
        <input
          type="text"
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by resource type..."
          className="rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
        />
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          aria-label="Start date"
          className="rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24]"
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            aria-label="End date"
            className="flex-1 rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm text-[#172B24]"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setAction('');
                setEntityType('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
              aria-label="Clear filters"
              className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3 text-xs font-semibold text-[#64746C] hover:text-[#172B24] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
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
              message={extractApiErrorMessage(error, 'Failed to load audit logs.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ClipboardList}
              title="No audit events match the selected filters"
              description="Administrative actions will be recorded here automatically."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-4">Actor</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Resource</th>
                  <th className="py-3.5 px-4">Summary</th>
                  <th className="py-3.5 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E1] text-sm">
                {data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F5F8F6]/60">
                    <td className="py-3.5 px-5 text-xs text-[#64746C] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#172B24]">
                      {log.actorEmail ?? 'System'}
                    </td>
                    <td className="py-3.5 px-4">
                      <SemanticStatusBadge status={log.action} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64746C]">
                      <span className="font-semibold text-[#172B24]">{log.entityType}</span>
                      {log.entityId && (
                        <span className="ml-1 font-mono text-[11px]">
                          ({log.entityId.slice(0, 8)}...)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#172B24] max-w-xs truncate">
                      {log.summary}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </button>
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
            Page {data.page} of {data.totalPages} ({data.totalCount} events)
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

      {/* Audit Event Details Drawer */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#102C24]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Audit event details"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="font-heading text-lg font-bold text-[#172B24]">Audit Event Details</h2>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Event ID</dt>
                <dd className="font-mono text-[#172B24]">{selectedLog.id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Actor</dt>
                <dd className="font-semibold text-[#172B24]">{selectedLog.actorEmail ?? 'System'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Action</dt>
                <dd>
                  <SemanticStatusBadge status={selectedLog.action} />
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Resource</dt>
                <dd className="text-[#172B24]">
                  {selectedLog.entityType} {selectedLog.entityId ? `(${selectedLog.entityId})` : ''}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64746C]">Timestamp</dt>
                <dd className="text-[#172B24]">{new Date(selectedLog.createdAt).toLocaleString()}</dd>
              </div>

              <div className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3.5 space-y-1">
                <dt className="font-semibold text-[#64746C]">Summary</dt>
                <dd className="text-[#172B24]">{selectedLog.summary}</dd>
              </div>

              {selectedLog.previousValue && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1">
                  <dt className="font-semibold text-[#D97706]">Previous State</dt>
                  <dd className="font-mono text-[#172B24] break-all">{selectedLog.previousValue}</dd>
                </div>
              )}

              {selectedLog.newValue && (
                <div className="rounded-xl border border-[#0D8A62]/30 bg-[#E8F4EE]/50 p-3.5 space-y-1">
                  <dt className="font-semibold text-[#075E46]">Updated State</dt>
                  <dd className="font-mono text-[#172B24] break-all">{selectedLog.newValue}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}

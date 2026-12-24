import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { adminService } from '../../services/phase8Service';
import type { JobReportDto, JobReportReason, JobReportStatus } from '../../types/phase8';

export default function AdminReportsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<JobReportStatus | ''>('');
  const [reason, setReason] = useState<JobReportReason | ''>('');
  const [page, setPage] = useState(1);
  const [selectedReport, setSelectedReport] = useState<JobReportDto | null>(null);
  const [nextStatus, setNextStatus] = useState<JobReportStatus>('UnderReview');
  const [resolutionMessage, setResolutionMessage] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-reports', status, reason, page],
    queryFn: () =>
      adminService.getReports({
        status: status || undefined,
        reason: reason || undefined,
        page,
        pageSize: 20,
      }),
  });

  const errorStatus = (error as { response?: { status?: number } } | null)?.response?.status;
  const errorMessage = isError
    ? errorStatus === 401 || errorStatus === 403
      ? 'Authorization failure: Admin access is required to view reports.'
      : extractApiErrorMessage(error, 'Failed to load job reports from the server.')
    : null;

  const updateMutation = useMutation({
    mutationFn: ({ id, targetStatus, msg }: { id: string; targetStatus: JobReportStatus; msg?: string }) =>
      adminService.updateReportStatus(id, { status: targetStatus, resolutionMessage: msg }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setSelectedReport(null);
      setResolutionMessage('');
      setFeedback('Job report updated.');
    },
    onError: (err: any) => {
      setFeedback(err?.response?.data?.detail || 'Failed to update report.');
    },
  });

  const restrictJobMutation = useMutation({
    mutationFn: ({ jobId, msg }: { jobId: string; msg: string }) =>
      adminService.updateJobModeration(jobId, { moderationStatus: 'Restricted', reason: msg }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      setFeedback('Reported job has been restricted.');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Investigate user-submitted reports and decide whether to resolve, dismiss, or restrict listings.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as JobReportStatus | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Report Statuses</option>
          <option value="Pending">Pending</option>
          <option value="UnderReview">UnderReview</option>
          <option value="Resolved">Resolved</option>
          <option value="Dismissed">Dismissed</option>
        </select>
        <select
          value={reason}
          onChange={(e) => {
            setReason(e.target.value as JobReportReason | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Reasons</option>
          <option value="FakeJob">FakeJob</option>
          <option value="MisleadingInformation">MisleadingInformation</option>
          <option value="SuspiciousCompany">SuspiciousCompany</option>
          <option value="InappropriateContent">InappropriateContent</option>
          <option value="Discrimination">Discrimination</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading reports...</div>
        ) : isError ? (
          <div className="p-6 text-center text-sm text-red-700 bg-red-50 rounded-xl border border-red-200">
            {errorMessage}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No reports found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Job / Company</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reported</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{r.jobTitle}</p>
                      <p className="text-xs text-slate-500">
                        {r.companyName} · Moderation: {r.jobModerationStatus}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.reason}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{r.reporterName}</p>
                      <p className="text-xs text-slate-500">{r.reporterEmail}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">{r.status}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Link
                          to={`/jobs/${r.jobId}`}
                          className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Open Job
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReport(r);
                            setNextStatus(r.status === 'Pending' ? 'UnderReview' : 'Resolved');
                            setResolutionMessage(r.resolutionMessage || '');
                          }}
                          className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                        >
                          Review
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Review Job Report</h2>
            <p className="mt-1 text-sm text-slate-600">
              {selectedReport.jobTitle} ({selectedReport.companyName}) — {selectedReport.reason}
            </p>
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              {selectedReport.description}
            </div>

            {selectedReport.status === 'Pending' || selectedReport.status === 'UnderReview' ? (
              <div className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">New Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as JobReportStatus)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {selectedReport.status === 'Pending' && <option value="UnderReview">UnderReview</option>}
                    <option value="Resolved">Resolved</option>
                    <option value="Dismissed">Dismissed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Resolution Note</label>
                  <textarea
                    rows={3}
                    value={resolutionMessage}
                    onChange={(e) => setResolutionMessage(e.target.value)}
                    placeholder="Optional admin resolution message..."
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 pt-2">
                  {selectedReport.jobModerationStatus !== 'Restricted' && (
                    <button
                      type="button"
                      disabled={restrictJobMutation.isPending}
                      onClick={() =>
                        restrictJobMutation.mutate({
                          jobId: selectedReport.jobId,
                          msg: `Restricted following report (${selectedReport.reason}).`,
                        })
                      }
                      className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Restrict Job Listing
                    </button>
                  )}
                  <div className="ml-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedReport(null)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() =>
                        updateMutation.mutate({
                          id: selectedReport.id,
                          targetStatus: nextStatus,
                          msg: resolutionMessage.trim() || undefined,
                        })
                      }
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      {updateMutation.isPending ? 'Saving...' : 'Update Report'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

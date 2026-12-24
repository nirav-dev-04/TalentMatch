import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Clock,
  FileText,
  Loader2,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { StatusBadge } from './CandidateApplicationsPage';

export function CandidateApplicationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [confirmReapply, setConfirmReapply] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: app, isLoading, isError, error } = useQuery({
    queryKey: ['candidate-application', id],
    queryFn: () => applicationService.getCandidateApplicationById(id!),
    enabled: Boolean(id),
  });

  const withdrawMutation = useMutation({
    mutationFn: () => applicationService.withdraw(id!),
    onSuccess: () => {
      setConfirmWithdraw(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['candidate-application', id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
    },
    onError: (err) => {
      setConfirmWithdraw(false);
      setErrorMsg(extractApiErrorMessage(err, 'Unable to withdraw application.'));
    },
  });

  const reapplyMutation = useMutation({
    mutationFn: () => applicationService.reapply(id!),
    onSuccess: () => {
      setConfirmReapply(false);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['candidate-application', id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
      if (app?.jobId) {
        void queryClient.invalidateQueries({ queryKey: ['public-job', app.jobId] });
      }
    },
    onError: (err) => {
      setConfirmReapply(false);
      setErrorMsg(extractApiErrorMessage(err, 'Unable to reapply for this job.'));
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  if (isError || !app) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-[#DC2626]">
        {extractApiErrorMessage(error, 'Application not found.')}
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        to="/candidate/applications"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#111827]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Applications
      </Link>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-semibold text-[#111827]">{app.jobTitle}</h1>
              <StatusBadge status={app.status} />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-4 h-4 text-slate-400" />
                {app.companyName}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-slate-400" />
                {app.jobLocation}
              </span>
              <span>{app.jobType} · {app.workMode}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {app.canReapply && (
              <button
                type="button"
                onClick={() => setConfirmReapply(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reapply
              </button>
            )}
            {app.canWithdraw && (
              <button
                type="button"
                onClick={() => setConfirmWithdraw(true)}
                className="px-4 py-2 rounded-xl border border-red-200 text-[#DC2626] hover:bg-red-50 text-xs font-medium cursor-pointer"
              >
                Withdraw Application
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>
              <strong>Submitted:</strong> {new Date(app.appliedAt).toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-400" />
            <span>
              <strong>Submitted Resume:</strong> {app.resumeFileName}
            </span>
          </div>
        </div>

        {app.coverLetter && (
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[#111827]">Cover Letter</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{app.coverLetter}</p>
          </div>
        )}

        <div className="space-y-3 pt-2 border-t border-slate-200">
          <h2 className="text-sm font-semibold text-[#111827]">Status Timeline</h2>
          <ol className="space-y-3">
            {app.history.map((h) => (
              <li key={h.id} className="flex items-start gap-3 text-sm">
                <div className="h-2.5 w-2.5 rounded-full bg-[#4F46E5] mt-1.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#111827]">
                    {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                  </p>
                  {h.publicMessage && <p className="text-xs text-slate-600">{h.publicMessage}</p>}
                  <p className="text-xs text-slate-400">{new Date(h.changedAt).toLocaleString()}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {confirmWithdraw && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Withdraw Application?</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to withdraw your application for <strong>{app.jobTitle}</strong>? Your application will be marked as Withdrawn and can be reapplied while the job remains open.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmWithdraw(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={withdrawMutation.isPending}
                onClick={() => withdrawMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-[#DC2626] text-white text-sm font-medium hover:bg-red-700 cursor-pointer disabled:opacity-60"
              >
                {withdrawMutation.isPending ? 'Withdrawing...' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmReapply && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Reapply for {app.jobTitle}?</h3>
            <p className="text-sm text-slate-600">
              Your application will transition from Withdrawn back to Applied using your resume ({app.resumeFileName}), and all previous status history will be preserved.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReapply(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reapplyMutation.isPending}
                onClick={() => reapplyMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA] cursor-pointer disabled:opacity-60"
              >
                {reapplyMutation.isPending ? 'Reapplying...' : 'Confirm Reapply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

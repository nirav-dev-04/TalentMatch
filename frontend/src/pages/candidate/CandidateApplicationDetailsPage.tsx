import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CardListSkeleton,
  ConfirmationDialog,
  ErrorState,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';

export function CandidateApplicationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [confirmReapply, setConfirmReapply] = useState(false);

  const { data: app, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['candidate-application', id],
    queryFn: () => applicationService.getCandidateApplicationById(id!),
    enabled: Boolean(id),
  });

  const withdrawMutation = useMutation({
    mutationFn: () => applicationService.withdraw(id!),
    onSuccess: () => {
      setConfirmWithdraw(false);
      showToast('Application withdrawn.');
      void queryClient.invalidateQueries({ queryKey: ['candidate-application', id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
      if (app?.jobId) {
        void queryClient.invalidateQueries({ queryKey: ['public-job', app.jobId] });
      }
    },
    onError: (err) => {
      setConfirmWithdraw(false);
      showToast(extractApiErrorMessage(err, 'Unable to withdraw application.'), 'error');
    },
  });

  const reapplyMutation = useMutation({
    mutationFn: () => applicationService.reapply(id!),
    onSuccess: () => {
      setConfirmReapply(false);
      showToast('Application reapplied successfully.');
      void queryClient.invalidateQueries({ queryKey: ['candidate-application', id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
      if (app?.jobId) {
        void queryClient.invalidateQueries({ queryKey: ['public-job', app.jobId] });
      }
    },
    onError: (err) => {
      setConfirmReapply(false);
      showToast(extractApiErrorMessage(err, 'Unable to reapply for this job.'), 'error');
    },
  });

  if (isLoading) {
    return <CardListSkeleton count={2} />;
  }

  if (isError || !app) {
    return (
      <ErrorState
        message={extractApiErrorMessage(error, 'Application not found.')}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        to="/candidate/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Applications
      </Link>

      {/* Header Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-extrabold text-[#172B24]">{app.jobTitle}</h1>
              <SemanticStatusBadge status={app.status} />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-[#64746C]">
              <span className="inline-flex items-center gap-1 font-medium text-[#172B24]">
                <Building2 className="h-4 w-4 text-[#075E46]" />
                {app.companyName}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {app.jobLocation}
              </span>
              <span>
                {app.jobType} · {app.workMode}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={`/candidate/jobs/${app.jobId}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Job
            </Link>
            {app.canReapply && (
              <button
                type="button"
                onClick={() => setConfirmReapply(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reapply
              </button>
            )}
            {app.canWithdraw && (
              <button
                type="button"
                onClick={() => setConfirmWithdraw(true)}
                className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
              >
                Withdraw Application
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 text-xs sm:grid-cols-2">
          <div className="flex items-center gap-2 text-[#172B24]">
            <Clock className="h-4 w-4 text-[#075E46]" />
            <span>
              <strong>Submitted:</strong> {new Date(app.appliedAt).toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[#172B24]">
            <FileText className="h-4 w-4 text-[#075E46]" />
            <span>
              <strong>Submitted Resume:</strong> {app.resumeFileName}
            </span>
          </div>
        </div>

        {app.coverLetter && (
          <div className="space-y-1.5 border-t border-[#DDE7E1] pt-4">
            <h2 className="font-heading text-sm font-bold text-[#172B24]">Cover Letter</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#64746C]">
              {app.coverLetter}
            </p>
          </div>
        )}

        {/* Vertical Status Timeline */}
        <div className="space-y-4 border-t border-[#DDE7E1] pt-5">
          <h2 className="font-heading text-sm font-bold text-[#172B24]">Status Timeline</h2>
          <ol className="relative space-y-5 border-l-2 border-[#DDE7E1] pl-5 ml-2">
            {app.history.map((h, idx) => (
              <motion.li
                key={h.id}
                initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.05 }}
                className="relative"
              >
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-[#075E46] ring-2 ring-[#E8F4EE]" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#172B24]">
                    {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                  </p>
                  {h.publicMessage && <p className="text-xs text-[#64746C]">{h.publicMessage}</p>}
                  <p className="text-[11px] text-[#64746C]">
                    {new Date(h.changedAt).toLocaleString()}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>

      <ConfirmationDialog
        open={confirmWithdraw}
        title="Withdraw Application?"
        description={`Are you sure you want to withdraw your application for ${app.jobTitle}? Your application will be marked as Withdrawn and you can reapply later if the job remains open.`}
        confirmLabel="Confirm Withdraw"
        loadingLabel="Withdrawing..."
        variant="danger"
        isPending={withdrawMutation.isPending}
        onConfirm={() => withdrawMutation.mutate()}
        onCancel={() => setConfirmWithdraw(false)}
      />

      <ConfirmationDialog
        open={confirmReapply}
        title={`Reapply for ${app.jobTitle}?`}
        description={`Your application will transition from Withdrawn back to Applied using your resume (${app.resumeFileName}), and all previous status history will be preserved.`}
        confirmLabel="Confirm Reapply"
        loadingLabel="Reapplying..."
        isPending={reapplyMutation.isPending}
        onConfirm={() => reapplyMutation.mutate()}
        onCancel={() => setConfirmReapply(false)}
      />
    </div>
  );
}

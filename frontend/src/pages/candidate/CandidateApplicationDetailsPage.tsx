import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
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
import { interviewService } from '../../services/interviewService';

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

  const { data: allInterviews = [] } = useQuery({
    queryKey: ['candidate-interviews'],
    queryFn: interviewService.getCandidateInterviews,
    enabled: Boolean(id),
  });

  const { data: allOffers = [] } = useQuery({
    queryKey: ['candidate-offers'],
    queryFn: interviewService.getCandidateOffers,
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

  const appInterviews = allInterviews.filter((i) => i.applicationId === app.id);
  const appOffers = allOffers.filter((o) => o.applicationId === app.id);

  return (
    <div className="space-y-6">
      <Link
        to="/candidate/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Applications
      </Link>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Main Column: Application Details, Resume, Cover Letter & Status Timeline */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 space-y-5">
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
        </div>

        {/* Contextual Column: Actions, Interviews, Offers */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 space-y-3">
              <h2 className="font-heading text-sm font-bold text-[#172B24]">Application Actions</h2>
              <Link
                to={`/candidate/jobs/${app.jobId}`}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Job Posting
              </Link>
              {app.canReapply && (
                <button
                  type="button"
                  onClick={() => setConfirmReapply(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reapply for This Role
                </button>
              )}
              {app.canWithdraw && (
                <button
                  type="button"
                  onClick={() => setConfirmWithdraw(true)}
                  className="w-full rounded-xl border border-red-200 px-4 py-2.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
                >
                  Withdraw Application
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-[#172B24]">
                  <Calendar className="h-4 w-4 text-[#075E46]" />
                  Interviews ({appInterviews.length})
                </h2>
                <Link to="/candidate/interviews" className="text-xs font-semibold text-[#075E46] hover:underline">
                  All
                </Link>
              </div>
              {appInterviews.length === 0 ? (
                <p className="text-xs text-[#64746C]">
                  No interviews scheduled for this application yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {appInterviews.map((iv) => (
                    <div key={iv.id} className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#172B24]">
                          {iv.roundName} (Round {iv.roundNumber})
                        </span>
                        <SemanticStatusBadge status={iv.status} />
                      </div>
                      <p className="text-[#64746C]">
                        {new Date(iv.scheduledStartAt).toLocaleString()} · {iv.interviewType}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-[#172B24]">
                  <Award className="h-4 w-4 text-[#075E46]" />
                  Offers ({appOffers.length})
                </h2>
                <Link to="/candidate/offers" className="text-xs font-semibold text-[#075E46] hover:underline">
                  All
                </Link>
              </div>
              {appOffers.length === 0 ? (
                <p className="text-xs text-[#64746C]">
                  No offers issued for this application yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {appOffers.map((off) => (
                    <div key={off.id} className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#172B24]">{off.positionTitle}</span>
                        <SemanticStatusBadge status={off.status} />
                      </div>
                      <p className="text-[#64746C]">
                        Deadline: {new Date(off.responseDeadline).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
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

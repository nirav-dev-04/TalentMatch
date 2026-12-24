import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Phone,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { interviewService } from '../../services/interviewService';
import { recruiterService } from '../../services/recruiterService';
import type { Interview, InterviewRecommendation, InterviewStatus } from '../../types/interviews';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';

export function RecruiterInterviewsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [upcomingOnly, setUpcomingOnly] = useState<boolean>(true);
  const [jobId, setJobId] = useState('');
  const [status, setStatus] = useState<InterviewStatus | ''>('');
  const [cancelTarget, setCancelTarget] = useState<Interview | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);

  const [strengths, setStrengths] = useState('');
  const [improvementAreas, setImprovementAreas] = useState('');
  const [comments, setComments] = useState('');
  const [overallRating, setOverallRating] = useState(4);
  const [recommendation, setRecommendation] =
    useState<InterviewRecommendation>('ProceedToNextRound');

  const { data: jobsData } = useQuery({
    queryKey: ['recruiter-jobs-dropdown'],
    queryFn: () => recruiterService.getRecruiterJobs({ pageSize: 50 }),
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['recruiter-interviews', jobId, status, upcomingOnly],
    queryFn: () => interviewService.getRecruiterInterviews({ jobId, status, upcomingOnly }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-interviews'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
  };

  const completeMutation = useMutation({
    mutationFn: interviewService.complete,
    onSuccess: () => {
      showToast('Interview marked as completed.', 'success');
      invalidate();
    },
    onError: (err) => showToast(extractApiErrorMessage(err, 'Failed to complete interview.'), 'error'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => interviewService.cancel(id, 'Cancelled by recruiter'),
    onSuccess: () => {
      setCancelTarget(null);
      showToast('Interview cancelled.', 'success');
      invalidate();
    },
    onError: (err) => {
      setCancelTarget(null);
      showToast(extractApiErrorMessage(err, 'Failed to cancel interview.'), 'error');
    },
  });

  const noShowMutation = useMutation({
    mutationFn: interviewService.markNoShow,
    onSuccess: () => {
      showToast('Interview marked as no-show.', 'success');
      invalidate();
    },
    onError: (err) => showToast(extractApiErrorMessage(err, 'Failed to mark no-show.'), 'error'),
  });

  const feedbackMutation = useMutation({
    mutationFn: () =>
      interviewService.addFeedback(feedbackTarget!.id, {
        overallRating,
        strengths,
        improvementAreas,
        comments,
        recommendation,
      }),
    onSuccess: () => {
      setFeedbackTarget(null);
      setStrengths('');
      setImprovementAreas('');
      setComments('');
      showToast('Private interview feedback saved.', 'success');
      invalidate();
    },
    onError: (err) => showToast(extractApiErrorMessage(err, 'Failed to submit feedback.'), 'error'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interviews"
        description="Manage upcoming and past interview rounds, candidate attendance, and private evaluation feedback."
        actions={
          <div className="inline-flex rounded-xl border border-[#DDE7E1] bg-white p-1">
            <button
              type="button"
              onClick={() => setUpcomingOnly(true)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                upcomingOnly
                  ? 'bg-[#075E46] text-white'
                  : 'text-[#64746C] hover:text-[#172B24]'
              }`}
            >
              Upcoming
            </button>
            <button
              type="button"
              onClick={() => setUpcomingOnly(false)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                !upcomingOnly
                  ? 'bg-[#075E46] text-white'
                  : 'text-[#64746C] hover:text-[#172B24]'
              }`}
            >
              All / Past
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:flex-row">
        <select
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
          aria-label="Filter interviews by job"
          className="flex-1 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
        >
          <option value="">All Company Jobs</option>
          {jobsData?.items.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as InterviewStatus | '')}
          aria-label="Filter interviews by status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
          <option value="NoShow">No Show</option>
        </select>
      </div>

      {/* Interview List */}
      {isLoading ? (
        <CardListSkeleton count={4} />
      ) : isError ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load interviews.')}
          onRetry={() => refetch()}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={upcomingOnly ? 'No upcoming interviews' : 'No interviews found'}
          description="Shortlist candidates from Applicants or Job Details to schedule an interview round."
          action={
            <Link
              to="/recruiter/applicants"
              className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
            >
              View Candidates
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((i) => (
            <div
              key={i.id}
              className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to={`/recruiter/applications/${i.applicationId}`}
                    className="font-heading text-base font-bold text-[#172B24] hover:text-[#075E46]"
                  >
                    {i.candidateName}
                  </Link>
                  <SemanticStatusBadge status={i.status} />
                  <span className="rounded-full bg-[#F5F8F6] border border-[#DDE7E1] px-2.5 py-0.5 text-xs font-medium text-[#64746C]">
                    Round {i.roundNumber}: {i.roundName}
                  </span>
                </div>

                <p className="text-xs font-medium text-[#64746C]">{i.jobTitle}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#64746C]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#075E46]" />
                    {new Date(i.scheduledStartAt).toLocaleString()} ({i.timeZoneId})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {i.interviewType === 'Online' ? (
                      <Video className="h-3.5 w-3.5 text-[#075E46]" />
                    ) : i.interviewType === 'OnSite' ? (
                      <MapPin className="h-3.5 w-3.5 text-[#075E46]" />
                    ) : (
                      <Phone className="h-3.5 w-3.5 text-[#075E46]" />
                    )}
                    {i.interviewType}
                  </span>
                  <span>Interviewer: {i.interviewerName}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {i.status === 'Scheduled' && i.meetingUrl && (
                  <a
                    href={i.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                  >
                    Join <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {i.status === 'Scheduled' && (
                  <>
                    <button
                      type="button"
                      disabled={completeMutation.isPending}
                      onClick={() => completeMutation.mutate(i.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#0D8A62]/30 bg-[#E8F4EE] px-3 py-1.5 text-xs font-semibold text-[#075E46] hover:bg-[#075E46] hover:text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                    </button>
                    <button
                      type="button"
                      disabled={noShowMutation.isPending}
                      onClick={() => noShowMutation.mutate(i.id)}
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#D97706] hover:bg-amber-100 cursor-pointer"
                    >
                      No-Show
                    </button>
                    <button
                      type="button"
                      disabled={cancelMutation.isPending}
                      onClick={() => setCancelTarget(i)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50/50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </>
                )}
                {(i.status === 'Completed' || i.status === 'Scheduled') && (
                  <button
                    type="button"
                    onClick={() => setFeedbackTarget(i)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Add Feedback
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Confirmation */}
      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        title="Cancel Interview"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.roundName} interview with ${cancelTarget.candidateName}? The candidate will be notified.`
            : ''
        }
        confirmLabel="Cancel Interview"
        variant="danger"
        isPending={cancelMutation.isPending}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelMutation.mutate(cancelTarget.id);
        }}
      />

      {/* Private Feedback Modal */}
      {feedbackTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-3">
              <div>
                <h3 id="feedback-modal-title" className="font-heading text-base font-bold text-[#172B24]">
                  Interview Feedback — {feedbackTarget.candidateName}
                </h3>
                <p className="text-xs text-[#64746C]">
                  Round {feedbackTarget.roundNumber}: {feedbackTarget.roundName} · Private to recruiters
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackTarget(null)}
                className="p-1 text-[#64746C] hover:text-[#172B24] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                feedbackMutation.mutate();
              }}
              className="space-y-3.5 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                    Overall Rating (1–5)
                  </label>
                  <select
                    value={overallRating}
                    onChange={(e) => setOverallRating(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                    Recommendation
                  </label>
                  <select
                    value={recommendation}
                    onChange={(e) => setRecommendation(e.target.value as InterviewRecommendation)}
                    className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-sm"
                  >
                    <option value="ProceedToNextRound">Proceed to Next Round</option>
                    <option value="ConsiderForOffer">Consider for Offer</option>
                    <option value="Hold">Hold</option>
                    <option value="Reject">Reject</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">Strengths</label>
                <textarea
                  rows={2}
                  required
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                  Areas for Improvement
                </label>
                <textarea
                  rows={2}
                  required
                  value={improvementAreas}
                  onChange={(e) => setImprovementAreas(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                  Additional Comments
                </label>
                <textarea
                  rows={2}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[#DDE7E1] pt-3">
                <button
                  type="button"
                  onClick={() => setFeedbackTarget(null)}
                  className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={feedbackMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                >
                  {feedbackMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

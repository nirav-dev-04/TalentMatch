import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { interviewService } from '../../services/interviewService';
import { recruiterService } from '../../services/recruiterService';
import type { Interview, InterviewRecommendation, InterviewStatus } from '../../types/interviews';

export function RecruiterInterviewsPage() {
  const queryClient = useQueryClient();
  const [upcomingOnly, setUpcomingOnly] = useState<boolean>(true);
  const [jobId, setJobId] = useState('');
  const [status, setStatus] = useState<InterviewStatus | ''>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);
  const [strengths, setStrengths] = useState('');
  const [improvementAreas, setImprovementAreas] = useState('');
  const [comments, setComments] = useState('');
  const [overallRating, setOverallRating] = useState(4);
  const [recommendation, setRecommendation] = useState<InterviewRecommendation>('ProceedToNextRound');

  const { data: jobsData } = useQuery({
    queryKey: ['recruiter-jobs-dropdown'],
    queryFn: () => recruiterService.getRecruiterJobs({ pageSize: 50 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['recruiter-interviews', jobId, status, upcomingOnly],
    queryFn: () => interviewService.getRecruiterInterviews({ jobId, status, upcomingOnly }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-interviews'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
  };

  const completeMutation = useMutation({
    mutationFn: interviewService.complete,
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to complete interview.')),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => interviewService.cancel(id, 'Cancelled by recruiter'),
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to cancel interview.')),
  });

  const noShowMutation = useMutation({
    mutationFn: interviewService.markNoShow,
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to mark no-show.')),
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
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to submit feedback.')),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">Interviews</h1>
          <p className="text-sm text-slate-500 mt-1">Manage interview schedules, completion, and private feedback.</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setUpcomingOnly(true)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
              upcomingOnly ? 'bg-[#4F46E5] text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Upcoming
          </button>
          <button
            type="button"
            onClick={() => setUpcomingOnly(false)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
              !upcomingOnly ? 'bg-[#4F46E5] text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Past / Completed
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Jobs</option>
          {jobsData?.items.map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as InterviewStatus | '')}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
          <option value="NoShow">No Show</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No interviews found. Schedule interviews from a shortlisted candidate&apos;s application page.
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((i) => (
            <div key={i.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link to={`/recruiter/applications/${i.applicationId}`} className="text-base font-semibold text-[#111827] hover:text-[#4F46E5]">
                    {i.candidateName}
                  </Link>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                    {i.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {i.jobTitle} · {i.roundName} (Round {i.roundNumber}) · {i.interviewType}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(i.scheduledStartAt).toLocaleString()} — {new Date(i.scheduledEndAt).toLocaleTimeString()} · Interviewer: {i.interviewerName}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {i.status === 'Scheduled' && (
                  <>
                    <button
                      type="button"
                      onClick={() => completeMutation.mutate(i.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Complete
                    </button>
                    <button
                      type="button"
                      onClick={() => noShowMutation.mutate(i.id)}
                      className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-800 text-xs font-medium hover:bg-amber-50 cursor-pointer"
                    >
                      No Show
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelMutation.mutate(i.id)}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-[#DC2626] text-xs font-medium hover:bg-red-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setFeedbackTarget(i)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
                >
                  Add Feedback ({i.feedbacks.length})
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {feedbackTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">
                Private Feedback — {feedbackTarget.candidateName}
              </h3>
              <button type="button" onClick={() => setFeedbackTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                feedbackMutation.mutate();
              }}
              className="space-y-3 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700">Overall Rating (1-5)</label>
                  <input type="number" min={1} max={5} value={overallRating} onChange={(e) => setOverallRating(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Recommendation</label>
                  <select value={recommendation} onChange={(e) => setRecommendation(e.target.value as InterviewRecommendation)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
                    <option value="ProceedToNextRound">Proceed to Next Round</option>
                    <option value="ConsiderForOffer">Consider for Offer</option>
                    <option value="Hold">Hold</option>
                    <option value="Reject">Reject</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Strengths</label>
                <textarea required rows={2} value={strengths} onChange={(e) => setStrengths(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Improvement Areas</label>
                <textarea required rows={2} value={improvementAreas} onChange={(e) => setImprovementAreas(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700">Comments</label>
                <textarea required rows={2} value={comments} onChange={(e) => setComments(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setFeedbackTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={feedbackMutation.isPending} className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium cursor-pointer">
                  {feedbackMutation.isPending ? 'Saving...' : 'Save Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

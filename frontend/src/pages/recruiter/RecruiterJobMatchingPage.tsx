import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Eye, Loader2, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';

export function RecruiterJobMatchingPage() {
  const { id: jobId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['job-matching-results', jobId],
    queryFn: () => aiService.getJobMatchingResults(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: (q) =>
      q.state.data?.bulkJobStatus === 'Pending' || q.state.data?.bulkJobStatus === 'Processing'
        ? 2500
        : false,
  });

  const runMutation = useMutation({
    mutationFn: () => aiService.runBulkMatching(jobId!),
    onSuccess: () => {
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['job-matching-results', jobId] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to queue matching.')),
  });

  if (isLoading || !overview) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to={`/recruiter/jobs/${jobId}`} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#111827]">
        <ArrowLeft className="w-4 h-4" />
        Back to Job Details
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">
            AI Candidate Matching — {overview.jobTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Explainable deterministic relevance scores. AI suggestions never automatically shortlist or reject candidates.
          </p>
        </div>

        <button
          type="button"
          disabled={runMutation.isPending}
          onClick={() => runMutation.mutate()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          <Play className="w-4 h-4" />
          {runMutation.isPending ? 'Queueing...' : 'Run Matching'}
        </button>
      </div>

      {overview.bulkJobStatus && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-xs text-slate-700 flex items-center justify-between">
          <span>
            Background Matching Status: <strong>{overview.bulkJobStatus}</strong>
          </span>
          <span>Job Requirements v{overview.currentJobRequirementsVersion}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {overview.results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No match analyses run yet. Click &quot;Run Matching&quot; to evaluate applicants.
        </div>
      ) : (
        <div className="space-y-4">
          {overview.results.map((res) => (
            <div key={res.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-base font-semibold text-[#111827]">{res.candidateName}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#4F46E5]/10 text-[#4F46E5] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {res.score !== null && res.score !== undefined ? `${res.score}%` : 'Insufficient Evidence'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                    {res.evidenceCompleteness}
                  </span>
                  {res.isStale && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                      Stale (Requirements Updated)
                    </span>
                  )}
                </div>

                <Link
                  to={`/recruiter/applications/${res.applicationId}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View Application
                </Link>
              </div>

              <p className="text-xs text-slate-600">{res.explanation}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                {res.componentScores.map((c) => (
                  <div key={c.criterion} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex justify-between font-medium text-[#111827]">
                      <span>{c.criterion}</span>
                      <span>{c.scorePercent !== null && c.scorePercent !== undefined ? `${c.scorePercent}%` : c.status}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Weight: {c.weightPercent}%</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {res.matchedRequiredSkills.map((s) => (
                  <span key={s} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                    Matched: {s}
                  </span>
                ))}
                {res.unconfirmedRequiredSkills.map((s) => (
                  <span key={s} className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs">
                    Unconfirmed: {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

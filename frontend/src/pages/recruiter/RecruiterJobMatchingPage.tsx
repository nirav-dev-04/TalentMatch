import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Briefcase,
  Eye,
  Info,
  Loader2,
  Play,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';
import { recruiterService } from '../../services/recruiterService';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  ProgressRing,
  SemanticStatusBadge,
  SkillTag,
} from '../../components/ui/EmeraldPrimitives';

export function RecruiterJobMatchingPage() {
  const { id: routeJobId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [selectedJobId, setSelectedJobId] = useState<string>(routeJobId ?? '');
  const [sortBy, setSortBy] = useState<'score-desc' | 'score-asc'>('score-desc');

  useEffect(() => {
    if (routeJobId) setSelectedJobId(routeJobId);
  }, [routeJobId]);

  const jobsQuery = useQuery({
    queryKey: ['recruiter-jobs-for-matching'],
    queryFn: () => recruiterService.getRecruiterJobs({ page: 1, pageSize: 50 }),
  });

  useEffect(() => {
    if (!selectedJobId && jobsQuery.data?.items && jobsQuery.data.items.length > 0) {
      setSelectedJobId(jobsQuery.data.items[0].id);
    }
  }, [selectedJobId, jobsQuery.data]);

  const activeJob = jobsQuery.data?.items.find((j) => j.id === selectedJobId);

  const overviewQuery = useQuery({
    queryKey: ['job-matching-results', selectedJobId],
    queryFn: () => aiService.getJobMatchingResults(selectedJobId),
    enabled: Boolean(selectedJobId),
    refetchInterval: (q) =>
      q.state.data?.bulkJobStatus === 'Pending' || q.state.data?.bulkJobStatus === 'Processing'
        ? 2500
        : false,
  });

  const runMutation = useMutation({
    mutationFn: () => aiService.runBulkMatching(selectedJobId),
    onSuccess: () => {
      showToast('Candidate matching queued. Results will refresh automatically.', 'success');
      void queryClient.invalidateQueries({ queryKey: ['job-matching-results', selectedJobId] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to queue matching.'), 'error');
    },
  });

  const overview = overviewQuery.data;
  const isBulkRunning =
    overview?.bulkJobStatus === 'Pending' || overview?.bulkJobStatus === 'Processing';

  const sortedResults = [...(overview?.results ?? [])].sort((a, b) => {
    const scoreA = a.score ?? -1;
    const scoreB = b.score ?? -1;
    return sortBy === 'score-desc' ? scoreB - scoreA : scoreA - scoreB;
  });

  return (
    <div className="space-y-6">
      {routeJobId && (
        <Link
          to={`/recruiter/jobs/${routeJobId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Details
        </Link>
      )}

      {/* Compact Illustrated AI Matching Banner */}
      <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-8 p-6 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4EE] px-3 py-1 text-xs font-semibold text-[#075E46]">
              <Sparkles className="h-3.5 w-3.5" /> Deterministic Intelligence
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-[#172B24]">
              AI Candidate Matching
            </h1>
            <p className="text-sm text-[#64746C] max-w-2xl">
              Evaluate applicants transparently across required skills, relevant experience, project evidence, and preferred skills. Scores assist human review and never auto-reject.
            </p>
            {selectedJobId && (
              <div className="pt-2">
                <button
                  type="button"
                  disabled={runMutation.isPending || isBulkRunning}
                  onClick={() => runMutation.mutate()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                >
                  {runMutation.isPending || isBulkRunning ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  {runMutation.isPending
                    ? 'Queueing...'
                    : isBulkRunning
                      ? 'Matching Running...'
                      : 'Run Matching'}
                </button>
              </div>
            )}
          </div>
          <div className="hidden lg:block lg:col-span-4 h-full min-h-[168px] relative bg-[#102C24]">
            <img
              src="/images/auth-opportunity.jpg"
              alt="Abstract AI candidate and job matching composition"
              className="h-full w-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/20 to-transparent" />
          </div>
        </div>
      </div>

      {/* Job Selector & Scoring Configuration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="matching-job-select" className="text-xs font-bold uppercase tracking-wider text-[#64746C]">
              Select Job Opening
            </label>
            {activeJob && <SemanticStatusBadge status={activeJob.status} />}
          </div>

          <select
            id="matching-job-select"
            value={selectedJobId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedJobId(nextId);
              if (routeJobId && nextId) {
                navigate(`/recruiter/jobs/${nextId}/matching`, { replace: true });
              }
            }}
            className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
          >
            {jobsQuery.isLoading && <option value="">Loading jobs...</option>}
            {!jobsQuery.isLoading && (jobsQuery.data?.items.length ?? 0) === 0 && (
              <option value="">No jobs available</option>
            )}
            {jobsQuery.data?.items.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title} ({job.status}) — {job.location}
              </option>
            ))}
          </select>

          {activeJob && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64746C]">
              <span>{activeJob.location}</span>
              <span>· {activeJob.experienceLevel}</span>
              <span>· {activeJob.jobType}</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#DDE7E1] bg-[#E8F4EE]/50 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#075E46]">
            <Sparkles className="h-4 w-4" />
            Deterministic Scoring Weights
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-white border border-[#DDE7E1] px-3 py-2 flex justify-between">
              <span className="text-[#64746C]">Required Skills</span>
              <span className="font-bold text-[#075E46]">60%</span>
            </div>
            <div className="rounded-xl bg-white border border-[#DDE7E1] px-3 py-2 flex justify-between">
              <span className="text-[#64746C]">Relevant Exp.</span>
              <span className="font-bold text-[#075E46]">15%</span>
            </div>
            <div className="rounded-xl bg-white border border-[#DDE7E1] px-3 py-2 flex justify-between">
              <span className="text-[#64746C]">Projects &amp; Work</span>
              <span className="font-bold text-[#075E46]">15%</span>
            </div>
            <div className="rounded-xl bg-white border border-[#DDE7E1] px-3 py-2 flex justify-between">
              <span className="text-[#64746C]">Preferred Skills</span>
              <span className="font-bold text-[#075E46]">10%</span>
            </div>
          </div>
          <p className="flex items-start gap-1.5 text-[11px] text-[#64746C]">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#075E46]" />
            Assistive tool for recruiter review. Scores never auto-shortlist, reject, or hire candidates.
          </p>
        </div>
      </div>

      {/* Bulk Status Banner */}
      {overview?.bulkJobStatus && (
        <div className="rounded-2xl border border-[#DDE7E1] bg-white px-5 py-3 text-xs text-[#64746C] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#172B24]">Background Matching Status:</span>
            <SemanticStatusBadge status={overview.bulkJobStatus} />
          </div>
          <span>Job Requirements v{overview.currentJobRequirementsVersion}</span>
        </div>
      )}

      {/* Results */}
      {!selectedJobId ? (
        <EmptyState
          icon={Briefcase}
          title="No job selected"
          description="Create a job posting first to run AI candidate-to-job matching."
          action={
            <Link
              to="/recruiter/jobs/create"
              className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
            >
              Create Job
            </Link>
          }
        />
      ) : overviewQuery.isLoading ? (
        <CardListSkeleton count={3} />
      ) : overviewQuery.isError ? (
        <ErrorState
          message={extractApiErrorMessage(overviewQuery.error, 'Failed to load matching results.')}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : sortedResults.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No match analyses run yet"
          description="Click Run Matching above to evaluate applicants against this job's requirements."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#64746C]">
              Showing {sortedResults.length} candidate match{sortedResults.length === 1 ? '' : 'es'}
            </p>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'score-desc' | 'score-asc')}
              aria-label="Sort matching results"
              className="rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-medium text-[#172B24]"
            >
              <option value="score-desc">Highest Relevance First</option>
              <option value="score-asc">Lowest Relevance First</option>
            </select>
          </div>

          {sortedResults.map((res, idx) => (
            <motion.div
              key={res.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.03 }}
              className="rounded-2xl border border-[#DDE7E1] bg-white p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  {res.score !== null && res.score !== undefined ? (
                    <ProgressRing percentage={res.score} size={58} strokeWidth={5} />
                  ) : (
                    <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-amber-200 bg-amber-50 text-[10px] font-bold text-[#D97706] text-center leading-tight">
                      N/A
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-[#172B24]">
                        {res.candidateName}
                      </h3>
                      <SemanticStatusBadge status={res.evidenceCompleteness} />
                      {res.isStale && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#D97706]">
                          Stale — Recalculate
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64746C]">{res.explanation}</p>
                  </div>
                </div>

                <Link
                  to={`/recruiter/applications/${res.applicationId}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46] transition-colors shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Detailed Analysis
                </Link>
              </div>

              {/* Component Progress Bars */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {res.componentScores.map((c) => {
                  const hasScore = c.scorePercent !== null && c.scorePercent !== undefined;
                  return (
                    <div
                      key={c.criterion}
                      className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#172B24] truncate">{c.criterion}</span>
                        <span className="font-bold text-[#075E46]">
                          {hasScore ? `${c.scorePercent}%` : c.status}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#DDE7E1] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${hasScore ? 'bg-[#0D8A62]' : 'bg-amber-400'}`}
                          style={{ width: `${hasScore ? c.scorePercent : 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#64746C]">Weight: {c.weightPercent}%</p>
                    </div>
                  );
                })}
              </div>

              {/* Skill Coverage */}
              {(res.matchedRequiredSkills.length > 0 || res.unconfirmedRequiredSkills.length > 0) && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {res.matchedRequiredSkills.map((s) => (
                    <SkillTag key={`m-${s}`} label={s} variant="matched" />
                  ))}
                  {res.unconfirmedRequiredSkills.map((s) => (
                    <SkillTag key={`u-${s}`} label={s} variant="unconfirmed" />
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

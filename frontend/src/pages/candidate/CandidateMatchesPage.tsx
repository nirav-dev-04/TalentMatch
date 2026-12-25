import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Building2,
  MapPin,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  ProgressRing,
  SkillTag,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { aiService } from '../../services/aiService';
import { extractApiErrorMessage } from '../../services/api';
import { jobService } from '../../services/jobService';
import type { JobRecommendation } from '../../types/ai';

function getClassification(score?: number | null): string {
  if (score === null || score === undefined) return 'Insufficient Evidence';
  if (score >= 75) return 'Strong Match';
  if (score >= 50) return 'Partial Match';
  return 'Low Match';
}

export function CandidateMatchesPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();

  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [page, setPage] = useState(1);
  const [selectedRec, setSelectedRec] = useState<JobRecommendation | null>(null);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['candidate-recommendations', location, jobType, workMode, page],
    queryFn: () =>
      aiService.getRecommendations({ location, jobType, workMode, page, pageSize: 10 }),
  });

  const { data: savedJobs = [] } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: jobService.getSavedJobs,
  });

  const savedIds = new Set(savedJobs.map((s) => s.jobId));

  const saveMutation = useMutation({
    mutationFn: (jobId: string) => jobService.saveJob(jobId),
    onSuccess: () => {
      showToast('Job saved to your bookmarks.');
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Unable to save job.'), 'error');
    },
  });

  const handleRefresh = async () => {
    const res = await refetch();
    if (!res.isError) {
      showToast('Match analysis refreshed based on your current profile.', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Job Matches"
        description="Deterministic compatibility recommendations from your approved profile skills, projects, and experience. Advisory only."
        actions={
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-sm font-semibold text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            {isFetching ? 'Refreshing...' : 'Refresh Matches'}
          </button>
        }
      />

      {/* Deterministic Scoring Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-3 text-xs text-[#64746C]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#172B24]">Scoring Weights:</span>
          <span className="rounded-md bg-white px-2 py-0.5 border border-[#DDE7E1]">Required Skills 60%</span>
          <span className="rounded-md bg-white px-2 py-0.5 border border-[#DDE7E1]">Experience 15%</span>
          <span className="rounded-md bg-white px-2 py-0.5 border border-[#DDE7E1]">Projects 15%</span>
          <span className="rounded-md bg-white px-2 py-0.5 border border-[#DDE7E1]">Preferred Skills 10%</span>
        </div>
        {data && (
          <span className="font-medium text-[#075E46] tabular-nums">
            {data.totalCount} matched role{data.totalCount === 1 ? '' : 's'} evaluated
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 sm:grid-cols-3">
        <input
          type="text"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by location..."
          className="h-11 rounded-xl border border-[#DDE7E1] px-3.5 text-sm focus:border-[#075E46] focus:outline-none"
        />
        <select
          value={jobType}
          onChange={(e) => {
            setJobType(e.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-[#DDE7E1] bg-white px-3.5 text-sm focus:border-[#075E46] focus:outline-none"
        >
          <option value="">All Job Types</option>
          <option value="FullTime">Full-time</option>
          <option value="PartTime">Part-time</option>
          <option value="Internship">Internship</option>
          <option value="Contract">Contract</option>
        </select>
        <select
          value={workMode}
          onChange={(e) => {
            setWorkMode(e.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-[#DDE7E1] bg-white px-3.5 text-sm focus:border-[#075E46] focus:outline-none"
        >
          <option value="">All Work Modes</option>
          <option value="OnSite">On-site</option>
          <option value="Hybrid">Hybrid</option>
          <option value="Remote">Remote</option>
        </select>
      </div>

      {isLoading ? (
        <CardListSkeleton count={3} />
      ) : isError ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load AI job matches.')}
          onRetry={() => void refetch()}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No AI job matches available yet"
          description="Add technical skills, education, and projects to your profile so TalentMatch can evaluate job compatibility."
          action={
            <Link
              to="/candidate/profile"
              className="rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62]"
            >
              Update Your Profile
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {data.items.map((rec) => {
            const classification = getClassification(rec.relevanceScore);
            return (
              <div
                key={rec.jobId}
                className="rounded-2xl border border-[#DDE7E1] bg-white p-5 transition-all hover:border-[#0D8A62] sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-4">
                    {rec.relevanceScore !== null && rec.relevanceScore !== undefined ? (
                      <ProgressRing percentage={rec.relevanceScore} size={62} strokeWidth={5} />
                    ) : (
                      <div className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full border-2 border-[#DDE7E1] bg-[#F5F8F6] text-[10px] font-semibold text-[#64746C] text-center px-1">
                        Unknown
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/candidate/jobs/${rec.jobId}`}
                          className="font-heading text-lg font-bold text-[#172B24] hover:text-[#075E46]"
                        >
                          {rec.title}
                        </Link>
                        <span className="rounded-full bg-[#E8F4EE] px-2.5 py-0.5 text-xs font-semibold text-[#075E46]">
                          {classification}
                        </span>
                        <span className="rounded-full border border-[#DDE7E1] bg-[#F5F8F6] px-2.5 py-0.5 text-xs font-medium text-[#64746C]">
                          Evidence: {rec.evidenceCompleteness}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs text-[#64746C]">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {rec.companyName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {rec.location}
                        </span>
                        <span>
                          {rec.jobType} · {rec.workMode} · {rec.experienceLevel}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-[#64746C]">{rec.reason}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRec(rec)}
                      className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
                    >
                      Match Details
                    </button>
                    <button
                      type="button"
                      disabled={savedIds.has(rec.jobId) || saveMutation.isPending}
                      onClick={() => saveMutation.mutate(rec.jobId)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-xs font-medium text-[#64746C] hover:text-[#075E46] disabled:opacity-50 cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {savedIds.has(rec.jobId) ? 'Saved' : 'Save'}
                    </button>
                    <Link
                      to={`/candidate/jobs/${rec.jobId}`}
                      className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                    >
                      View Job
                    </Link>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[#DDE7E1] pt-3.5">
                  {rec.matchingSkills.map((s) => (
                    <SkillTag key={`m-${s}`} label={s} variant="matched" />
                  ))}
                  {rec.unconfirmedSkills.map((s) => (
                    <SkillTag key={`u-${s}`} label={`${s} (Unconfirmed)`} variant="unconfirmed" />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#64746C]">
          <span>
            Page {data.page} of {data.totalPages} ({data.totalCount} matches)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 font-medium disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Match Details Modal */}
      <AnimatePresence>
        {selectedRec && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
              className="w-full max-w-lg rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#172B24]">
                    {selectedRec.title}
                  </h2>
                  <p className="text-xs text-[#64746C]">{selectedRec.companyName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRec(null)}
                  className="rounded-lg p-1 text-[#64746C] hover:bg-[#F5F8F6]"
                  aria-label="Close match details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-4">
                {selectedRec.relevanceScore !== null && selectedRec.relevanceScore !== undefined ? (
                  <ProgressRing percentage={selectedRec.relevanceScore} size={60} strokeWidth={5} />
                ) : null}
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-[#172B24]">
                    {getClassification(selectedRec.relevanceScore)} · Evidence:{' '}
                    {selectedRec.evidenceCompleteness}
                  </p>
                  <p className="text-[#64746C]">{selectedRec.reason}</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <p className="mb-1.5 font-semibold text-[#075E46]">Matched Skills</p>
                  {selectedRec.matchingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRec.matchingSkills.map((s) => (
                        <SkillTag key={s} label={s} variant="matched" />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#64746C]">None confirmed yet.</p>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 font-semibold text-[#D97706]">Unconfirmed / Missing Skills</p>
                  {selectedRec.unconfirmedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRec.unconfirmedSkills.map((s) => (
                        <SkillTag key={s} label={s} variant="unconfirmed" />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#64746C]">All required skills confirmed.</p>
                  )}
                </div>

                {selectedRec.unconfirmedSkills.length > 0 && (
                  <div className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3.5 space-y-1.5">
                    <p className="font-semibold text-[#172B24]">How to Strengthen Your Evidence</p>
                    <ul className="list-disc pl-4 space-y-1 text-[#64746C]">
                      <li>
                        If you already have experience with{' '}
                        <span className="font-medium text-[#172B24]">
                          {selectedRec.unconfirmedSkills.slice(0, 3).join(', ')}
                        </span>
                        , add them to your Profile Skills or describe them in your Projects.
                      </li>
                      <li>
                        Only add skills and project experience that you genuinely possess.
                      </li>
                    </ul>
                  </div>
                )}

                <div className="rounded-xl border border-[#DDE7E1] bg-[#E8F4EE]/40 p-3 text-[11px] text-[#64746C]">
                  Deterministic weights: <strong className="text-[#172B24]">Required Skills 60%</strong> ·{' '}
                  <strong className="text-[#172B24]">Experience 15%</strong> ·{' '}
                  <strong className="text-[#172B24]">Projects &amp; Work 15%</strong> ·{' '}
                  <strong className="text-[#172B24]">Preferred Skills 10%</strong>.
                </div>
              </div>

              <p className="text-[11px] text-[#64746C]">
                Note: Relevance scores are deterministic indicators based on your profile evidence and never replace human review.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRec(null)}
                  className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24]"
                >
                  Close
                </button>
                <Link
                  to={`/candidate/jobs/${selectedRec.jobId}`}
                  className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                >
                  Open Job Details
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

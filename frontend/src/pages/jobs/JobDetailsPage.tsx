import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Globe,
  Loader2,
  MapPin,
  Send,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  CardListSkeleton,
  ErrorState,
  SkillTag,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { candidateService } from '../../services/candidateService';
import { jobService } from '../../services/jobService';
import { adminService } from '../../services/phase8Service';
import type { JobReportReason } from '../../types/phase8';

export function JobDetailsPage({ isPublic = false }: { isPublic?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const returnSearch = (location.state as { returnSearch?: string } | null)?.returnSearch;
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccessId, setApplySuccessId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<JobReportReason>('MisleadingInformation');
  const [reportDescription, setReportDescription] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  const isCandidate = isAuthenticated && user?.role === 'Candidate';

  const { data: job, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public-job', id],
    queryFn: () => jobService.getPublicJobById(id!),
    enabled: Boolean(id),
  });

  const { data: resumes = [] } = useQuery({
    queryKey: ['candidate-resumes'],
    queryFn: candidateService.getMyResumes,
    enabled: isCandidate && applyOpen,
  });

  useEffect(() => {
    if (resumes.length > 0 && !selectedResumeId) {
      const active = resumes.find((r) => r.isActive) ?? resumes[0];
      setSelectedResumeId(active.id);
    }
  }, [resumes, selectedResumeId]);

  const toggleSaveMutation = useMutation({
    mutationFn: async (isSaved: boolean) => {
      if (isSaved) {
        await jobService.removeSavedJob(id!);
      } else {
        await jobService.saveJob(id!);
      }
      return !isSaved;
    },
    onSuccess: (nowSaved) => {
      showToast(nowSaved ? 'Job saved to your bookmarks.' : 'Job removed from bookmarks.');
      void queryClient.invalidateQueries({ queryKey: ['public-job', id] });
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Unable to update saved status.'), 'error');
    },
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      applicationService.apply(id!, {
        resumeId: selectedResumeId,
        coverLetter: coverLetter.trim() || undefined,
      }),
    onSuccess: (created) => {
      setApplyOpen(false);
      setApplyError(null);
      setApplySuccessId(created.id);
      showToast(
        job?.existingApplicationStatus === 'Withdrawn'
          ? 'Reapplication submitted successfully.'
          : 'Application submitted successfully.'
      );
      void queryClient.invalidateQueries({ queryKey: ['public-job', id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
    },
    onError: (err) => {
      setApplyError(extractApiErrorMessage(err, 'Failed to submit application.'));
    },
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      adminService.submitJobReport(id!, {
        reason: reportReason,
        description: reportDescription.trim(),
      }),
    onSuccess: () => {
      setReportOpen(false);
      setReportDescription('');
      showToast('Report submitted. Thank you for helping keep TalentMatch safe.');
    },
    onError: (err: any) => {
      setReportFeedback(extractApiErrorMessage(err, 'Failed to submit report.'));
    },
  });

  const backPath = isPublic ? '/jobs' : '/candidate/jobs';
  const backTarget = returnSearch ? `${backPath}?${returnSearch}` : backPath;
  const existingAppId = applySuccessId ?? job?.existingApplicationId;
  const isAlreadyApplied = Boolean(
    existingAppId && (applySuccessId || job?.existingApplicationStatus !== 'Withdrawn')
  );
  const isDeadlinePassed = Boolean(
    job?.applicationDeadline && new Date(job.applicationDeadline) <= new Date()
  );

  const requiredSkills = job?.skills.filter((s) => s.isRequired) ?? [];
  const preferredSkills = job?.skills.filter((s) => !s.isRequired) ?? [];

  const body = isLoading ? (
    <CardListSkeleton count={2} />
  ) : isError || !job ? (
    <ErrorState
      message={extractApiErrorMessage(error, 'Job is unavailable or does not exist.')}
      onRetry={() => void refetch()}
    />
  ) : (
    <div className="space-y-6">
      <Link
        to={backTarget}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Search Results
      </Link>

      {applySuccessId && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#0D8A62]/30 bg-[#E8F4EE] p-4 text-sm font-medium text-[#075E46]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Application submitted successfully.
          </span>
          <Link to={`/candidate/applications/${applySuccessId}`} className="font-semibold underline">
            View Application
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Column (~65-70% -> 8 cols) */}
        <div className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-2xs">
            {/* Executive Role Header Band */}
            <div className="border-b border-[#DDE7E1] bg-[#F5F8F6] p-6 sm:p-7 space-y-5">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#DDE7E1] bg-white font-heading text-lg font-extrabold text-[#075E46] shadow-2xs">
                  {job.companyName.slice(0, 2).toUpperCase()}
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#075E46]">
                      <CheckCircle2 className="h-3 w-3 text-[#0D8A62]" />
                      Verified Employer
                    </span>
                    <span className="rounded-full border border-[#DDE7E1] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64746C]">
                      {job.jobType} · {job.workMode}
                    </span>
                  </div>
                  <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
                    {job.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-[#64746C]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#172B24]">
                      <Building2 className="h-4 w-4 text-[#075E46]" />
                      {job.companyName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {job.location}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4-Metric KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#DDE7E1] bg-white p-3">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-[#64746C]">
                    <Briefcase className="h-3.5 w-3.5 text-[#075E46]" />
                    Experience
                  </span>
                  <span className="mt-1 block text-xs font-bold text-[#172B24]">
                    {job.experienceLevel}
                    {job.minimumExperienceYears !== null && job.minimumExperienceYears !== undefined
                      ? ` (${job.minimumExperienceYears}-${job.maximumExperienceYears ?? '+'} yrs)`
                      : ''}
                  </span>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] bg-white p-3">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-[#64746C]">
                    Compensation
                  </span>
                  <span className="mt-1 block text-xs font-bold text-[#075E46]">
                    {job.minimumSalary || job.maximumSalary
                      ? `${job.salaryCurrency} ${job.minimumSalary?.toLocaleString() ?? 0} – ${job.maximumSalary?.toLocaleString() ?? 0}`
                      : 'Not disclosed'}
                  </span>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] bg-white p-3">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-[#64746C]">
                    <Users className="h-3.5 w-3.5 text-[#075E46]" />
                    Vacancies
                  </span>
                  <span className="mt-1 block text-xs font-bold text-[#172B24] tabular-nums">
                    {job.numberOfVacancies} opening{job.numberOfVacancies === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] bg-white p-3">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-[#64746C]">
                    <Clock className="h-3.5 w-3.5 text-[#075E46]" />
                    Deadline
                  </span>
                  <span className="mt-1 block text-xs font-bold text-[#172B24] tabular-nums">
                    {job.applicationDeadline
                      ? new Date(job.applicationDeadline).toLocaleDateString()
                      : 'Open'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6 sm:p-7">

            <section className="space-y-2">
              <h2 className="font-heading text-base font-bold text-[#172B24]">Job Description</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#64746C]">
                {job.description}
              </p>
            </section>

            {job.responsibilities && (
              <section className="space-y-2 border-t border-[#DDE7E1] pt-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Responsibilities</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#64746C]">
                  {job.responsibilities}
                </p>
              </section>
            )}

            {job.qualifications && (
              <section className="space-y-2 border-t border-[#DDE7E1] pt-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Qualifications</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#64746C]">
                  {job.qualifications}
                </p>
              </section>
            )}

            {(requiredSkills.length > 0 || preferredSkills.length > 0) && (
              <section className="space-y-4 border-t border-[#DDE7E1] pt-5">
                {requiredSkills.length > 0 && (
                  <div>
                    <h2 className="font-heading text-sm font-bold text-[#172B24] mb-2">
                      Required Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {requiredSkills.map((s) => (
                        <SkillTag key={s.skillId} label={s.name} variant="required" />
                      ))}
                    </div>
                  </div>
                )}
                {preferredSkills.length > 0 && (
                  <div>
                    <h2 className="font-heading text-sm font-bold text-[#172B24] mb-2">
                      Preferred Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {preferredSkills.map((s) => (
                        <SkillTag key={s.skillId} label={s.name} variant="preferred" />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
            </div>
          </div>
        </div>

        {/* Right Sticky Action Column (~30-35% -> 4 cols) */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 space-y-4">
              <h2 className="font-heading text-base font-bold text-[#172B24]">Application Actions</h2>

              {isAlreadyApplied ? (
                <Link
                  to={`/candidate/applications/${existingAppId}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D8A62] px-4 py-3 text-sm font-semibold text-white hover:bg-[#075E46]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  View Application
                </Link>
              ) : isDeadlinePassed ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-3 text-sm font-semibold text-[#64746C]"
                >
                  Deadline Passed
                </button>
              ) : !isAuthenticated ? (
                <Link
                  to="/login"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0D8A62]"
                >
                  <Send className="h-4 w-4" />
                  Sign In to Apply
                </Link>
              ) : isCandidate ? (
                <button
                  type="button"
                  onClick={() => {
                    setApplyError(null);
                    setApplyOpen(true);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {job.existingApplicationStatus === 'Withdrawn' ? 'Reapply Now' : 'Apply Now'}
                </button>
              ) : (
                <p className="rounded-xl bg-[#F5F8F6] p-3 text-xs text-[#64746C]">
                  Candidate account required to submit applications.
                </p>
              )}

              {(!isAuthenticated || isCandidate) && (
                <button
                  type="button"
                  disabled={toggleSaveMutation.isPending}
                  onClick={() => {
                    if (!isCandidate) {
                      navigate('/login');
                      return;
                    }
                    toggleSaveMutation.mutate(job.isSaved);
                  }}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
                    job.isSaved
                      ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                      : 'border-[#DDE7E1] bg-white text-[#172B24] hover:bg-[#F5F8F6]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  {job.isSaved ? 'Saved' : 'Save Job'}
                </button>
              )}

              <div className="space-y-2 border-t border-[#DDE7E1] pt-3 text-xs text-[#64746C]">
                {job.publishedAt && (
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#075E46]" />
                    Published {new Date(job.publishedAt).toLocaleDateString()}
                  </p>
                )}
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportFeedback(null);
                      setReportOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64746C] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report this job listing
                  </button>
                )}
              </div>
            </div>

            {/* Company Info Card */}
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 space-y-3">
              <h2 className="font-heading text-sm font-bold text-[#172B24]">About {job.companyName}</h2>
              <div className="space-y-1.5 text-xs text-[#64746C]">
                {job.companyIndustry && <p>Industry: {job.companyIndustry}</p>}
                {job.companyLocation && <p>Headquarters: {job.companyLocation}</p>}
                {job.companyWebsite && (
                  <a
                    href={job.companyWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#075E46] hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Visit Company Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Apply Modal */}
      <AnimatePresence>
        {applyOpen && (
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
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#172B24]">
                    {job.existingApplicationStatus === 'Withdrawn' ? 'Reapply for' : 'Apply for'} {job.title}
                  </h3>
                  <p className="text-xs text-[#64746C]">{job.companyName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyOpen(false)}
                  className="rounded-lg p-1 text-[#64746C] hover:bg-[#F5F8F6] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {applyError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{applyError}</span>
                </div>
              )}

              {resumes.length === 0 ? (
                <div className="space-y-3 py-4 text-center text-sm text-[#64746C]">
                  <p>You need to upload a PDF resume before applying for jobs.</p>
                  <Link
                    to="/candidate/resumes"
                    className="inline-flex rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Upload Resume
                  </Link>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyMutation.mutate();
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                      Select Resume
                    </label>
                    <select
                      value={selectedResumeId}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                      required
                      className="h-11 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-sm focus:border-[#075E46] focus:outline-none"
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.originalFileName} {r.isActive ? '(Active)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                      Cover Letter (optional)
                    </label>
                    <textarea
                      rows={4}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Introduce yourself and highlight relevant experience..."
                      className="w-full rounded-xl border border-[#DDE7E1] p-3 text-sm focus:border-[#075E46] focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setApplyOpen(false)}
                      className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={applyMutation.isPending || !selectedResumeId}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                    >
                      {applyMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      {applyMutation.isPending ? 'Applying...' : 'Submit Application'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Modal */}
      <AnimatePresence>
        {reportOpen && (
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
              className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-[#172B24]">Report Job Listing</h3>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg p-1 text-[#64746C] hover:bg-[#F5F8F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {reportFeedback && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                  {reportFeedback}
                </div>
              )}
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Reason</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as JobReportReason)}
                    className="h-11 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-sm"
                  >
                    <option value="FakeJob">Fake Job</option>
                    <option value="MisleadingInformation">Misleading Information</option>
                    <option value="SuspiciousCompany">Suspicious Company</option>
                    <option value="InappropriateContent">Inappropriate Content</option>
                    <option value="Discrimination">Discrimination</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                    Details (min 10 chars)
                  </label>
                  <textarea
                    rows={4}
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Describe why this listing should be reviewed..."
                    className="w-full rounded-xl border border-[#DDE7E1] p-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={reportMutation.isPending || reportDescription.trim().length < 10}
                    onClick={() => reportMutation.mutate()}
                    className="rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {reportMutation.isPending ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (!isPublic) return body;

  return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{body}</div>;
}

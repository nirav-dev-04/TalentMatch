import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  Flag,
  Loader2,
  MapPin,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { candidateService } from '../../services/candidateService';
import { jobService } from '../../services/jobService';
import { adminService } from '../../services/phase8Service';
import type { JobReportReason } from '../../types/phase8';

export function JobDetailsPage({ isPublic = false }: { isPublic?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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

  const { data: job, isLoading, isError, error } = useQuery({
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
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['public-job', id] });
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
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
      void queryClient.invalidateQueries({ queryKey: ['public-job', id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
    },
    onError: (err) => {
      setApplyError(extractApiErrorMessage(err, 'Failed to submit application.'));
    },
  });

  const backPath = isPublic ? '/jobs' : '/candidate/jobs';
  const reportMutation = useMutation({
    mutationFn: () =>
      adminService.submitJobReport(id!, {
        reason: reportReason,
        description: reportDescription.trim(),
      }),
    onSuccess: () => {
      setReportOpen(false);
      setReportDescription('');
      setReportFeedback('Report submitted. Thank you for helping keep TalentMatch safe.');
    },
    onError: (err: any) => {
      setReportFeedback(extractApiErrorMessage(err, 'Failed to submit report.'));
    },
  });

  const existingAppId = applySuccessId ?? job?.existingApplicationId;

  const body = isLoading ? (
    <div className="flex justify-center py-20">
      <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
    </div>
  ) : isError || !job ? (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-[#DC2626]">
      {extractApiErrorMessage(error, 'Job is unavailable or does not exist.')}
    </div>
  ) : (
    <div className="max-w-4xl space-y-6">
      <Link to={backPath} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#111827]">
        <ArrowLeft className="w-4 h-4" />
        Back to Jobs
      </Link>

      {applySuccessId && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Application submitted successfully.
          </span>
          <Link to={`/candidate/applications/${applySuccessId}`} className="font-medium underline">
            View Application
          </Link>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold text-[#111827]">{job.title}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-4 h-4 text-slate-400" />
                {job.companyName}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-slate-400" />
                {job.location}
              </span>
              <span>{job.jobType} · {job.workMode}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (!isCandidate) {
                  navigate('/login');
                  return;
                }
                toggleSaveMutation.mutate(job.isSaved);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-medium cursor-pointer ${
                job.isSaved
                  ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5]'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              {job.isSaved ? 'Saved' : 'Save Job'}
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setReportFeedback(null);
                  setReportOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Report
              </button>
            )}

            {existingAppId && (applySuccessId || job.existingApplicationStatus !== 'Withdrawn') ? (
              <Link
                to={`/candidate/applications/${existingAppId}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
              >
                <CheckCircle2 className="w-4 h-4" />
                View Application
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!isCandidate) {
                    navigate('/login');
                    return;
                  }
                  setApplyError(null);
                  setApplyOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {job.existingApplicationStatus === 'Withdrawn' ? 'Reapply' : 'Apply Now'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">Experience</span>
            <span className="font-medium text-[#111827]">
              {job.experienceLevel}
              {job.minimumExperienceYears !== null && job.minimumExperienceYears !== undefined
                ? ` (${job.minimumExperienceYears}-${job.maximumExperienceYears ?? '+'} yrs)`
                : ''}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Salary</span>
            <span className="font-medium text-[#111827]">
              {job.minimumSalary || job.maximumSalary
                ? `${job.salaryCurrency} ${job.minimumSalary ?? 0} - ${job.maximumSalary ?? 0} (${job.salaryPeriod ?? ''})`
                : 'Not disclosed'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Vacancies</span>
            <span className="font-medium text-[#111827]">{job.numberOfVacancies}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Deadline</span>
            <span className="font-medium text-[#111827]">
              {job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : 'Open'}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold text-[#111827]">About the Role</h2>
          <p className="text-sm text-slate-600 whitespace-pre-line">{job.description}</p>
        </div>

        {job.responsibilities && (
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[#111827]">Responsibilities</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{job.responsibilities}</p>
          </div>
        )}

        {job.qualifications && (
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[#111827]">Qualifications</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{job.qualifications}</p>
          </div>
        )}

        {job.skills.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {job.skills.map((s) => (
                <span
                  key={s.skillId}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    s.isRequired
                      ? 'bg-[#4F46E5]/10 text-[#4F46E5]'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {s.name} ({s.isRequired ? 'Required' : 'Preferred'})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {applyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Apply for {job.title}</h3>
                <p className="text-xs text-slate-500">{job.companyName}</p>
              </div>
              <button type="button" onClick={() => setApplyOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {applyError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{applyError}</span>
              </div>
            )}

            {resumes.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 space-y-3">
                <p>You need to upload a PDF resume before applying for jobs.</p>
                <Link
                  to="/candidate/resumes"
                  className="inline-flex px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-medium"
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
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Select Resume</label>
                  <select
                    required
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.originalFileName} {r.isActive ? '(Active)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Cover Letter (optional)</label>
                  <textarea
                    rows={4}
                    maxLength={3000}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly explain why you're a great fit..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                  />
                </div>

                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setApplyOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applyMutation.isPending || !selectedResumeId}
                    className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA] cursor-pointer disabled:opacity-60"
                  >
                    {applyMutation.isPending ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-[#111827]">Report Job Listing</h3>
              <button type="button" onClick={() => setReportOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            {reportFeedback && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {reportFeedback}
              </div>
            )}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as JobReportReason)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Details (min 10 chars)</label>
                <textarea
                  rows={4}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Describe why this listing should be reviewed..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reportMutation.isPending || reportDescription.trim().length < 10}
                  onClick={() => reportMutation.mutate()}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                >
                  {reportMutation.isPending ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (!isPublic) return body;

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-8">
      <div className="max-w-4xl mx-auto">{body}</div>
    </div>
  );
}

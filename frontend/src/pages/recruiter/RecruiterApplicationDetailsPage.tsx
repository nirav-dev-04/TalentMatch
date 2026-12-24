import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Eye,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';
import { applicationService } from '../../services/applicationService';
import { interviewService } from '../../services/interviewService';
import type { ApplicationStatus } from '../../types/applications';
import type { InterviewType } from '../../types/interviews';
import { StatusBadge } from '../candidate/CandidateApplicationsPage';

export function RecruiterApplicationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [noteContent, setNoteContent] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);

  const [interviewerName, setInterviewerName] = useState('');
  const [interviewerEmail, setInterviewerEmail] = useState('');
  const [roundName, setRoundName] = useState('Technical');
  const [roundNumber, setRoundNumber] = useState(1);
  const [interviewType, setInterviewType] = useState<InterviewType>('Online');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [physicalLocation, setPhysicalLocation] = useState('');

  const [positionTitle, setPositionTitle] = useState('');
  const [salaryAmount, setSalaryAmount] = useState('');
  const [responseDeadline, setResponseDeadline] = useState('');
  const [offerMessage, setOfferMessage] = useState('');

  const { data: app, isLoading, isError, error } = useQuery({
    queryKey: ['recruiter-application', id],
    queryFn: () => applicationService.getRecruiterApplicationById(id!),
    enabled: Boolean(id),
  });

  const { data: matchDetails } = useQuery({
    queryKey: ['application-match-details', id],
    queryFn: () => aiService.getApplicationMatchDetails(id!),
    enabled: Boolean(id),
    retry: false,
  });

  const { data: offers = [] } = useQuery({
    queryKey: ['application-offers', id],
    queryFn: () => interviewService.getApplicationOffers(id!),
    enabled: Boolean(id),
  });

  const matchMutation = useMutation({
    mutationFn: () => aiService.matchApplication(id!),
    onSuccess: () => {
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['application-match-details', id] });
      void queryClient.invalidateQueries({ queryKey: ['job-matching-results'] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to calculate match score.')),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-application', id] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-applicants'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-pipeline'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['application-offers', id] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-interviews'] });
  };

  const scheduleMutation = useMutation({
    mutationFn: () =>
      interviewService.schedule(id!, {
        interviewerName,
        interviewerEmail: interviewerEmail || undefined,
        roundName,
        roundNumber,
        interviewType,
        scheduledStartAt: new Date(startAt).toISOString(),
        scheduledEndAt: new Date(endAt).toISOString(),
        meetingUrl: meetingUrl || undefined,
        physicalLocation: physicalLocation || undefined,
      }),
    onSuccess: () => {
      setScheduleOpen(false);
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to schedule interview.')),
  });

  const issueOfferMutation = useMutation({
    mutationFn: () =>
      interviewService.issueOffer(id!, {
        positionTitle: positionTitle || app?.jobTitle || 'Position',
        salaryAmount: salaryAmount ? Number(salaryAmount) : null,
        salaryCurrency: 'INR',
        salaryPeriod: salaryAmount ? 'Annual' : null,
        responseDeadline: new Date(responseDeadline).toISOString(),
        offerMessage: offerMessage || undefined,
      }),
    onSuccess: () => {
      setOfferOpen(false);
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to issue offer.')),
  });

  const confirmHireMutation = useMutation({
    mutationFn: () => interviewService.confirmHire(id!),
    onSuccess: () => {
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to confirm hire.')),
  });

  const statusMutation = useMutation({
    mutationFn: (newStatus: ApplicationStatus) =>
      applicationService.updateStatus(id!, {
        newStatus,
        expectedConcurrencyStamp: app?.concurrencyStamp,
      }),
    onSuccess: () => {
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to update status.')),
  });

  const addNoteMutation = useMutation({
    mutationFn: (content: string) => applicationService.addNote(id!, content),
    onSuccess: () => {
      setNoteContent('');
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to add note.')),
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (noteId: string) => applicationService.deleteNote(id!, noteId),
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Failed to delete note.')),
  });

  const handleResume = async (mode: 'download' | 'preview') => {
    if (!app) return;
    try {
      const blob = await applicationService.fetchSubmittedResumeBlob(app.id, mode);
      const url = URL.createObjectURL(blob);
      if (mode === 'preview') {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = app.resumeFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err, 'Unable to access submitted resume.'));
    }
  };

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

  const labelForTarget = (s: ApplicationStatus) => {
    if (s === 'UnderReview') return 'Mark Under Review';
    if (s === 'Shortlisted') return 'Shortlist';
    if (s === 'Rejected') return 'Reject';
    return s;
  };

  return (
    <div className="space-y-6">
      <Link
        to={`/recruiter/jobs/${app.jobId}/applicants`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#111827]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Applicants
      </Link>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left & Center: Candidate Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl font-semibold text-[#111827]">{app.candidateName}</h1>
                  <StatusBadge status={app.status} />
                </div>
                <p className="text-sm text-slate-600 mt-1">
                  {app.professionalHeadline || 'Candidate'} · Applied for <strong>{app.jobTitle}</strong>
                </p>
              </div>
              <span className="text-xs text-slate-500">
                Applied {new Date(app.appliedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {app.candidateEmail}
              </span>
              {app.phoneNumber && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {app.phoneNumber}
                </span>
              )}
              {app.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {app.location}
                </span>
              )}
            </div>

            {app.professionalSummary && (
              <p className="text-sm text-slate-600 whitespace-pre-line pt-2 border-t border-slate-100">
                {app.professionalSummary}
              </p>
            )}

            {app.coverLetter && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <h2 className="text-xs font-semibold uppercase text-slate-500">Cover Letter</h2>
                <p className="text-sm text-slate-600 whitespace-pre-line">{app.coverLetter}</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">Technical Skills</h2>
            {app.skills.length === 0 ? (
              <p className="text-sm text-slate-500">No skills listed.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {app.skills.map((s) => (
                  <span key={s.id} className="px-3 py-1 rounded-full bg-[#4F46E5]/10 text-[#4F46E5] text-xs font-medium">
                    {s.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111827]">Experience &amp; Education</h2>
            {app.experiences.map((exp) => (
              <div key={exp.id} className="p-3.5 rounded-xl border border-slate-200 text-sm">
                <p className="font-medium text-[#111827]">{exp.jobTitle} — {exp.companyName}</p>
                <p className="text-xs text-slate-500">{exp.startDate} to {exp.isCurrentlyWorking ? 'Present' : exp.endDate}</p>
              </div>
            ))}
            {app.educations.map((edu) => (
              <div key={edu.id} className="p-3.5 rounded-xl border border-slate-200 text-sm">
                <p className="font-medium text-[#111827]">{edu.degree} in {edu.fieldOfStudy}</p>
                <p className="text-xs text-slate-500">{edu.institution}</p>
              </div>
            ))}
            {app.projects.map((p) => (
              <div key={p.id} className="p-3.5 rounded-xl border border-slate-200 text-sm">
                <p className="font-medium text-[#111827]">Project: {p.title}</p>
                <p className="text-xs text-slate-600">{p.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Actions, Resume, History, Private Notes */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111827]">Recruitment Actions</h2>
            {(app.status === 'Shortlisted' || app.status === 'InterviewScheduled' || app.status === 'InterviewCompleted') && (
              <button
                type="button"
                onClick={() => setScheduleOpen(true)}
                className="w-full py-2 px-3 rounded-xl border border-indigo-200 bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100 text-xs font-medium cursor-pointer"
              >
                Schedule Interview
              </button>
            )}
            {app.status === 'InterviewCompleted' && (
              <button
                type="button"
                onClick={() => {
                  setPositionTitle(app.jobTitle);
                  setOfferOpen(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-medium cursor-pointer"
              >
                Issue Offer
              </button>
            )}
            {app.status === 'OfferIssued' && offers.some((o) => o.status === 'Accepted') && (
              <button
                type="button"
                disabled={confirmHireMutation.isPending}
                onClick={() => confirmHireMutation.mutate()}
                className="w-full py-2 px-3 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 text-xs font-medium cursor-pointer"
              >
                {confirmHireMutation.isPending ? 'Confirming...' : 'Confirm Hire'}
              </button>
            )}
            {offers.length > 0 && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-medium text-[#111827]">Latest Offer: {offers[0].status}</p>
                <p className="text-slate-500">{offers[0].positionTitle}</p>
              </div>
            )}
            {app.allowedNextStatuses.length === 0 ? (
              <p className="text-xs text-slate-500">
                No further status transitions available from <strong>{app.status}</strong> in Phase 5.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {app.allowedNextStatuses.map((target) => (
                  <button
                    key={target}
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() => statusMutation.mutate(target)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-60 ${
                      target === 'Rejected'
                        ? 'border border-red-200 text-[#DC2626] hover:bg-red-50'
                        : target === 'Shortlisted'
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
                    }`}
                  >
                    {labelForTarget(target)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#4F46E5]" />
                <h2 className="text-base font-semibold text-[#111827]">Match Analysis</h2>
              </div>
              <button
                type="button"
                disabled={matchMutation.isPending}
                onClick={() => matchMutation.mutate()}
                className="px-3 py-1 rounded-lg bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA] cursor-pointer disabled:opacity-60"
              >
                {matchMutation.isPending ? 'Running...' : matchDetails ? 'Recalculate' : 'Calculate'}
              </button>
            </div>
            {!matchDetails ? (
              <p className="text-xs text-slate-500">No match analysis calculated yet.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#4F46E5]">
                    {matchDetails.score !== null && matchDetails.score !== undefined
                      ? `${matchDetails.score}% Relevance`
                      : 'Insufficient Evidence'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {matchDetails.evidenceCompleteness}
                  </span>
                </div>
                {matchDetails.isStale && (
                  <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    Job requirements updated since this analysis. Click Recalculate.
                  </p>
                )}
                <p className="text-slate-600">{matchDetails.explanation}</p>
                <div className="space-y-1">
                  {matchDetails.componentScores.map((c) => (
                    <div key={c.criterion} className="flex justify-between text-slate-600">
                      <span>{c.criterion} ({c.weightPercent}%)</span>
                      <span className="font-medium">{c.scorePercent !== null && c.scorePercent !== undefined ? `${c.scorePercent}%` : c.status}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">
                  Last analyzed: {new Date(matchDetails.createdAt).toLocaleString()}
                </p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#4F46E5]" />
              <h2 className="text-base font-semibold text-[#111827]">Submitted Resume</h2>
            </div>
            <p className="text-xs text-slate-600 truncate">{app.resumeFileName}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleResume('preview')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => void handleResume('download')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">Private Recruiter Notes</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (noteContent.trim()) {
                  addNoteMutation.mutate(noteContent.trim());
                }
              }}
              className="space-y-2"
            >
              <textarea
                rows={3}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Add a private note (not visible to candidate)..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                disabled={addNoteMutation.isPending || !noteContent.trim()}
                className="w-full py-2 px-3 rounded-xl bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA] cursor-pointer disabled:opacity-60"
              >
                {addNoteMutation.isPending ? 'Saving...' : 'Add Note'}
              </button>
            </form>

            <div className="space-y-2.5 pt-2">
              {app.notes.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#111827]">{n.authorName}</span>
                    {n.isOwnNote && (
                      <button
                        type="button"
                        onClick={() => deleteNoteMutation.mutate(n.id)}
                        className="text-slate-400 hover:text-[#DC2626] cursor-pointer"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-slate-600 whitespace-pre-line">{n.content}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#111827]">Status History</h2>
            <ol className="space-y-2.5 text-xs">
              {app.history.map((h) => (
                <li key={h.id} className="border-l-2 border-[#4F46E5] pl-3">
                  <p className="font-medium text-[#111827]">
                    {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                  </p>
                  <p className="text-slate-400">{new Date(h.changedAt).toLocaleString()}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {scheduleOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Schedule Interview</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                scheduleMutation.mutate();
              }}
              className="space-y-3 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Interviewer Name" value={interviewerName} onChange={(e) => setInterviewerName(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-300" />
                <input type="email" placeholder="Interviewer Email (optional)" value={interviewerEmail} onChange={(e) => setInterviewerEmail(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-300" />
                <input required placeholder="Round Name (e.g., Technical)" value={roundName} onChange={(e) => setRoundName(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-300" />
                <input required type="number" min={1} value={roundNumber} onChange={(e) => setRoundNumber(Number(e.target.value))} className="px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <select value={interviewType} onChange={(e) => setInterviewType(e.target.value as InterviewType)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
                <option value="Online">Online</option>
                <option value="OnSite">On-site</option>
                <option value="Phone">Phone</option>
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600">Start</label>
                  <input required type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="text-xs text-slate-600">End</label>
                  <input required type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                </div>
              </div>
              {interviewType === 'Online' && (
                <input required type="url" placeholder="Meeting URL (https://...)" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              )}
              {interviewType === 'OnSite' && (
                <input required placeholder="Physical Location" value={physicalLocation} onChange={(e) => setPhysicalLocation(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setScheduleOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">Cancel</button>
                <button type="submit" disabled={scheduleMutation.isPending} className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium cursor-pointer">
                  {scheduleMutation.isPending ? 'Scheduling...' : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {offerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Issue Job Offer</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                issueOfferMutation.mutate();
              }}
              className="space-y-3 text-sm"
            >
              <input required placeholder="Position Title" value={positionTitle} onChange={(e) => setPositionTitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min={0} placeholder="Annual Salary (INR, optional)" value={salaryAmount} onChange={(e) => setSalaryAmount(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-300" />
                <div>
                  <label className="text-xs text-slate-600">Response Deadline</label>
                  <input required type="datetime-local" value={responseDeadline} onChange={(e) => setResponseDeadline(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                </div>
              </div>
              <textarea rows={3} placeholder="Offer message (optional)" value={offerMessage} onChange={(e) => setOfferMessage(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOfferOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">Cancel</button>
                <button type="submit" disabled={issueOfferMutation.isPending} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium cursor-pointer">
                  {issueOfferMutation.isPending ? 'Issuing...' : 'Issue Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

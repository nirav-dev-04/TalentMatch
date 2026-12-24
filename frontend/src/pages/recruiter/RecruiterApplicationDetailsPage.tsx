import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Download,
  Eye,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  Minimize2,
  Phone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';
import { applicationService } from '../../services/applicationService';
import { interviewService } from '../../services/interviewService';
import type { ApplicationStatus } from '../../types/applications';
import type { InterviewType } from '../../types/interviews';
import { useToast } from '../../components/ui/ToastContext';
import {
  ConfirmationDialog,
  ErrorState,
  ProgressRing,
  SemanticStatusBadge,
  SkillTag,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

type EvaluationTab = 'overview' | 'timeline' | 'offers';

export function RecruiterApplicationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<EvaluationTab>('overview');
  const [noteContent, setNoteContent] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [confirmHireOpen, setConfirmHireOpen] = useState(false);

  // Resume Preview Modal
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);

  // Schedule Interview State
  const [interviewerName, setInterviewerName] = useState('');
  const [interviewerEmail, setInterviewerEmail] = useState('');
  const [roundName, setRoundName] = useState('Technical');
  const [roundNumber, setRoundNumber] = useState(1);
  const [interviewType, setInterviewType] = useState<InterviewType>('Online');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [physicalLocation, setPhysicalLocation] = useState('');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Offer State
  const [positionTitle, setPositionTitle] = useState('');
  const [salaryAmount, setSalaryAmount] = useState('');
  const [responseDeadline, setResponseDeadline] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [offerError, setOfferError] = useState<string | null>(null);

  const { data: app, isLoading, isError, error, refetch } = useQuery({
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

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-application', id] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-applicants'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-pipeline'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['application-offers', id] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-interviews'] });
  };

  const matchMutation = useMutation({
    mutationFn: () => aiService.matchApplication(id!),
    onSuccess: () => {
      showToast('Match relevance recalculated.', 'success');
      void queryClient.invalidateQueries({ queryKey: ['application-match-details', id] });
      void queryClient.invalidateQueries({ queryKey: ['job-matching-results'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to calculate match score.'), 'error');
    },
  });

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
      setScheduleError(null);
      showToast('Interview scheduled successfully.', 'success');
      invalidate();
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, 'Failed to schedule interview.');
      setScheduleError(msg);
      showToast(msg, 'error');
    },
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
      setOfferError(null);
      showToast('Offer issued to candidate.', 'success');
      invalidate();
    },
    onError: (err) => {
      const msg = extractApiErrorMessage(err, 'Failed to issue offer.');
      setOfferError(msg);
      showToast(msg, 'error');
    },
  });

  const confirmHireMutation = useMutation({
    mutationFn: () => interviewService.confirmHire(id!),
    onSuccess: () => {
      setConfirmHireOpen(false);
      showToast('Candidate hire confirmed!', 'success');
      invalidate();
    },
    onError: (err) => {
      setConfirmHireOpen(false);
      showToast(extractApiErrorMessage(err, 'Failed to confirm hire.'), 'error');
    },
  });

  const statusMutation = useMutation({
    mutationFn: (newStatus: ApplicationStatus) =>
      applicationService.updateStatus(id!, {
        newStatus,
        expectedConcurrencyStamp: app?.concurrencyStamp,
      }),
    onSuccess: (_, newStatus) => {
      setConfirmReject(false);
      showToast(`Application moved to ${newStatus}.`, 'success');
      invalidate();
    },
    onError: (err) => {
      setConfirmReject(false);
      showToast(extractApiErrorMessage(err, 'Failed to update status.'), 'error');
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: (content: string) => applicationService.addNote(id!, content),
    onSuccess: () => {
      setNoteContent('');
      showToast('Private note saved.', 'success');
      invalidate();
    },
    onError: (err) => showToast(extractApiErrorMessage(err, 'Failed to add note.'), 'error'),
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (noteId: string) => applicationService.deleteNote(id!, noteId),
    onSuccess: () => {
      showToast('Note deleted.', 'success');
      invalidate();
    },
    onError: (err) => showToast(extractApiErrorMessage(err, 'Failed to delete note.'), 'error'),
  });

  const handleResume = async (mode: 'download' | 'preview') => {
    if (!app) return;
    if (mode === 'preview') setPreviewLoading(true);
    try {
      const blob = await applicationService.fetchSubmittedResumeBlob(app.id, mode);
      const url = URL.createObjectURL(blob);
      if (mode === 'preview') {
        setPreviewUrl(url);
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = app.resumeFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Unable to access submitted resume.'), 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewFullscreen(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <StatGridSkeleton />
      </div>
    );
  }

  if (isError || !app) {
    return (
      <div className="space-y-4">
        <Link
          to="/recruiter/applicants"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applicants
        </Link>
        <ErrorState
          message={extractApiErrorMessage(error, 'Application not found.')}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const initials = app.candidateName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const labelForTarget = (s: ApplicationStatus) => {
    if (s === 'UnderReview') return 'Mark Under Review';
    if (s === 'Shortlisted') return 'Shortlist Candidate';
    if (s === 'Rejected') return 'Reject Application';
    return s;
  };

  return (
    <div className="space-y-6">
      <Link
        to={`/recruiter/jobs/${app.jobId}/applicants`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Applicants
      </Link>

      {/* Candidate Header */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8F4EE] text-lg font-bold text-[#075E46] font-heading">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-xl font-extrabold text-[#172B24] sm:text-2xl">
                  {app.candidateName}
                </h1>
                <SemanticStatusBadge status={app.status} />
              </div>
              <p className="mt-0.5 text-sm text-[#64746C]">
                {app.professionalHeadline || 'Candidate'} · Applied for{' '}
                <Link to={`/recruiter/jobs/${app.jobId}`} className="font-semibold text-[#075E46] hover:underline">
                  {app.jobTitle}
                </Link>
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#64746C]">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-[#075E46]" />
                  {app.candidateEmail}
                </span>
                {app.phoneNumber && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-[#075E46]" />
                    {app.phoneNumber}
                  </span>
                )}
                {app.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#075E46]" />
                    {app.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span className="text-xs font-medium text-[#64746C] self-start sm:self-center">
            Applied {new Date(app.appliedAt).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Evaluation Area */}
        <div className="lg:col-span-8 space-y-6">
          {/* Tabs */}
          <div className="flex gap-2 rounded-2xl border border-[#DDE7E1] bg-white p-1.5 shadow-xs">
            {(
              [
                { id: 'overview', label: 'Candidate Profile' },
                { id: 'timeline', label: `Timeline & Notes (${app.notes.length})` },
                { id: 'offers', label: `Offers (${offers.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex-1 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#E8F4EE] text-[#075E46]'
                    : 'text-[#64746C] hover:text-[#172B24]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {(app.professionalSummary || app.coverLetter) && (
                <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
                  {app.professionalSummary && (
                    <div className="space-y-1.5">
                      <h2 className="font-heading text-sm font-bold text-[#172B24]">
                        Professional Summary
                      </h2>
                      <p className="text-sm leading-relaxed text-[#64746C] whitespace-pre-line">
                        {app.professionalSummary}
                      </p>
                    </div>
                  )}
                  {app.coverLetter && (
                    <div className="space-y-1.5 border-t border-[#DDE7E1] pt-4">
                      <h2 className="font-heading text-sm font-bold text-[#172B24]">Cover Letter</h2>
                      <p className="text-sm leading-relaxed text-[#64746C] whitespace-pre-line">
                        {app.coverLetter}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-3">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Technical Skills</h2>
                {app.skills.length === 0 ? (
                  <p className="text-sm text-[#64746C]">No skills listed.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {app.skills.map((s) => (
                      <SkillTag key={s.id} label={s.name} variant="matched" />
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Experience, Education &amp; Projects
                </h2>
                {app.experiences.length === 0 &&
                app.educations.length === 0 &&
                app.projects.length === 0 ? (
                  <p className="text-sm text-[#64746C]">No profile entries listed yet.</p>
                ) : (
                  <div className="space-y-3">
                    {app.experiences.map((exp) => (
                      <div
                        key={exp.id}
                        className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-4 text-sm"
                      >
                        <p className="font-semibold text-[#172B24]">
                          {exp.jobTitle} — {exp.companyName}
                        </p>
                        <p className="text-xs text-[#64746C]">
                          {exp.startDate} to {exp.isCurrentlyWorking ? 'Present' : exp.endDate}
                        </p>
                      </div>
                    ))}
                    {app.educations.map((edu) => (
                      <div
                        key={edu.id}
                        className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-4 text-sm"
                      >
                        <p className="font-semibold text-[#172B24]">
                          {edu.degree} in {edu.fieldOfStudy}
                        </p>
                        <p className="text-xs text-[#64746C]">{edu.institution}</p>
                      </div>
                    ))}
                    {app.projects.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-4 text-sm"
                      >
                        <p className="font-semibold text-[#172B24]">Project: {p.title}</p>
                        <p className="text-xs text-[#64746C] mt-1">{p.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Application Status History
                </h2>
                <ol className="space-y-3 border-l-2 border-[#E8F4EE] pl-4">
                  {app.history.map((h) => (
                    <li key={h.id} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-[#075E46] ring-4 ring-white" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#172B24]">
                          {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                        </span>
                        <span className="text-[#64746C]">
                          {new Date(h.changedAt).toLocaleString()}
                        </span>
                      </div>
                      {h.publicMessage && <p className="mt-0.5 text-[#64746C]">{h.publicMessage}</p>}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Private Recruiter Notes
                </h2>
                <p className="text-xs text-[#64746C]">
                  Internal notes are visible only to authorized recruiters at your company.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (noteContent.trim()) addNoteMutation.mutate(noteContent.trim());
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Add a private evaluation note..."
                    className="flex-1 rounded-xl border border-[#DDE7E1] px-3.5 py-2 text-sm focus:border-[#075E46] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={addNoteMutation.isPending || !noteContent.trim()}
                    className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-50 cursor-pointer"
                  >
                    {addNoteMutation.isPending ? 'Saving...' : 'Add Note'}
                  </button>
                </form>

                {app.notes.length === 0 ? (
                  <p className="text-xs text-[#64746C]">No private notes recorded yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {app.notes.map((n) => (
                      <li
                        key={n.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-3.5 text-xs"
                      >
                        <div>
                          <p className="text-[#172B24]">{n.content}</p>
                          <p className="mt-1 text-[11px] text-[#64746C]">
                            {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteNoteMutation.mutate(n.id)}
                          aria-label="Delete note"
                          className="p-1 text-[#64746C] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'offers' && (
            <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Offer History</h2>
                {app.status === 'InterviewCompleted' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPositionTitle(app.jobTitle);
                      setOfferOpen(true);
                    }}
                    className="rounded-xl bg-[#075E46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                  >
                    Create Offer
                  </button>
                )}
              </div>

              {offers.length === 0 ? (
                <p className="text-sm text-[#64746C]">No offers have been issued for this application.</p>
              ) : (
                <ul className="space-y-3">
                  {offers.map((o) => (
                    <li
                      key={o.id}
                      className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/60 p-4 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-[#172B24]">
                          {o.positionTitle}
                        </span>
                        <SemanticStatusBadge status={o.status} />
                      </div>
                      {o.salaryAmount && (
                        <p className="text-[#172B24]">
                          Compensation: {o.salaryCurrency} {o.salaryAmount.toLocaleString()} ({o.salaryPeriod ?? 'Annual'})
                        </p>
                      )}
                      <p className="text-[#64746C]">
                        Response Deadline: {new Date(o.responseDeadline).toLocaleDateString()}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right Evaluation & Actions Panel */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {/* Recruitment Actions */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm space-y-3.5">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#64746C]">
              Recruitment Actions
            </h2>

            {(app.status === 'Shortlisted' ||
              app.status === 'InterviewScheduled' ||
              app.status === 'InterviewCompleted') && (
              <button
                type="button"
                onClick={() => setScheduleOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#0D8A62]/30 bg-[#E8F4EE] px-3.5 py-2.5 text-xs font-semibold text-[#075E46] hover:bg-[#075E46] hover:text-white transition-colors cursor-pointer"
              >
                <Calendar className="h-3.5 w-3.5" />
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
                className="w-full rounded-xl bg-[#075E46] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
              >
                Issue Offer
              </button>
            )}

            {app.status === 'OfferIssued' && offers.some((o) => o.status === 'Accepted') && (
              <button
                type="button"
                onClick={() => setConfirmHireOpen(true)}
                className="w-full rounded-xl bg-[#075E46] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
              >
                Confirm Hire
              </button>
            )}

            {app.allowedNextStatuses.length === 0 ? (
              <p className="text-xs text-[#64746C]">
                No further status transitions available from <strong>{app.status}</strong>.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {app.allowedNextStatuses.map((target) => (
                  <button
                    key={target}
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() => {
                      if (target === 'Rejected') setConfirmReject(true);
                      else statusMutation.mutate(target);
                    }}
                    className={`w-full rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      target === 'Rejected'
                        ? 'border border-red-200 bg-red-50/50 text-[#DC2626] hover:bg-red-100'
                        : target === 'Shortlisted'
                          ? 'bg-[#075E46] text-white hover:bg-[#0D8A62]'
                          : 'border border-[#DDE7E1] bg-[#F5F8F6] text-[#172B24] hover:border-[#075E46]'
                    }`}
                  >
                    {labelForTarget(target)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* AI Match Analysis */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#075E46]" />
                <h2 className="font-heading text-sm font-bold text-[#172B24]">Match Analysis</h2>
              </div>
              <button
                type="button"
                disabled={matchMutation.isPending}
                onClick={() => matchMutation.mutate()}
                className="rounded-lg bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
              >
                {matchMutation.isPending ? 'Running...' : matchDetails ? 'Recalculate' : 'Calculate'}
              </button>
            </div>

            {!matchDetails ? (
              <p className="text-xs text-[#64746C]">
                No match analysis calculated yet. Click Calculate to run deterministic scoring.
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-3">
                  {matchDetails.score !== null && matchDetails.score !== undefined ? (
                    <ProgressRing percentage={matchDetails.score} size={52} strokeWidth={5} />
                  ) : (
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 font-semibold text-[#D97706]">
                      Insufficient Evidence
                    </span>
                  )}
                  <div className="space-y-1">
                    <SemanticStatusBadge status={matchDetails.evidenceCompleteness} />
                    <p className="text-[11px] text-[#64746C]">
                      Analyzed {new Date(matchDetails.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {matchDetails.isStale && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[#D97706]">
                    Job requirements updated since this analysis. Click Recalculate.
                  </p>
                )}

                <p className="text-[#64746C] leading-relaxed">{matchDetails.explanation}</p>

                <div className="space-y-2 border-t border-[#DDE7E1] pt-3">
                  {matchDetails.componentScores.map((c) => (
                    <div key={c.criterion} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#172B24] font-medium">
                          {c.criterion} ({c.weightPercent}%)
                        </span>
                        <span className="font-semibold text-[#075E46]">
                          {c.scorePercent !== null && c.scorePercent !== undefined
                            ? `${c.scorePercent}%`
                            : c.status}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#E8F4EE] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0D8A62]"
                          style={{ width: `${c.scorePercent ?? 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submitted Resume */}
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#075E46]" />
              <h2 className="font-heading text-sm font-bold text-[#172B24]">Submitted Resume</h2>
            </div>
            <p className="truncate text-xs text-[#64746C]">{app.resumeFileName}</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={previewLoading}
                onClick={() => void handleResume('preview')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3 py-2 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
              >
                {previewLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                Preview
              </button>
              <button
                type="button"
                onClick={() => void handleResume('download')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Submitted resume preview"
        >
          <div
            className={`flex flex-col rounded-2xl border border-[#DDE7E1] bg-white shadow-2xl overflow-hidden ${
              previewFullscreen ? 'h-[95vh] w-[96vw]' : 'h-[82vh] w-full max-w-4xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#DDE7E1] px-5 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-[#075E46] shrink-0" />
                <span className="truncate text-sm font-semibold text-[#172B24]">
                  {app.resumeFileName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewFullscreen((v) => !v)}
                  aria-label={previewFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24] cursor-pointer"
                >
                  {previewFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Close resume preview"
                  className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewUrl}
              title={`Preview of ${app.resumeFileName}`}
              className="h-full w-full flex-1 bg-[#F5F8F6]"
            />
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {scheduleOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-3">
              <h3 id="schedule-modal-title" className="font-heading text-base font-bold text-[#172B24]">
                Schedule Interview — {app.candidateName}
              </h3>
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                className="p-1 text-[#64746C] hover:text-[#172B24] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {scheduleError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                {scheduleError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setScheduleError(null);
                scheduleMutation.mutate();
              }}
              className="space-y-3.5 text-sm"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Interviewer Name *</label>
                  <input
                    required
                    value={interviewerName}
                    onChange={(e) => setInterviewerName(e.target.value)}
                    placeholder="Priya Sharma"
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Interviewer Email</label>
                  <input
                    type="email"
                    value={interviewerEmail}
                    onChange={(e) => setInterviewerEmail(e.target.value)}
                    placeholder="interviewer@company.com"
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Round Name *</label>
                  <input
                    required
                    value={roundName}
                    onChange={(e) => setRoundName(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Round #</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={roundNumber}
                    onChange={(e) => setRoundNumber(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Interview Mode</label>
                  <select
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value as InterviewType)}
                    className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3 py-2 text-sm"
                  >
                    <option value="Online">Online</option>
                    <option value="OnSite">On-Site</option>
                    <option value="Phone">Phone</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Local Timezone</label>
                  <input
                    disabled
                    value={Intl.DateTimeFormat().resolvedOptions().timeZone}
                    className="w-full rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3 py-2 text-xs text-[#64746C]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Start Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">End Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {interviewType === 'Online' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Meeting URL *</label>
                  <input
                    type="url"
                    required
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder="https://meet.example.com/room"
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
              )}

              {interviewType === 'OnSite' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172B24]">Physical Location *</label>
                  <input
                    required
                    value={physicalLocation}
                    onChange={(e) => setPhysicalLocation(e.target.value)}
                    placeholder="Office address & room"
                    className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#DDE7E1] pt-3">
                <button
                  type="button"
                  onClick={() => setScheduleOpen(false)}
                  className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduleMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                >
                  {scheduleMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {scheduleMutation.isPending ? 'Scheduling...' : 'Schedule Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Offer Modal */}
      {offerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-3">
              <h3 id="offer-modal-title" className="font-heading text-base font-bold text-[#172B24]">
                Issue Job Offer — {app.candidateName}
              </h3>
              <button
                type="button"
                onClick={() => setOfferOpen(false)}
                className="p-1 text-[#64746C] hover:text-[#172B24] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {offerError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                {offerError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setOfferError(null);
                issueOfferMutation.mutate();
              }}
              className="space-y-3.5 text-sm"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">Position Title *</label>
                <input
                  required
                  value={positionTitle}
                  onChange={(e) => setPositionTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">
                  Annual Compensation (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={salaryAmount}
                  onChange={(e) => setSalaryAmount(e.target.value)}
                  placeholder="600000"
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">Response Deadline *</label>
                <input
                  type="datetime-local"
                  required
                  value={responseDeadline}
                  onChange={(e) => setResponseDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#172B24]">Offer Message / Terms</label>
                <textarea
                  rows={3}
                  value={offerMessage}
                  onChange={(e) => setOfferMessage(e.target.value)}
                  placeholder="Welcome to the team! Please review the offer terms..."
                  className="w-full rounded-xl border border-[#DDE7E1] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2.5 border-t border-[#DDE7E1] pt-3">
                <button
                  type="button"
                  onClick={() => setOfferOpen(false)}
                  className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={issueOfferMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                >
                  {issueOfferMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {issueOfferMutation.isPending ? 'Issuing...' : 'Issue Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Reject */}
      <ConfirmationDialog
        open={confirmReject}
        title="Reject Application"
        description={`Are you sure you want to reject ${app.candidateName}'s application for ${app.jobTitle}? Active interviews will be cancelled.`}
        confirmLabel="Reject Application"
        variant="danger"
        isPending={statusMutation.isPending}
        onCancel={() => setConfirmReject(false)}
        onConfirm={() => statusMutation.mutate('Rejected')}
      />

      {/* Confirm Hire */}
      <ConfirmationDialog
        open={confirmHireOpen}
        title="Confirm Hire"
        description={`Confirm hiring ${app.candidateName} for ${app.jobTitle}? This marks the application as Hired.`}
        confirmLabel="Confirm Hire"
        variant="primary"
        isPending={confirmHireMutation.isPending}
        onCancel={() => setConfirmHireOpen(false)}
        onConfirm={() => confirmHireMutation.mutate()}
      />
    </div>
  );
}

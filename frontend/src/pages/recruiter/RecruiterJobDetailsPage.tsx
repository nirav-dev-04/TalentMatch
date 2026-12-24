import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Edit3,
  Kanban,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';
import { useToast } from '../../components/ui/ToastContext';
import {
  ConfirmationDialog,
  ErrorState,
  SemanticStatusBadge,
  SkillTag,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

export function RecruiterJobDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmAction, setConfirmAction] = useState<'publish' | 'close' | 'archive' | null>(null);

  const { data: job, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['recruiter-job', id],
    queryFn: () => recruiterService.getRecruiterJobById(id!),
    enabled: Boolean(id),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-job', id] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-jobs'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
  };

  const publishMutation = useMutation({
    mutationFn: () => recruiterService.publishJob(id!),
    onSuccess: () => {
      setConfirmAction(null);
      showToast('Job published successfully.', 'success');
      invalidate();
    },
    onError: (err) => {
      setConfirmAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to publish job.'), 'error');
    },
  });

  const closeMutation = useMutation({
    mutationFn: () => recruiterService.closeJob(id!),
    onSuccess: () => {
      setConfirmAction(null);
      showToast('Job closed.', 'success');
      invalidate();
    },
    onError: (err) => {
      setConfirmAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to close job.'), 'error');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => recruiterService.archiveJob(id!),
    onSuccess: () => {
      setConfirmAction(null);
      showToast('Job archived.', 'success');
      invalidate();
    },
    onError: (err) => {
      setConfirmAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to archive job.'), 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl space-y-6">
        <StatGridSkeleton />
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="max-w-5xl space-y-4">
        <Link
          to="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Jobs
        </Link>
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load job details.')}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const requiredSkills = job.skills.filter((s) => s.isRequired);
  const preferredSkills = job.skills.filter((s) => !s.isRequired);

  return (
    <div className="max-w-5xl space-y-6">
      <Link
        to="/recruiter/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Job Management
      </Link>

      {/* Header Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-extrabold text-[#172B24]">{job.title}</h1>
              <SemanticStatusBadge status={job.status} />
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-[#64746C]">
              <span>{job.companyName}</span>
              {job.department && <span>· {job.department}</span>}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {job.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5" /> {job.jobType} · {job.workMode}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {job.status !== 'Archived' && (
              <Link
                to={`/recruiter/jobs/${job.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Job
              </Link>
            )}
            {(job.status === 'Draft' || job.status === 'Closed') && (
              <button
                type="button"
                onClick={() => setConfirmAction('publish')}
                className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
              >
                Publish Job
              </button>
            )}
            {job.status === 'Published' && (
              <button
                type="button"
                onClick={() => setConfirmAction('close')}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#D97706] hover:bg-amber-100 cursor-pointer"
              >
                Close Job
              </button>
            )}
            {(job.status === 'Draft' || job.status === 'Closed') && (
              <button
                type="button"
                onClick={() => setConfirmAction('archive')}
                className="rounded-xl border border-[#DDE7E1] px-3.5 py-2 text-xs font-semibold text-[#64746C] hover:bg-[#F5F8F6] cursor-pointer"
              >
                Archive
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2-Column Content + Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-6">
            <div className="space-y-2">
              <h2 className="font-heading text-base font-bold text-[#172B24]">Job Overview</h2>
              <p className="text-sm leading-relaxed text-[#172B24]/85 whitespace-pre-line">
                {job.description}
              </p>
            </div>

            {job.responsibilities && (
              <div className="space-y-2 border-t border-[#DDE7E1] pt-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Responsibilities</h2>
                <p className="text-sm leading-relaxed text-[#172B24]/85 whitespace-pre-line">
                  {job.responsibilities}
                </p>
              </div>
            )}

            {job.qualifications && (
              <div className="space-y-2 border-t border-[#DDE7E1] pt-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">Qualifications</h2>
                <p className="text-sm leading-relaxed text-[#172B24]/85 whitespace-pre-line">
                  {job.qualifications}
                </p>
              </div>
            )}

            <div className="space-y-4 border-t border-[#DDE7E1] pt-5">
              <h2 className="font-heading text-base font-bold text-[#172B24]">Skills</h2>
              {job.skills.length === 0 ? (
                <p className="text-sm text-[#64746C]">No skills specified.</p>
              ) : (
                <div className="space-y-3">
                  {requiredSkills.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                        Required Skills
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {requiredSkills.map((s) => (
                          <SkillTag key={s.skillId} label={s.name} variant="required" />
                        ))}
                      </div>
                    </div>
                  )}
                  {preferredSkills.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                        Preferred Skills
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {preferredSkills.map((s) => (
                          <SkillTag key={s.skillId} label={s.name} variant="preferred" />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Summary Panel */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#64746C]">
              Recruitment Actions
            </h2>
            <div className="space-y-2.5">
              <Link
                to={`/recruiter/jobs/${job.id}/applicants`}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62] transition-colors"
              >
                <Users className="h-4 w-4" /> View Applicants
              </Link>
              <Link
                to={`/recruiter/jobs/${job.id}/matching`}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#0D8A62]/30 bg-[#E8F4EE] px-4 py-2.5 text-sm font-semibold text-[#075E46] hover:bg-[#075E46] hover:text-white transition-colors"
              >
                <Sparkles className="h-4 w-4" /> Run AI Matching
              </Link>
              <Link
                to="/recruiter/pipeline"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2.5 text-sm font-semibold text-[#172B24] hover:border-[#0D8A62]"
              >
                <Kanban className="h-4 w-4" /> Hiring Pipeline
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm space-y-3 text-xs">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#64746C]">
              Job Metadata
            </h2>
            <dl className="space-y-2.5">
              <div className="flex justify-between gap-2">
                <dt className="text-[#64746C]">Experience Level</dt>
                <dd className="font-semibold text-[#172B24]">{job.experienceLevel}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64746C]">Vacancies</dt>
                <dd className="font-semibold text-[#172B24]">{job.numberOfVacancies}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64746C]">Compensation</dt>
                <dd className="font-semibold text-[#172B24] text-right">
                  {job.minimumSalary || job.maximumSalary
                    ? `${job.salaryCurrency} ${job.minimumSalary ?? 0} – ${job.maximumSalary ?? 0} (${job.salaryPeriod ?? ''})`
                    : 'Not specified'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64746C]">Deadline</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-[#172B24]">
                  <Calendar className="h-3.5 w-3.5 text-[#075E46]" />
                  {job.applicationDeadline
                    ? new Date(job.applicationDeadline).toLocaleDateString()
                    : 'Open'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#DDE7E1] pt-2">
                <dt className="text-[#64746C]">Created</dt>
                <dd className="text-[#172B24]">{new Date(job.createdAt).toLocaleDateString()}</dd>
              </div>
              {job.publishedAt && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64746C]">Published</dt>
                  <dd className="text-[#172B24]">{new Date(job.publishedAt).toLocaleDateString()}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === 'publish'
            ? 'Publish Job Opening'
            : confirmAction === 'close'
              ? 'Close Job Opening'
              : 'Archive Job Opening'
        }
        description={
          confirmAction === 'publish'
            ? `Publish "${job.title}" so candidates can discover and apply?`
            : confirmAction === 'close'
              ? `Close "${job.title}"? Existing applicants will remain accessible.`
              : `Archive "${job.title}"? Archived jobs cannot be reopened or edited.`
        }
        confirmLabel={
          confirmAction === 'publish'
            ? 'Publish Job'
            : confirmAction === 'close'
              ? 'Close Job'
              : 'Archive Job'
        }
        variant={confirmAction === 'archive' ? 'danger' : 'primary'}
        isPending={
          publishMutation.isPending || closeMutation.isPending || archiveMutation.isPending
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'publish') publishMutation.mutate();
          if (confirmAction === 'close') closeMutation.mutate();
          if (confirmAction === 'archive') archiveMutation.mutate();
        }}
      />
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';

export function RecruiterJobDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: job, isLoading, isError, error } = useQuery({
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
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Unable to publish job.')),
  });

  const closeMutation = useMutation({
    mutationFn: () => recruiterService.closeJob(id!),
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Unable to close job.')),
  });

  const archiveMutation = useMutation({
    mutationFn: () => recruiterService.archiveJob(id!),
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Unable to archive job.')),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-[#DC2626]">
        {extractApiErrorMessage(error, 'Failed to load job details.')}
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#111827]">
        <ArrowLeft className="w-4 h-4" />
        Back to Jobs
      </Link>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold text-[#111827]">{job.title}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                {job.status}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {job.companyName} · {job.location} · {job.jobType} · {job.workMode}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/recruiter/jobs/${job.id}/matching`}
              className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100 text-xs font-medium"
            >
              AI Matching
            </Link>
            <Link
              to={`/recruiter/jobs/${job.id}/applicants`}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium"
            >
              View Applicants
            </Link>
            {job.status !== 'Archived' && (
              <Link
                to={`/recruiter/jobs/${job.id}/edit`}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium"
              >
                Edit
              </Link>
            )}
            {(job.status === 'Draft' || job.status === 'Closed') && (
              <button
                type="button"
                onClick={() => publishMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA] cursor-pointer"
              >
                Publish
              </button>
            )}
            {job.status === 'Published' && (
              <button
                type="button"
                onClick={() => closeMutation.mutate()}
                className="px-4 py-2 rounded-xl border border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer"
              >
                Close Job
              </button>
            )}
            {(job.status === 'Draft' || job.status === 'Closed') && (
              <button
                type="button"
                onClick={() => archiveMutation.mutate()}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium cursor-pointer"
              >
                Archive
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">Experience</span>
            <span className="font-medium text-[#111827]">{job.experienceLevel}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Vacancies</span>
            <span className="font-medium text-[#111827]">{job.numberOfVacancies}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Salary</span>
            <span className="font-medium text-[#111827]">
              {job.minimumSalary || job.maximumSalary
                ? `${job.salaryCurrency} ${job.minimumSalary ?? 0} - ${job.maximumSalary ?? 0} (${job.salaryPeriod ?? ''})`
                : 'Not specified'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Deadline</span>
            <span className="font-medium text-[#111827]">
              {job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : 'Open'}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-[#111827]">Description</h2>
          <p className="text-sm text-slate-600 whitespace-pre-line">{job.description}</p>
        </div>

        {job.responsibilities && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[#111827]">Responsibilities</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{job.responsibilities}</p>
          </div>
        )}

        {job.qualifications && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[#111827]">Qualifications</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{job.qualifications}</p>
          </div>
        )}

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-[#111827]">Skills</h2>
          {job.skills.length === 0 ? (
            <p className="text-sm text-slate-500">No skills specified.</p>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}

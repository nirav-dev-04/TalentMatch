import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { recruiterService } from '../../services/recruiterService';
import type { ApplicationStatus } from '../../types/applications';

const STAGE_LABELS: Record<ApplicationStatus, string> = {
  Applied: 'Applied',
  UnderReview: 'Under Review',
  Shortlisted: 'Shortlisted',
  InterviewScheduled: 'Interview',
  InterviewCompleted: 'Interview',
  OfferIssued: 'Offer',
  Hired: 'Hired',
  Rejected: 'Rejected',
  Withdrawn: 'Withdrawn',
};

export function RecruiterPipelinePage() {
  const queryClient = useQueryClient();
  const [selectedJobId, setSelectedJobId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: jobsData } = useQuery({
    queryKey: ['recruiter-jobs-dropdown'],
    queryFn: () => recruiterService.getRecruiterJobs({ pageSize: 50 }),
  });

  const { data: pipeline, isLoading } = useQuery({
    queryKey: ['recruiter-pipeline', selectedJobId],
    queryFn: () => applicationService.getPipeline(selectedJobId || undefined),
  });

  const transitionMutation = useMutation({
    mutationFn: ({
      appId,
      newStatus,
      stamp,
    }: {
      appId: string;
      newStatus: ApplicationStatus;
      stamp: string;
    }) =>
      applicationService.updateStatus(appId, {
        newStatus,
        expectedConcurrencyStamp: stamp,
      }),
    onSuccess: () => {
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['recruiter-pipeline'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-applicants'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Invalid status transition.')),
  });

  const allowedTransitionsFor = (status: ApplicationStatus): ApplicationStatus[] => {
    if (status === 'Applied') return ['UnderReview', 'Shortlisted', 'Rejected'];
    if (status === 'UnderReview') return ['Shortlisted', 'Rejected'];
    if (status === 'Shortlisted') return ['Rejected'];
    return [];
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">Hiring Pipeline</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review applicants across recruitment stages with validated transitions.
          </p>
        </div>

        <select
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white min-w-56"
        >
          <option value="">All Company Jobs</option>
          {jobsData?.items.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoading || !pipeline ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {pipeline.stages.map((stage) => (
            <div
              key={stage.status}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#111827]">
                  {STAGE_LABELS[stage.status]}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  {stage.count}
                </span>
              </div>

              {stage.applications.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No candidates</p>
              ) : (
                <div className="space-y-2.5">
                  {stage.applications.map((app) => {
                    const targets = allowedTransitionsFor(app.status);
                    return (
                      <div
                        key={app.id}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#111827] truncate">
                            {app.candidateName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{app.jobTitle}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <Link
                            to={`/recruiter/applications/${app.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </Link>

                          {targets.length > 0 && (
                            <select
                              defaultValue=""
                              aria-label={`Move ${app.candidateName}`}
                              onChange={(e) => {
                                if (!e.target.value) return;
                                transitionMutation.mutate({
                                  appId: app.id,
                                  newStatus: e.target.value as ApplicationStatus,
                                  stamp: app.concurrencyStamp,
                                });
                                e.target.value = '';
                              }}
                              className="px-2 py-1 text-xs rounded-lg border border-slate-300 bg-white"
                            >
                              <option value="" disabled>
                                Move to...
                              </option>
                              {targets.map((t) => (
                                <option key={t} value={t}>
                                  {STAGE_LABELS[t]}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

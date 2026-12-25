import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Eye, Kanban, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { recruiterService } from '../../services/recruiterService';
import type { ApplicationStatus } from '../../types/applications';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
} from '../../components/ui/EmeraldPrimitives';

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
  const { showToast } = useToast();
  const boardRef = useRef<HTMLDivElement | null>(null);
  const columnRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [selectedJobId, setSelectedJobId] = useState('');
  const [search, setSearch] = useState('');
  const [draggingApp, setDraggingApp] = useState<{
    id: string;
    status: ApplicationStatus;
    concurrencyStamp: string;
    candidateName: string;
  } | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ApplicationStatus | null>(null);
  const [pendingReject, setPendingReject] = useState<{
    appId: string;
    stamp: string;
    candidateName: string;
  } | null>(null);

  const { data: jobsData } = useQuery({
    queryKey: ['recruiter-jobs-dropdown'],
    queryFn: () => recruiterService.getRecruiterJobs({ pageSize: 50 }),
  });

  const { data: pipeline, isLoading, isError, error, refetch } = useQuery({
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
    onSuccess: (_, vars) => {
      showToast(`Candidate moved to ${STAGE_LABELS[vars.newStatus]}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['recruiter-pipeline'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-applicants'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Invalid status transition.'), 'error');
    },
  });

  const allowedTransitionsFor = (status: ApplicationStatus): ApplicationStatus[] => {
    if (status === 'Applied') return ['UnderReview', 'Shortlisted', 'Rejected'];
    if (status === 'UnderReview') return ['Shortlisted', 'Rejected'];
    if (status === 'Shortlisted') return ['Rejected'];
    return [];
  };

  const handleDropOnStage = (targetStage: ApplicationStatus) => {
    setDragOverStage(null);
    if (!draggingApp) return;

    const current = draggingApp;
    setDraggingApp(null);

    if (current.status === targetStage) return;

    const allowed = allowedTransitionsFor(current.status);
    if (!allowed.includes(targetStage)) {
      showToast(
        `Cannot move directly from ${STAGE_LABELS[current.status]} to ${STAGE_LABELS[targetStage]}. Interview and offer transitions are managed from Application Details.`,
        'error'
      );
      return;
    }

    if (transitionMutation.isPending) return;
    if (targetStage === 'Rejected') {
      setPendingReject({
        appId: current.id,
        stamp: current.concurrencyStamp,
        candidateName: current.candidateName,
      });
      return;
    }

    transitionMutation.mutate({
      appId: current.id,
      newStatus: targetStage,
      stamp: current.concurrencyStamp,
    });
  };

  const totalCount =
    pipeline?.stages.reduce((acc, s) => acc + s.count, 0) ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hiring Pipeline"
        description={
          pipeline
            ? `${totalCount} candidate${totalCount === 1 ? '' : 's'} across recruitment stages. Drag cards or use the stage selector.`
            : 'Review and advance applicants across recruitment stages.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64746C]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter candidates..."
                className="rounded-xl border border-[#DDE7E1] bg-white py-2 pl-8 pr-3 text-xs text-[#172B24] focus:border-[#075E46] focus:outline-none"
              />
            </div>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              aria-label="Filter pipeline by job"
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-medium text-[#172B24] min-w-[200px] focus:border-[#075E46] focus:outline-none"
            >
              <option value="">All Company Jobs</option>
              {jobsData?.items.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {isLoading ? (
        <CardListSkeleton count={4} />
      ) : isError || !pipeline ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load hiring pipeline.')}
          onRetry={() => refetch()}
        />
      ) : totalCount === 0 ? (
        <EmptyState
          icon={Kanban}
          title="No candidates in pipeline"
          description="Applications will appear in their respective stages once candidates apply."
          action={
            <Link
              to="/recruiter/jobs"
              className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
            >
              View Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {/* Stage Navigation & Horizontal Scroll Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE7E1] bg-white px-4 py-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {pipeline.stages.map((stage) => (
                <button
                  key={`pill-${stage.status}`}
                  type="button"
                  onClick={() =>
                    columnRefs.current[stage.status]?.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    stage.count > 0
                      ? 'bg-[#075E46] text-white hover:bg-[#0D8A62]'
                      : 'bg-[#F5F8F6] text-[#64746C] hover:bg-[#E8F4EE] hover:text-[#075E46]'
                  }`}
                >
                  <span>{STAGE_LABELS[stage.status]}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      stage.count > 0 ? 'bg-white/20 text-white' : 'bg-white text-[#172B24]'
                    }`}
                  >
                    {stage.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Scroll pipeline left"
                onClick={() => boardRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDE7E1] bg-white text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll pipeline right"
                onClick={() => boardRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDE7E1] bg-white text-[#172B24] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={boardRef} className="flex gap-4 overflow-x-auto pb-4 items-start">
          {pipeline.stages.map((stage) => {
            const filteredApps = stage.applications.filter((app) => {
              if (!search.trim()) return true;
              const q = search.toLowerCase();
              return (
                app.candidateName.toLowerCase().includes(q) ||
                app.jobTitle.toLowerCase().includes(q)
              );
            });

            const isDropTarget = dragOverStage === stage.status;

            return (
              <div
                key={stage.status}
                ref={(el) => {
                  columnRefs.current[stage.status] = el;
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStage !== stage.status) setDragOverStage(stage.status);
                }}
                onDragLeave={() => {
                  if (dragOverStage === stage.status) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnStage(stage.status);
                }}
                className={`w-72 shrink-0 rounded-2xl border p-3.5 space-y-3 transition-colors ${
                  isDropTarget
                    ? 'border-[#075E46] bg-[#E8F4EE]/70'
                    : 'border-[#DDE7E1] bg-white shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-2.5">
                  <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#172B24]">
                    {STAGE_LABELS[stage.status]}
                  </h2>
                  <span className="rounded-full bg-[#E8F4EE] px-2.5 py-0.5 text-xs font-bold text-[#075E46]">
                    {filteredApps.length}
                  </span>
                </div>

                {filteredApps.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#64746C]">
                    No candidates in this stage
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredApps.map((app) => {
                      const targets = allowedTransitionsFor(app.status);
                      const initials = app.candidateName
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0].toUpperCase())
                        .join('');

                      return (
                        <div
                          key={app.id}
                          draggable={targets.length > 0}
                          onDragStart={() =>
                            setDraggingApp({
                              id: app.id,
                              status: app.status,
                              concurrencyStamp: app.concurrencyStamp,
                              candidateName: app.candidateName,
                            })
                          }
                          onDragEnd={() => {
                            setDraggingApp(null);
                            setDragOverStage(null);
                          }}
                          className={`rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3.5 space-y-2.5 transition-all hover:border-[#0D8A62] hover:bg-white ${
                            targets.length > 0 ? 'cursor-grab active:cursor-grabbing' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F4EE] text-[11px] font-bold text-[#075E46] font-heading">
                              {initials}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#172B24]">
                                {app.candidateName}
                              </p>
                              <p className="truncate text-xs text-[#64746C]">{app.jobTitle}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DDE7E1]/70">
                            <Link
                              to={`/recruiter/applications/${app.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#075E46] hover:underline"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Review
                            </Link>

                            {targets.length > 0 && (
                              <select
                                defaultValue=""
                                disabled={transitionMutation.isPending}
                                aria-label={`Move ${app.candidateName}`}
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  const nextStatus = e.target.value as ApplicationStatus;
                                  e.target.value = '';
                                  if (nextStatus === 'Rejected') {
                                    setPendingReject({
                                      appId: app.id,
                                      stamp: app.concurrencyStamp,
                                      candidateName: app.candidateName,
                                    });
                                    return;
                                  }
                                  transitionMutation.mutate({
                                    appId: app.id,
                                    newStatus: nextStatus,
                                    stamp: app.concurrencyStamp,
                                  });
                                }}
                                className="rounded-lg border border-[#DDE7E1] bg-white px-2 py-1 text-[11px] font-medium text-[#172B24] focus:border-[#075E46] focus:outline-none"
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
            );
          })}
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(pendingReject)}
        title="Reject Candidate"
        description={
          pendingReject
            ? `Are you sure you want to reject ${pendingReject.candidateName}? Any active interviews will be cancelled.`
            : ''
        }
        confirmLabel="Reject Candidate"
        variant="danger"
        isPending={transitionMutation.isPending}
        onCancel={() => setPendingReject(null)}
        onConfirm={() => {
          if (!pendingReject) return;
          transitionMutation.mutate({
            appId: pendingReject.appId,
            newStatus: 'Rejected',
            stamp: pendingReject.stamp,
          });
          setPendingReject(null);
        }}
      />
    </div>
  );
}

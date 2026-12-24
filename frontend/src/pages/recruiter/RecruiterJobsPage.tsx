import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Eye,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';
import type { JobStatus, RecruiterJob } from '../../types/companyAndJob';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';

type LifecycleAction = {
  type: 'publish' | 'close' | 'archive';
  job: RecruiterJob;
};

export function RecruiterJobsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobStatus | ''>('');
  const [pendingAction, setPendingAction] = useState<LifecycleAction | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ['recruiter-dashboard'],
    queryFn: recruiterService.getDashboard,
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['recruiter-jobs', search, statusFilter],
    queryFn: () => recruiterService.getRecruiterJobs({ search, status: statusFilter }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-jobs'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
  };

  const publishMutation = useMutation({
    mutationFn: recruiterService.publishJob,
    onSuccess: (job) => {
      setPendingAction(null);
      showToast(`"${job.title}" published.`, 'success');
      invalidate();
    },
    onError: (err) => {
      setPendingAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to publish job.'), 'error');
    },
  });

  const closeMutation = useMutation({
    mutationFn: recruiterService.closeJob,
    onSuccess: (job) => {
      setPendingAction(null);
      showToast(`"${job.title}" closed.`, 'success');
      invalidate();
    },
    onError: (err) => {
      setPendingAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to close job.'), 'error');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: recruiterService.archiveJob,
    onSuccess: (job) => {
      setPendingAction(null);
      showToast(`"${job.title}" archived.`, 'success');
      invalidate();
    },
    onError: (err) => {
      setPendingAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to archive job.'), 'error');
    },
  });

  const handleConfirmAction = () => {
    if (!pendingAction) return;
    if (pendingAction.type === 'publish') publishMutation.mutate(pendingAction.job.id);
    if (pendingAction.type === 'close') closeMutation.mutate(pendingAction.job.id);
    if (pendingAction.type === 'archive') archiveMutation.mutate(pendingAction.job.id);
  };

  const dash = dashboardQuery.data;
  const statusPills: { label: string; value: JobStatus | ''; count?: number }[] = [
    { label: 'All Jobs', value: '', count: dash?.totalJobs },
    { label: 'Published', value: 'Published', count: dash?.publishedJobs },
    { label: 'Draft', value: 'Draft', count: dash?.draftJobs },
    { label: 'Closed', value: 'Closed', count: dash?.closedJobs },
    { label: 'Archived', value: 'Archived', count: dash?.archivedJobs },
  ];

  const hasFilters = Boolean(search.trim() || statusFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Management"
        description="Create, edit, publish, close, and archive your company job openings."
        actions={
          <Link
            to="/recruiter/jobs/create"
            className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
          >
            <Plus className="h-4 w-4" />
            Create Job
          </Link>
        }
      />

      {/* Clickable Summary Counts */}
      <div className="flex flex-wrap gap-2">
        {statusPills.map((pill) => {
          const active = statusFilter === pill.value;
          return (
            <button
              key={pill.label}
              type="button"
              onClick={() => setStatusFilter(pill.value)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                  : 'border-[#DDE7E1] bg-white text-[#64746C] hover:border-[#0D8A62] hover:text-[#172B24]'
              }`}
            >
              <span>{pill.label}</span>
              {typeof pill.count === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    active ? 'bg-[#075E46] text-white' : 'bg-[#F5F8F6] text-[#172B24]'
                  }`}
                >
                  {pill.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job title, department, or location..."
            className="w-full rounded-xl border border-[#DDE7E1] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as JobStatus | '')}
          aria-label="Filter by status"
          className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Published">Published</option>
          <option value="Closed">Closed</option>
          <option value="Archived">Archived</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2.5 text-xs font-semibold text-[#64746C] hover:text-[#172B24] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Job Listings */}
      <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
        {isLoading ? (
          <div className="p-6">
            <CardListSkeleton count={4} />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(error, 'Failed to load company jobs.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Briefcase}
              title={hasFilters ? 'No jobs match your filters' : 'No jobs created yet'}
              description={
                hasFilters
                  ? 'Try clearing your search or status filter to see all company jobs.'
                  : 'Create your first draft job posting to start attracting candidates.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('');
                    }}
                    className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-xs font-semibold text-[#172B24] hover:border-[#0D8A62] cursor-pointer"
                  >
                    Clear Filters
                  </button>
                ) : (
                  <Link
                    to="/recruiter/jobs/create"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create Your First Job
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                    <th className="py-3.5 px-5">Job Title</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Type &amp; Mode</th>
                    <th className="py-3.5 px-4">Applicants</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE7E1] text-sm">
                  {data.items.map((job) => (
                    <tr key={job.id} className="transition-colors hover:bg-[#F5F8F6]/60">
                      <td className="py-4 px-5">
                        <Link
                          to={`/recruiter/jobs/${job.id}`}
                          className="font-semibold text-[#172B24] hover:text-[#075E46]"
                        >
                          {job.title}
                        </Link>
                        {job.department && (
                          <p className="text-xs text-[#64746C]">{job.department}</p>
                        )}
                      </td>
                      <td className="py-4 px-4 text-[#64746C]">{job.location}</td>
                      <td className="py-4 px-4 text-[#64746C]">
                        {job.jobType} · {job.workMode}
                      </td>
                      <td className="py-4 px-4">
                        <Link
                          to={`/recruiter/jobs/${job.id}/applicants`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8F6] px-2.5 py-1 text-xs font-semibold text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
                        >
                          <Users className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </td>
                      <td className="py-4 px-4">
                        <SemanticStatusBadge status={job.status} />
                      </td>
                      <td className="py-4 px-4 text-xs text-[#64746C]">
                        {new Date(job.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                        <Link
                          to={`/recruiter/jobs/${job.id}/matching`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0D8A62]/30 bg-[#E8F4EE] px-2.5 py-1.5 text-xs font-semibold text-[#075E46] hover:bg-[#075E46] hover:text-white transition-colors"
                        >
                          <Sparkles className="h-3 w-3" />
                          Match
                        </Link>
                        <Link
                          to={`/recruiter/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDE7E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172B24] hover:bg-[#F5F8F6]"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Link>
                        {job.status !== 'Archived' && (
                          <Link
                            to={`/recruiter/jobs/${job.id}/edit`}
                            className="inline-flex rounded-lg border border-[#DDE7E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172B24] hover:bg-[#F5F8F6]"
                          >
                            Edit
                          </Link>
                        )}
                        {(job.status === 'Draft' || job.status === 'Closed') && (
                          <button
                            type="button"
                            onClick={() => setPendingAction({ type: 'publish', job })}
                            className="rounded-lg bg-[#075E46] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        {job.status === 'Published' && (
                          <button
                            type="button"
                            onClick={() => setPendingAction({ type: 'close', job })}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-[#D97706] hover:bg-amber-100 cursor-pointer"
                          >
                            Close
                          </button>
                        )}
                        {(job.status === 'Draft' || job.status === 'Closed') && (
                          <button
                            type="button"
                            onClick={() => setPendingAction({ type: 'archive', job })}
                            className="rounded-lg border border-[#DDE7E1] px-2.5 py-1.5 text-xs font-medium text-[#64746C] hover:bg-[#F5F8F6] cursor-pointer"
                          >
                            Archive
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#DDE7E1] lg:hidden">
              {data.items.map((job) => (
                <div key={job.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/recruiter/jobs/${job.id}`}
                        className="font-semibold text-[#172B24] hover:text-[#075E46]"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-[#64746C]">
                        {job.location} · {job.jobType} · {job.workMode}
                      </p>
                    </div>
                    <SemanticStatusBadge status={job.status} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/recruiter/jobs/${job.id}/applicants`}
                      className="rounded-lg bg-[#F5F8F6] px-2.5 py-1.5 text-xs font-semibold text-[#172B24]"
                    >
                      Applicants
                    </Link>
                    <Link
                      to={`/recruiter/jobs/${job.id}/matching`}
                      className="rounded-lg bg-[#E8F4EE] px-2.5 py-1.5 text-xs font-semibold text-[#075E46]"
                    >
                      AI Match
                    </Link>
                    <Link
                      to={`/recruiter/jobs/${job.id}`}
                      className="rounded-lg border border-[#DDE7E1] px-2.5 py-1.5 text-xs font-medium text-[#172B24]"
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'publish'
            ? 'Publish Job Opening'
            : pendingAction?.type === 'close'
              ? 'Close Job Opening'
              : 'Archive Job Opening'
        }
        description={
          pendingAction?.type === 'publish'
            ? `Publish "${pendingAction.job.title}"? If your company is verified, candidates will be able to view and apply.`
            : pendingAction?.type === 'close'
              ? `Close "${pendingAction?.job.title}"? New applications will stop, while existing applicants remain preserved.`
              : `Archive "${pendingAction?.job.title}"? Archived jobs cannot be edited or reopened.`
        }
        confirmLabel={
          pendingAction?.type === 'publish'
            ? 'Publish Job'
            : pendingAction?.type === 'close'
              ? 'Close Job'
              : 'Archive Job'
        }
        variant={pendingAction?.type === 'archive' ? 'danger' : 'primary'}
        isPending={
          publishMutation.isPending || closeMutation.isPending || archiveMutation.isPending
        }
        onCancel={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}

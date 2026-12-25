import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  StatCard,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import type { ApplicationStatus, CandidateApplicationSummary } from '../../types/applications';

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <SemanticStatusBadge status={status} />;
}

export function CandidateApplicationsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [page, setPage] = useState(1);
  const [reapplyTarget, setReapplyTarget] = useState<CandidateApplicationSummary | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['candidate-applications', search, status, page],
    queryFn: () =>
      applicationService.getCandidateApplications({ search, status, page, pageSize: 10 }),
  });

  const { data: summary } = useQuery({
    queryKey: ['candidate-dashboard-summary'],
    queryFn: applicationService.getCandidateDashboardSummary,
  });

  const reapplyMutation = useMutation({
    mutationFn: (applicationId: string) => applicationService.reapply(applicationId),
    onSuccess: (updated) => {
      setReapplyTarget(null);
      showToast(`Reapplied to ${updated.jobTitle}.`);
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-application', updated.id] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['public-job', updated.jobId] });
    },
    onError: (err) => {
      setReapplyTarget(null);
      showToast(extractApiErrorMessage(err, 'Unable to reapply for this job.'), 'error');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        description="Track every submitted application, review status transitions, and reapply when eligible."
      />

      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Applications" value={summary.totalApplications} icon={Briefcase} />
          <StatCard label="Under Review" value={summary.underReviewApplications} icon={Clock} />
          <StatCard label="Shortlisted" value={summary.shortlistedApplications} icon={CheckCircle2} />
          <StatCard label="Rejected" value={summary.rejectedApplications} icon={Briefcase} />
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-[#DDE7E1] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by job title or company..."
              className="h-11 w-full rounded-xl border border-[#DDE7E1] pl-10 pr-3.5 text-sm focus:border-[#075E46] focus:outline-none"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ApplicationStatus | '');
              setPage(1);
            }}
            aria-label="Filter by status"
            className="h-11 rounded-xl border border-[#DDE7E1] bg-white px-3.5 text-sm focus:border-[#075E46] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="UnderReview">Under Review</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="InterviewScheduled">Interview Scheduled</option>
            <option value="InterviewCompleted">Interview Completed</option>
            <option value="OfferIssued">Offer Issued</option>
            <option value="Hired">Hired</option>
            <option value="Rejected">Rejected</option>
            <option value="Withdrawn">Withdrawn</option>
          </select>
        </div>

        {/* Quick Status Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { label: 'All', value: '' },
              { label: 'Applied', value: 'Applied' },
              { label: 'Under Review', value: 'UnderReview' },
              { label: 'Shortlisted', value: 'Shortlisted' },
              { label: 'Interviewing', value: 'InterviewScheduled' },
              { label: 'Offer Issued', value: 'OfferIssued' },
              { label: 'Withdrawn', value: 'Withdrawn' },
            ] as { label: string; value: ApplicationStatus | '' }[]
          ).map((pill) => {
            const active = status === pill.value;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => {
                  setStatus(pill.value);
                  setPage(1);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#075E46] bg-[#075E46] text-white'
                    : 'border-[#DDE7E1] bg-[#F5F8F6] text-[#64746C] hover:border-[#075E46] hover:text-[#172B24]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <CardListSkeleton count={4} />
      ) : isError ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load your applications.')}
          onRetry={() => void refetch()}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications found"
          description={
            search || status
              ? 'Try adjusting your search or status filter.'
              : 'Browse verified openings and submit your first application.'
          }
          action={
            <Link
              to="/candidate/jobs"
              className="rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62]"
            >
              Find Jobs
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white md:block">
            <table className="min-w-full divide-y divide-[#DDE7E1] text-sm">
              <thead className="bg-[#F5F8F6] text-left text-xs font-semibold uppercase tracking-wider text-[#64746C]">
                <tr>
                  <th className="px-5 py-3.5">Job &amp; Company</th>
                  <th className="px-5 py-3.5">Resume</th>
                  <th className="px-5 py-3.5">Applied</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E1]/60">
                {data.items.map((app) => (
                  <tr key={app.id} className="hover:bg-[#F5F8F6]/70">
                    <td className="px-5 py-4">
                      <Link
                        to={`/candidate/applications/${app.id}`}
                        className="font-heading font-bold text-[#172B24] hover:text-[#075E46]"
                      >
                        {app.jobTitle}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#64746C]">
                        {app.companyName} · {app.jobLocation}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#64746C]">{app.resumeFileName}</td>
                    <td className="px-5 py-4 text-xs text-[#64746C]">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      <SemanticStatusBadge status={app.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {app.canReapply && (
                          <button
                            type="button"
                            onClick={() => setReapplyTarget(app)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#075E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reapply
                          </button>
                        )}
                        <Link
                          to={`/candidate/applications/${app.id}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-medium text-[#172B24] hover:bg-[#F5F8F6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {data.items.map((app) => (
              <div key={app.id} className="rounded-2xl border border-[#DDE7E1] bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/candidate/applications/${app.id}`}
                      className="font-heading text-base font-bold text-[#172B24]"
                    >
                      {app.jobTitle}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#64746C]">
                      <Building2 className="mr-1 inline h-3 w-3" />
                      {app.companyName} · <MapPin className="mr-1 inline h-3 w-3" />
                      {app.jobLocation}
                    </p>
                  </div>
                  <SemanticStatusBadge status={app.status} />
                </div>
                <p className="text-xs text-[#64746C]">
                  Applied {new Date(app.appliedAt).toLocaleDateString()} · {app.resumeFileName}
                </p>
                <div className="flex gap-2">
                  {app.canReapply && (
                    <button
                      type="button"
                      onClick={() => setReapplyTarget(app)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#075E46] px-3 py-2 text-xs font-semibold text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reapply
                    </button>
                  )}
                  <Link
                    to={`/candidate/applications/${app.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] px-3 py-2 text-xs font-semibold text-[#172B24]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#64746C]">
          <span>
            Page {data.page} of {data.totalPages} ({data.totalCount} applications)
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

      <ConfirmationDialog
        open={Boolean(reapplyTarget)}
        title={`Reapply for ${reapplyTarget?.jobTitle ?? ''}?`}
        description="Your application will transition from Withdrawn back to Applied using your previously submitted resume, and your prior status history will be preserved."
        confirmLabel="Confirm Reapply"
        loadingLabel="Reapplying..."
        isPending={reapplyMutation.isPending}
        onConfirm={() => reapplyTarget && reapplyMutation.mutate(reapplyTarget.id)}
        onCancel={() => setReapplyTarget(null)}
      />
    </div>
  );
}

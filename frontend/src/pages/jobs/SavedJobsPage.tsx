import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Bookmark, BookmarkX, Building2, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { extractApiErrorMessage } from '../../services/api';
import { jobService } from '../../services/jobService';

export function SavedJobsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: savedJobs = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: jobService.getSavedJobs,
  });

  const removeMutation = useMutation({
    mutationFn: jobService.removeSavedJob,
    onSuccess: () => {
      showToast('Removed from saved jobs.');
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Unable to remove saved job.'), 'error');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Jobs"
        description={`You have ${savedJobs.length} bookmarked job opportunit${savedJobs.length === 1 ? 'y' : 'ies'}.`}
      />

      {isLoading ? (
        <CardListSkeleton count={3} />
      ) : isError ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load saved jobs.')}
          onRetry={() => void refetch()}
        />
      ) : savedJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark openings while browsing Find Jobs to review and apply later."
          action={
            <Link
              to="/candidate/jobs"
              className="rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62]"
            >
              Explore Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {savedJobs.map((item) => (
            <div
              key={item.jobId}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DDE7E1] bg-white p-5 transition-colors hover:border-[#0D8A62] sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-base font-bold text-[#172B24]">
                    {item.job.title}
                  </span>
                  {!item.isAvailable && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626]">
                      <AlertCircle className="h-3 w-3" />
                      Unavailable ({item.status})
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-[#64746C]">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {item.job.companyName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {item.job.location}
                  </span>
                  <span>
                    {item.job.jobType} · {item.job.workMode}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {item.isAvailable && (
                  <Link
                    to={`/candidate/jobs/${item.jobId}`}
                    className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                  >
                    View Details
                  </Link>
                )}
                <button
                  type="button"
                  disabled={removeMutation.isPending}
                  onClick={() => removeMutation.mutate(item.jobId)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-medium text-[#64746C] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-50 cursor-pointer"
                >
                  <BookmarkX className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

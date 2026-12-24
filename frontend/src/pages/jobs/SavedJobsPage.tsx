import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, BookmarkX, Building2, Loader2, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { jobService } from '../../services/jobService';

export function SavedJobsPage() {
  const queryClient = useQueryClient();

  const { data: savedJobs = [], isLoading } = useQuery({
    queryKey: ['saved-jobs'],
    queryFn: jobService.getSavedJobs,
  });

  const removeMutation = useMutation({
    mutationFn: jobService.removeSavedJob,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">Saved Jobs</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your bookmarked job opportunities.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
        </div>
      ) : savedJobs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">You have no saved jobs yet.</p>
          <Link
            to="/candidate/jobs"
            className="inline-flex px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium"
          >
            Browse Jobs
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {savedJobs.map((item) => (
            <div
              key={item.jobId}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-semibold text-[#111827]">{item.job.title}</span>
                  {!item.isAvailable && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-[#DC2626]">
                      <AlertCircle className="w-3 h-3" />
                      Unavailable ({item.status})
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {item.job.companyName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {item.job.location}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {item.isAvailable && (
                  <Link
                    to={`/candidate/jobs/${item.jobId}`}
                    className="px-3.5 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-medium"
                  >
                    View Details
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(item.jobId)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-red-50 hover:text-[#DC2626] text-xs font-medium cursor-pointer"
                >
                  <BookmarkX className="w-3.5 h-3.5" />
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

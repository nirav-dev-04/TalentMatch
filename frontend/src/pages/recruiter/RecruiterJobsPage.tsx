import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, Loader2, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';
import type { JobStatus } from '../../types/companyAndJob';

export function RecruiterJobsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobStatus | ''>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['recruiter-jobs', search, statusFilter],
    queryFn: () => recruiterService.getRecruiterJobs({ search, status: statusFilter }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['recruiter-jobs'] });
    void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
  };

  const publishMutation = useMutation({
    mutationFn: recruiterService.publishJob,
    onSuccess: () => {
      setErrorMsg(null);
      invalidate();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Unable to publish job.')),
  });

  const closeMutation = useMutation({
    mutationFn: recruiterService.closeJob,
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Unable to close job.')),
  });

  const archiveMutation = useMutation({
    mutationFn: recruiterService.archiveJob,
    onSuccess: invalidate,
    onError: (err) => setErrorMsg(extractApiErrorMessage(err, 'Unable to archive job.')),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">Job Management</h1>
          <p className="text-sm text-slate-500 mt-1">Create, edit, publish, close, and archive your company jobs.</p>
        </div>

        <Link
          to="/recruiter/jobs/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Create Job
        </Link>
      </div>

      {(errorMsg || isError) && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg ?? extractApiErrorMessage(error, 'Failed to load jobs.')}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job title, department, or location..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as JobStatus | '')}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Published">Published</option>
          <option value="Closed">Closed</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No jobs found. Create your first draft job to get started.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase">
                <th className="py-3.5 px-5">Title</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Created</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {data.items.map((job) => (
                <tr key={job.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-5 font-medium text-[#111827]">{job.title}</td>
                  <td className="py-3.5 px-4 text-slate-600">{job.location}</td>
                  <td className="py-3.5 px-4 text-slate-600">{job.jobType} · {job.workMode}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        job.status === 'Published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : job.status === 'Draft'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">
                    {new Date(job.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                    <Link
                      to={`/recruiter/jobs/${job.id}/matching`}
                      className="inline-flex px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100 text-xs font-medium"
                    >
                      AI Match
                    </Link>
                    <Link
                      to={`/recruiter/jobs/${job.id}/applicants`}
                      className="inline-flex px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium"
                    >
                      Applicants
                    </Link>
                    <Link
                      to={`/recruiter/jobs/${job.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </Link>
                    {job.status !== 'Archived' && (
                      <Link
                        to={`/recruiter/jobs/${job.id}/edit`}
                        className="inline-flex px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium"
                      >
                        Edit
                      </Link>
                    )}
                    {(job.status === 'Draft' || job.status === 'Closed') && (
                      <button
                        type="button"
                        onClick={() => publishMutation.mutate(job.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA] cursor-pointer"
                      >
                        Publish
                      </button>
                    )}
                    {job.status === 'Published' && (
                      <button
                        type="button"
                        onClick={() => closeMutation.mutate(job.id)}
                        className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-medium cursor-pointer"
                      >
                        Close
                      </button>
                    )}
                    {(job.status === 'Draft' || job.status === 'Closed') && (
                      <button
                        type="button"
                        onClick={() => archiveMutation.mutate(job.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium cursor-pointer"
                      >
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

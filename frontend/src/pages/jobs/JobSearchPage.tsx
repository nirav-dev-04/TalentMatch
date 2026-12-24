import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Briefcase,
  Building2,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { jobService } from '../../services/jobService';

export function JobSearchPage({ isPublic = false }: { isPublic?: boolean }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [skills, setSkills] = useState('');
  const [jobType, setJobType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['public-jobs', q, location, skills, jobType, workMode, experienceLevel, sortBy, page],
    queryFn: () =>
      jobService.searchPublicJobs({
        q,
        location,
        skills,
        jobType,
        workMode,
        experienceLevel,
        sortBy,
        page,
        pageSize: 10,
      }),
  });

  const toggleSaveMutation = useMutation({
    mutationFn: async ({ jobId, isSaved }: { jobId: string; isSaved: boolean }) => {
      if (isSaved) {
        await jobService.removeSavedJob(jobId);
      } else {
        await jobService.saveJob(jobId);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
  });

  const detailPrefix = isPublic ? '/jobs' : '/candidate/jobs';

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">Find Jobs</h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse verified openings across locations, skills, and work modes.
          </p>
        </div>
        {isPublic && !isAuthenticated && (
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">
              Sign in
            </Link>
            <Link to="/register" className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA]">
              Register
            </Link>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, company, or keywords..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300"
            />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            placeholder="Location (e.g., Ahmedabad)"
            className="px-3 py-2 text-sm rounded-xl border border-slate-300"
          />
          <input
            type="text"
            value={skills}
            onChange={(e) => {
              setSkills(e.target.value);
              setPage(1);
            }}
            placeholder="Skills (e.g., C#, React)"
            className="px-3 py-2 text-sm rounded-xl border border-slate-300"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select
            value={jobType}
            onChange={(e) => {
              setJobType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
          >
            <option value="">All Job Types</option>
            <option value="FullTime">Full-time</option>
            <option value="PartTime">Part-time</option>
            <option value="Internship">Internship</option>
            <option value="Contract">Contract</option>
          </select>
          <select
            value={workMode}
            onChange={(e) => {
              setWorkMode(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
          >
            <option value="">All Work Modes</option>
            <option value="OnSite">On-site</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Remote">Remote</option>
          </select>
          <select
            value={experienceLevel}
            onChange={(e) => {
              setExperienceLevel(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
          >
            <option value="">All Experience Levels</option>
            <option value="Fresher">Fresher</option>
            <option value="Junior">Junior</option>
            <option value="MidLevel">Mid-Level</option>
            <option value="Senior">Senior</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
          >
            <option value="latest">Latest Published</option>
            <option value="oldest">Oldest Published</option>
            <option value="salary_desc">Highest Salary</option>
            <option value="salary_asc">Lowest Salary</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No published jobs match your search criteria.
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((job) => (
            <div
              key={job.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`${detailPrefix}/${job.id}`}
                    className="text-base font-semibold text-[#111827] hover:text-[#4F46E5]"
                  >
                    {job.title}
                  </Link>
                  <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[#4F46E5]/10 text-[#4F46E5]">
                    {job.jobType}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                    {job.workMode}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {job.companyName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                    {job.experienceLevel}
                  </span>
                </div>

                {job.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.skills.slice(0, 6).map((s) => (
                      <span
                        key={s.skillId}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated || user?.role !== 'Candidate') {
                      navigate('/login');
                      return;
                    }
                    toggleSaveMutation.mutate({ jobId: job.id, isSaved: job.isSaved });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    job.isSaved
                      ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5]'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {job.isSaved ? 'Saved' : 'Save'}
                </button>
                <Link
                  to={`${detailPrefix}/${job.id}`}
                  className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                Page {data.page} of {data.totalPages} ({data.totalCount} jobs)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (!isPublic) {
    return content;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <Link to="/jobs" className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-semibold text-[#111827]">TalentMatch</span>
        </Link>
        <Link to="/login" className="text-sm font-medium text-[#4F46E5] hover:underline">
          Portal Sign in
        </Link>
      </header>
      <main className="max-w-6xl mx-auto p-6 sm:p-8">{content}</main>
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  SkillTag,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { useAuth } from '../../features/auth/AuthContext';
import { fadeInUpVariants, MOTION_DURATIONS, MOTION_EASE, staggerContainerVariants } from '../../lib/motionVariants';
import { extractApiErrorMessage } from '../../services/api';
import { jobService } from '../../services/jobService';

export function JobSearchPage({ isPublic = false }: { isPublic?: boolean }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [location, setLocation] = useState(() => searchParams.get('location') ?? '');
  const [skills, setSkills] = useState(() => searchParams.get('skills') ?? '');
  const [jobType, setJobType] = useState(() => searchParams.get('jobType') ?? '');
  const [workMode, setWorkMode] = useState(() => searchParams.get('workMode') ?? '');
  const [experienceLevel, setExperienceLevel] = useState(() => searchParams.get('experienceLevel') ?? '');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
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
      return !isSaved;
    },
    onSuccess: (nowSaved) => {
      showToast(nowSaved ? 'Job saved to your bookmarks.' : 'Job removed from bookmarks.');
      void queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Unable to update saved status.'), 'error');
    },
  });

  const detailPrefix = isPublic ? '/jobs' : '/candidate/jobs';

  const clearAllFilters = () => {
    setQ('');
    setLocation('');
    setSkills('');
    setJobType('');
    setWorkMode('');
    setExperienceLevel('');
    setSortBy('latest');
    setPage(1);
  };

  const activeChips: { label: string; onClear: () => void }[] = [];
  if (q) activeChips.push({ label: `Keyword: ${q}`, onClear: () => { setQ(''); setPage(1); } });
  if (location) activeChips.push({ label: `Location: ${location}`, onClear: () => { setLocation(''); setPage(1); } });
  if (skills) activeChips.push({ label: `Skills: ${skills}`, onClear: () => { setSkills(''); setPage(1); } });
  if (jobType) activeChips.push({ label: `Type: ${jobType}`, onClear: () => { setJobType(''); setPage(1); } });
  if (workMode) activeChips.push({ label: `Mode: ${workMode}`, onClear: () => { setWorkMode(''); setPage(1); } });
  if (experienceLevel) activeChips.push({ label: `Level: ${experienceLevel}`, onClear: () => { setExperienceLevel(''); setPage(1); } });

  const filterForm = (
    <div className="space-y-4">
      <div className="hidden lg:flex items-center justify-between">
        <h2 className="font-heading text-sm font-bold text-[#172B24]">Filters</h2>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[#075E46] hover:underline cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#64746C]">Location</label>
        <input
          type="text"
          value={location}
          onChange={(e) => { setLocation(e.target.value); setPage(1); }}
          placeholder="City or remote..."
          className="h-10 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-sm focus:border-[#075E46] focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#64746C]">Skills (comma-separated)</label>
        <input
          type="text"
          value={skills}
          onChange={(e) => { setSkills(e.target.value); setPage(1); }}
          placeholder="C#, React, PostgreSQL..."
          className="h-10 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-sm focus:border-[#075E46] focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-[#64746C]">Employment Type</label>
        <select
          value={jobType}
          onChange={(e) => { setJobType(e.target.value); setPage(1); }}
          className="h-10 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-sm focus:border-[#075E46] focus:outline-none"
        >
          <option value="">All Job Types</option>
          <option value="FullTime">Full-time</option>
          <option value="PartTime">Part-time</option>
          <option value="Internship">Internship</option>
          <option value="Contract">Contract</option>
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-[#64746C]">Work Mode</label>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: 'All', value: '' },
            { label: 'On-site', value: 'OnSite' },
            { label: 'Hybrid', value: 'Hybrid' },
            { label: 'Remote', value: 'Remote' },
          ].map((opt) => {
            const active = workMode === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => { setWorkMode(opt.value); setPage(1); }}
                className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#075E46] bg-[#075E46] text-white'
                    : 'border-[#DDE7E1] bg-white text-[#64746C] hover:border-[#075E46] hover:text-[#172B24]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-[#64746C]">Experience Level</label>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'All', value: '' },
            { label: 'Fresher', value: 'Fresher' },
            { label: 'Junior', value: 'Junior' },
            { label: 'Mid', value: 'MidLevel' },
            { label: 'Senior', value: 'Senior' },
          ].map((opt) => {
            const active = experienceLevel === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => { setExperienceLevel(opt.value); setPage(1); }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                    : 'border-[#DDE7E1] bg-white text-[#64746C] hover:text-[#172B24]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const quickShortcuts = ['C#', 'ASP.NET Core', 'React', 'PostgreSQL', 'TypeScript'];

  const body = (
    <div className="space-y-6">
      {/* Enterprise Dark-Forest Job Discovery Header */}
      <section className="relative overflow-hidden rounded-2xl border border-[#102C24] bg-[#102C24] p-6 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#0D8A62]/20 blur-3xl" />
        <div className="relative space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D2AF70]">
                Verified Job Board
              </p>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Discover your next opportunity
              </h1>
              <p className="max-w-2xl text-sm text-slate-300">
                Explore roles published by verified companies across engineering, product, and
                operations.
              </p>
            </div>
            {!isLoading && data && (
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-center sm:text-right">
                <span className="block font-heading text-xl font-extrabold text-white tabular-nums">
                  {data.totalCount}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-slate-300">
                  Open Role{data.totalCount === 1 ? '' : 's'}
                </span>
              </div>
            )}
          </div>

          {/* Unified White Search Dock */}
          <div className="flex flex-col gap-2.5 rounded-2xl bg-white p-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
              <input
                type="text"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Job title or keywords..."
                className="h-11 w-full rounded-xl bg-transparent pl-10 pr-3.5 text-sm text-[#172B24] placeholder:text-[#64746C] focus:outline-none"
              />
            </div>
            <div className="hidden h-7 w-px bg-[#DDE7E1] sm:block" />
            <div className="relative sm:w-56">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
              <input
                type="text"
                value={location}
                onChange={(e) => { setLocation(e.target.value); setPage(1); }}
                placeholder="Location or remote..."
                className="h-11 w-full rounded-xl bg-transparent pl-10 pr-3.5 text-sm text-[#172B24] placeholder:text-[#64746C] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 text-sm font-semibold text-[#172B24] lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#075E46]" />
              Filters
            </button>
          </div>

          {/* Quick Skill Shortcuts */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300">Popular skills:</span>
            {quickShortcuts.map((skillName) => {
              const active = skills.toLowerCase() === skillName.toLowerCase();
              return (
                <button
                  key={skillName}
                  type="button"
                  onClick={() => {
                    setSkills(active ? '' : skillName);
                    setPage(1);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D2AF70] bg-[#D2AF70] text-[#102C24]'
                      : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {skillName}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E1] bg-[#E8F4EE] px-3 py-1 text-xs font-medium text-[#075E46] hover:bg-[#DDE7E1] cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      {/* Main Split: Sidebar (Desktop) + Results */}
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[#DDE7E1] bg-white p-5">
            {filterForm}
          </div>
        </aside>

        <div className="space-y-4 lg:col-span-9">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE7E1] bg-white px-4 py-3 text-xs">
            <span className="font-medium text-[#64746C]">
              {isLoading ? 'Searching...' : `${data?.totalCount ?? 0} verified job(s) found`}
              {isFetching && !isLoading && ' · Updating...'}
            </span>
            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
              aria-label="Sort jobs"
              className="rounded-lg border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-medium text-[#172B24] focus:border-[#075E46] focus:outline-none"
            >
              <option value="latest">Latest Published</option>
              <option value="oldest">Oldest Published</option>
              <option value="salary_desc">Highest Salary</option>
              <option value="salary_asc">Lowest Salary</option>
            </select>
          </div>

          {isLoading ? (
            <CardListSkeleton count={4} />
          ) : isError ? (
            <ErrorState
              message={extractApiErrorMessage(error, 'Failed to load published jobs.')}
              onRetry={() => void refetch()}
            />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={activeChips.length > 0 ? 'No jobs match your filters' : 'No published jobs available'}
              description="Try clearing some filters or check back soon for new verified company openings."
              action={
                activeChips.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <motion.div
              variants={prefersReducedMotion ? undefined : staggerContainerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-4"
            >
              {data.items.map((job) => (
                <motion.article
                  key={job.id}
                  variants={prefersReducedMotion ? undefined : fadeInUpVariants}
                  transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
                  className="group rounded-2xl border border-[#DDE7E1] bg-white p-5 transition-all hover:border-[#0D8A62] hover:shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F4EE] font-heading text-sm font-extrabold text-[#075E46]">
                        {job.companyName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`${detailPrefix}/${job.id}`}
                            className="font-heading text-lg font-bold text-[#172B24] hover:text-[#075E46]"
                          >
                            {job.title}
                          </Link>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4EE] px-2 py-0.5 text-[11px] font-semibold text-[#075E46]">
                            <CheckCircle2 className="h-3 w-3 text-[#0D8A62]" />
                            Verified
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-3 text-xs text-[#64746C]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#172B24]">
                            <Building2 className="h-3.5 w-3.5 text-[#64746C]" />
                            {job.companyName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location}
                          </span>
                          <span>
                            {job.jobType} · {job.workMode} · {job.experienceLevel}
                          </span>
                        </div>

                        {(job.minimumSalary || job.maximumSalary) && (
                          <p className="text-xs font-semibold text-[#075E46]">
                            {job.salaryCurrency} {job.minimumSalary?.toLocaleString() ?? 0} –{' '}
                            {job.maximumSalary?.toLocaleString() ?? 0}{' '}
                            {job.salaryPeriod ? `(${job.salaryPeriod})` : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {(!isAuthenticated || user?.role === 'Candidate') && (
                        <button
                          type="button"
                          disabled={toggleSaveMutation.isPending}
                          onClick={() => {
                            if (!isAuthenticated) {
                              navigate('/login');
                              return;
                            }
                            toggleSaveMutation.mutate({ jobId: job.id, isSaved: job.isSaved });
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                            job.isSaved
                              ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                              : 'border-[#DDE7E1] bg-white text-[#64746C] hover:bg-[#F5F8F6]'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          {job.isSaved ? 'Saved' : 'Save'}
                        </button>
                      )}
                      <Link
                        to={`${detailPrefix}/${job.id}`}
                        className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-[#64746C]">{job.description}</p>

                  {job.skills.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {job.skills.slice(0, 6).map((s) => (
                        <SkillTag
                          key={s.skillId}
                          label={s.name}
                          variant={s.isRequired ? 'required' : 'preferred'}
                        />
                      ))}
                    </div>
                  )}
                </motion.article>
              ))}
            </motion.div>
          )}

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#64746C]">
              <span>
                Page {data.page} of {data.totalPages} ({data.totalCount} jobs)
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
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-[#102C24]/50"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={prefersReducedMotion ? undefined : { y: '100%' }}
              transition={{ duration: 0.22 }}
              className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-[#172B24]">Filter Jobs</h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="rounded-lg p-1 text-[#64746C]"
                  aria-label="Close filters"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterForm}
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="flex-1 rounded-xl border border-[#DDE7E1] py-2.5 text-sm font-medium text-[#172B24]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 rounded-xl bg-[#075E46] py-2.5 text-sm font-semibold text-white"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  if (!isPublic) return body;

  return <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{body}</div>;
}

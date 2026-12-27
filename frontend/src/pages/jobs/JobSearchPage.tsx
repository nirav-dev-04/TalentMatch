import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Briefcase } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActiveFilterChips, type FilterChipItem } from '../../components/jobs/ActiveFilterChips';
import { JobFiltersSidebar } from '../../components/jobs/JobFiltersSidebar';
import { JobResultCard } from '../../components/jobs/JobResultCard';
import { JobSearchBar } from '../../components/jobs/JobSearchBar';
import { MobileJobFilters } from '../../components/jobs/MobileJobFilters';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { useAuth } from '../../features/auth/AuthContext';
import { useJobSearch } from '../../hooks/useJobSearch';
import { saveRecentJobSearch } from '../../hooks/useJobSuggestions';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { staggerContainerVariants } from '../../lib/motionVariants';
import { extractApiErrorMessage } from '../../services/api';
import { jobService } from '../../services/jobService';

export function JobSearchPage({ isPublic = false }: { isPublic?: boolean }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { prefersReducedMotion } = useMotionPreferences();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const search = useJobSearch();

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
  const canSave = !isAuthenticated || user?.role === 'Candidate';

  // Build removable active filter chips directly from URL state
  const activeChips: FilterChipItem[] = [];
  if (search.urlQ) {
    activeChips.push({
      key: 'q',
      label: `Keyword: ${search.urlQ}`,
      onRemove: () => {
        search.setQInput('');
        search.updateParams((n) => n.delete('q'));
      },
    });
  }
  if (search.urlLocation) {
    activeChips.push({
      key: 'location',
      label: `Location: ${search.urlLocation}`,
      onRemove: () => {
        search.setLocationInput('');
        search.updateParams((n) => n.delete('location'));
      },
    });
  }
  if (search.urlSkills) {
    activeChips.push({
      key: 'skills',
      label: `Skills: ${search.urlSkills}`,
      onRemove: () => {
        search.setSkillsInput('');
        search.updateParams((n) => n.delete('skills'));
      },
    });
  }
  if (search.urlCompany) {
    activeChips.push({
      key: 'company',
      label: `Company: ${search.urlCompany}`,
      onRemove: () => {
        search.setCompanyInput('');
        search.updateParams((n) => n.delete('company'));
      },
    });
  }
  for (const mode of search.urlWorkModes) {
    activeChips.push({
      key: `wm-${mode}`,
      label: `Mode: ${mode}`,
      onRemove: () => search.toggleWorkMode(mode),
    });
  }
  for (const jt of search.urlJobTypes) {
    activeChips.push({
      key: `jt-${jt}`,
      label: `Type: ${jt}`,
      onRemove: () => search.toggleJobType(jt),
    });
  }
  for (const exp of search.urlExperienceLevels) {
    activeChips.push({
      key: `exp-${exp}`,
      label: `Level: ${exp}`,
      onRemove: () => search.toggleExperienceLevel(exp),
    });
  }
  if (search.urlPostedWithinDays) {
    activeChips.push({
      key: 'posted',
      label: `Posted: Last ${search.urlPostedWithinDays}d`,
      onRemove: () => search.setPostedWithinDays(undefined),
    });
  }
  if (search.urlMinSalary) {
    activeChips.push({
      key: 'salary',
      label: `Min Salary: ${search.urlMinSalary}${search.urlSalaryPeriod ? ` (${search.urlSalaryPeriod})` : ''}`,
      onRemove: () => {
        search.setMinSalaryInput('');
        search.updateParams((n) => {
          n.delete('minSalary');
          n.delete('salaryPeriod');
        });
      },
    });
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (search.qInput.trim()) {
      saveRecentJobSearch(search.qInput.trim());
    }
    search.commitSearchNow();
  };

  const renderSidebar = (hideHeader = false) => (
    <JobFiltersSidebar
      skillsInput={search.skillsInput}
      onSkillsChange={search.setSkillsInput}
      companyInput={search.companyInput}
      onCompanyChange={search.setCompanyInput}
      selectedWorkModes={search.urlWorkModes}
      onToggleWorkMode={search.toggleWorkMode}
      selectedJobTypes={search.urlJobTypes}
      onToggleJobType={search.toggleJobType}
      selectedExperienceLevels={search.urlExperienceLevels}
      onToggleExperienceLevel={search.toggleExperienceLevel}
      postedWithinDays={search.urlPostedWithinDays}
      onPostedWithinDaysChange={search.setPostedWithinDays}
      salaryPeriod={search.urlSalaryPeriod}
      onSalaryPeriodChange={search.setSalaryPeriod}
      minSalaryInput={search.minSalaryInput}
      onMinSalaryChange={search.setMinSalaryInput}
      activeFilterCount={activeChips.length}
      onClearAll={search.clearAllFilters}
      hideHeader={hideHeader}
    />
  );

  const body = (
    <div className="space-y-6">
      {/* Section A — Restrained Emerald Search Banner */}
      <section className="relative rounded-2xl border border-[#102C24] bg-[#102C24] p-6 text-white shadow-sm sm:p-8">
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D2AF70]">
                Verified Job Board
              </p>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Discover your next opportunity
              </h1>
              <p className="max-w-2xl text-sm text-slate-300">
                Search verified company openings by job title, skills, Indian city, work mode, and
                experience level.
              </p>
            </div>
            {!search.isLoading && search.data && (
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-center sm:text-right">
                <span className="block font-heading text-xl font-extrabold text-white tabular-nums">
                  {search.data.totalCount}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-slate-300">
                  Open Role{search.data.totalCount === 1 ? '' : 's'}
                </span>
              </div>
            )}
          </div>

          <JobSearchBar
            keyword={search.qInput}
            location={search.locationInput}
            onKeywordChange={search.setQInput}
            onLocationChange={search.setLocationInput}
            onSelectRemote={() => {
              if (!search.urlWorkModes.includes('Remote')) {
                search.toggleWorkMode('Remote');
              }
            }}
            onSubmit={handleSearchSubmit}
            showMobileFiltersButton
            activeFilterCount={activeChips.length}
            onOpenMobileFilters={() => setMobileFilterOpen(true)}
            keywordPlaceholder="Job title or keywords..."
          />
        </div>
      </section>

      {/* Active Removable Filter Chips */}
      <ActiveFilterChips chips={activeChips} onClearAll={search.clearAllFilters} />

      {/* Section B (Permanent Desktop Filter Sidebar) + Section C (Job Results Workspace) */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden w-[280px] shrink-0 lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-[#DDE7E1] bg-white p-5">
            {renderSidebar(false)}
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDE7E1] bg-white px-4 py-3 text-xs">
            <span className="font-medium text-[#64746C]">
              {search.isLoading
                ? 'Searching verified openings...'
                : `${search.data?.totalCount ?? 0} verified job(s) found`}
              {search.isFetching && !search.isLoading && ' · Updating...'}
            </span>
            <select
              value={search.urlSortBy}
              onChange={(e) => search.setSortBy(e.target.value)}
              aria-label="Sort jobs"
              className="rounded-lg border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-medium text-[#172720] focus:border-[#075E46] focus:outline-none"
            >
              <option value="latest">Latest Published</option>
              <option value="oldest">Oldest Published</option>
              <option value="salary_desc">Highest Salary</option>
              <option value="salary_asc">Lowest Salary</option>
            </select>
          </div>

          {search.isLoading ? (
            <CardListSkeleton count={4} />
          ) : search.isError ? (
            <ErrorState
              message={extractApiErrorMessage(search.error, 'Failed to load published jobs.')}
              onRetry={() => void search.refetch()}
            />
          ) : !search.data || search.data.items.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={
                activeChips.length > 0
                  ? 'No jobs match your filters'
                  : 'No published jobs available'
              }
              description={
                activeChips.length > 0
                  ? 'Try clearing some filters, changing the city, or broadening your keyword.'
                  : 'Check back soon for new verified company openings.'
              }
              action={
                activeChips.length > 0 ? (
                  <button
                    type="button"
                    onClick={search.clearAllFilters}
                    className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16866A] cursor-pointer"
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
              {search.data.items.map((job) => (
                <JobResultCard
                  key={job.id}
                  job={job}
                  detailPath={`${detailPrefix}/${job.id}`}
                  returnSearch={search.searchString}
                  canSave={canSave}
                  isSavePending={toggleSaveMutation.isPending}
                  onToggleSave={() => {
                    if (!isAuthenticated) {
                      navigate('/candidate/login', {
                        state: {
                          from: {
                            pathname: detailPrefix,
                            search: search.searchString ? `?${search.searchString}` : '',
                          },
                        },
                      });
                      return;
                    }
                    toggleSaveMutation.mutate({ jobId: job.id, isSaved: job.isSaved });
                  }}
                />
              ))}
            </motion.div>
          )}

          {search.data && search.data.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#64746C]">
              <span>
                Page {search.data.page} of {search.data.totalPages} ({search.data.totalCount} jobs)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={search.urlPage <= 1}
                  onClick={() => search.setPage(search.urlPage - 1)}
                  className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 font-medium disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={search.urlPage >= search.data.totalPages}
                  onClick={() => search.setPage(search.urlPage + 1)}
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
      <MobileJobFilters
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        onClearAll={search.clearAllFilters}
      >
        {renderSidebar(true)}
      </MobileJobFilters>
    </div>
  );

  if (!isPublic) return body;

  return <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">{body}</div>;
}

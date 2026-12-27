import { Search, SlidersHorizontal } from 'lucide-react';
import type { FormEvent } from 'react';
import { JobTitleAutocomplete } from './JobTitleAutocomplete';
import { LocationAutocomplete } from './LocationAutocomplete';

interface JobSearchBarProps {
  keyword: string;
  location: string;
  onKeywordChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSelectRemote?: () => void;
  onSubmit: (e: FormEvent) => void;
  showMobileFiltersButton?: boolean;
  activeFilterCount?: number;
  onOpenMobileFilters?: () => void;
  keywordPlaceholder?: string;
}

export function JobSearchBar({
  keyword,
  location,
  onKeywordChange,
  onLocationChange,
  onSelectRemote,
  onSubmit,
  showMobileFiltersButton = false,
  activeFilterCount = 0,
  onOpenMobileFilters,
  keywordPlaceholder = 'Job title, skill, or keyword...',
}: JobSearchBarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-2.5 rounded-2xl border border-[#DDE7E1] bg-white p-2 shadow-xs sm:flex-row sm:items-center"
    >
      <div className="flex-1 rounded-xl border border-transparent focus-within:border-[#075E46]/30 focus-within:bg-[#F7F7F2]/50">
        <JobTitleAutocomplete
          value={keyword}
          onChange={onKeywordChange}
          placeholder={keywordPlaceholder}
        />
      </div>

      <div className="hidden h-7 w-px bg-[#DDE7E1] sm:block" />

      <div className="sm:w-64 rounded-xl border border-transparent focus-within:border-[#075E46]/30 focus-within:bg-[#F7F7F2]/50">
        <LocationAutocomplete
          value={location}
          onChange={onLocationChange}
          onSelectRemote={onSelectRemote}
        />
      </div>

      <div className="flex gap-2">
        {showMobileFiltersButton && (
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] px-4 text-sm font-semibold text-[#172720] lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#075E46]" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#075E46] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}

        <button
          type="submit"
          className="inline-flex h-12 flex-1 sm:flex-initial shrink-0 items-center justify-center gap-2 rounded-xl bg-[#075E46] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#16866A] cursor-pointer"
        >
          <Search className="h-4 w-4" />
          <span>Search Jobs</span>
        </button>
      </div>
    </form>
  );
}

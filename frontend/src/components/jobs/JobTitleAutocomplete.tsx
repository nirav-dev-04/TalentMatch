import { Briefcase, Building2, Clock, Loader2, Search, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useJobSuggestions, type JobSuggestionCategory, type JobSuggestionItem } from '../../hooks/useJobSuggestions';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';

interface JobTitleAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (item: JobSuggestionItem) => void;
  placeholder?: string;
  inputClassName?: string;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[#E8F3ED] px-0.5 font-semibold text-[#075E46]">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function CategoryIcon({ category }: { category: JobSuggestionCategory }) {
  switch (category) {
    case 'Job titles':
      return <Briefcase className="h-3.5 w-3.5 text-[#075E46]" />;
    case 'Skills':
      return <Sparkles className="h-3.5 w-3.5 text-[#14966D]" />;
    case 'Companies':
      return <Building2 className="h-3.5 w-3.5 text-[#075E46]" />;
    case 'Recent searches':
      return <Clock className="h-3.5 w-3.5 text-[#64746C]" />;
  }
}

export function JobTitleAutocomplete({
  value,
  onChange,
  onSelectSuggestion,
  placeholder = 'Job title, skill, or keyword...',
  inputClassName = '',
}: JobTitleAutocompleteProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const { suggestions, isLoading } = useJobSuggestions(value, isOpen);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item: JobSuggestionItem) => {
    onChange(item.value);
    onSelectSuggestion?.(item);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    }
  };

  // Group suggestions by category preserving display order
  const grouped = suggestions.reduce<{ category: JobSuggestionCategory; items: { item: JobSuggestionItem; flatIdx: number }[] }[]>(
    (acc, item, flatIdx) => {
      let group = acc.find((g) => g.category === item.category);
      if (!group) {
        group = { category: item.category, items: [] };
        acc.push(group);
      }
      group.items.push({ item, flatIdx });
      return acc;
    },
    []
  );

  return (
    <div ref={containerRef} className="relative flex-1">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
      <input
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          activeIndex >= 0 && suggestions[activeIndex]
            ? `${listboxId}-opt-${activeIndex}`
            : undefined
        }
        aria-label="Job title, skill, or keyword"
        value={value}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`h-12 w-full rounded-xl bg-transparent pl-10 pr-9 text-sm text-[#172720] placeholder:text-[#64746C] focus:outline-none ${inputClassName}`}
      />

      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            setActiveIndex(-1);
          }}
          aria-label="Clear keyword search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64746C] hover:bg-[#F7F7F2] hover:text-[#172720] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={listboxId}
            role="listbox"
            aria-label="Job search suggestions"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-[#DDE7E1] bg-white p-1.5 shadow-xl"
          >
            {isLoading && suggestions.length === 0 ? (
              <div className="flex items-center gap-2 px-3 py-3 text-xs text-[#64746C]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#075E46]" />
                <span>Searching published roles and skills...</span>
              </div>
            ) : suggestions.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[#64746C]">
                No matching suggestions. Press <strong>Search Jobs</strong> to search &ldquo;{value}&rdquo;.
              </div>
            ) : (
              grouped.map((group) => (
                <div key={group.category} className="py-1">
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64746C]">
                    {group.category}
                  </p>
                  {group.items.map(({ item, flatIdx }) => {
                    const active = flatIdx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        id={`${listboxId}-opt-${flatIdx}`}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelect(item);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E8F3ED] text-[#075E46] font-semibold'
                            : 'text-[#172720] hover:bg-[#F7F7F2]'
                        }`}
                      >
                        <CategoryIcon category={item.category} />
                        <span className="truncate">
                          <HighlightMatch text={item.label} query={value} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { Globe, MapPin, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useLocationSuggestions, type LocationSuggestionItem } from '../../hooks/useLocationSuggestions';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelectRemote?: () => void;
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

export function LocationAutocomplete({
  value,
  onChange,
  onSelectRemote,
  placeholder = 'City, state, or remote...',
  inputClassName = '',
}: LocationAutocompleteProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const { suggestions } = useLocationSuggestions(value);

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

  const handleSelect = (item: LocationSuggestionItem) => {
    if (item.isRemoteOption && onSelectRemote) {
      onChange('');
      onSelectRemote();
    } else {
      onChange(item.value);
    }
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

  return (
    <div ref={containerRef} className="relative flex-1">
      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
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
        aria-label="City or location"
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
          aria-label="Clear location"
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
            aria-label="Location suggestions"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-[#DDE7E1] bg-white p-1.5 shadow-xl"
          >
            {suggestions.length === 0 ? (
              <div className="px-3 py-3 text-xs text-[#64746C]">
                No city match found. Press <strong>Search Jobs</strong> to filter by &ldquo;{value}&rdquo;.
              </div>
            ) : (
              suggestions.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    id={`${listboxId}-opt-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(item);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E8F3ED] text-[#075E46] font-semibold'
                        : 'text-[#172720] hover:bg-[#F7F7F2]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {item.isRemoteOption ? (
                        <Globe className="h-3.5 w-3.5 shrink-0 text-[#14966D]" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#075E46]" />
                      )}
                      <span className="truncate">
                        <HighlightMatch text={item.label} query={value} />
                      </span>
                    </span>
                    {item.subtitle && (
                      <span className="shrink-0 text-[10px] text-[#64746C]">{item.subtitle}</span>
                    )}
                  </button>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

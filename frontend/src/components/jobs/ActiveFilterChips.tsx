import { X } from 'lucide-react';

export interface FilterChipItem {
  key: string;
  label: string;
  onRemove: () => void;
}

interface ActiveFilterChipsProps {
  chips: FilterChipItem[];
  onClearAll: () => void;
}

export function ActiveFilterChips({ chips, onClearAll }: ActiveFilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#075E46]/25 bg-[#E8F3ED] px-3 py-1 text-xs font-semibold text-[#075E46] transition-colors hover:bg-[#075E46] hover:text-white cursor-pointer"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3" />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className="px-2 py-1 text-xs font-semibold text-[#64746C] hover:text-[#DC2626] cursor-pointer"
        >
          Clear all
        </button>
      )}
    </div>
  );
}

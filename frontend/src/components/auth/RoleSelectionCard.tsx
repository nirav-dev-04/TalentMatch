import { Briefcase, Building2, CheckCircle2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface RoleSelectionCardProps {
  role: 'Candidate' | 'Recruiter';
  selected: boolean;
  onSelect: () => void;
}

export function RoleSelectionCard({ role, selected, onSelect }: RoleSelectionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const isCandidate = role === 'Candidate';
  const Icon = isCandidate ? Briefcase : Building2;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
      className={`relative flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] ${
        selected
          ? 'border-[#075E46] bg-[#E8F4EE] ring-1 ring-[#075E46]'
          : 'border-[#DDE7E1] bg-white hover:border-[#0D8A62] hover:bg-[#F5F8F6]'
      }`}
    >
      <div className="flex w-full items-center justify-between">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            selected ? 'bg-[#075E46] text-white' : 'bg-[#F5F8F6] text-[#075E46]'
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        {selected && <CheckCircle2 className="h-4 w-4 text-[#075E46]" />}
      </div>
      <span className="mt-3 font-heading text-sm font-bold text-[#172B24]">
        {isCandidate ? "I'm looking for a job" : "I'm hiring talent"}
      </span>
      <span className="mt-0.5 text-xs text-[#64746C]">
        {isCandidate
          ? 'Discover opportunities and track applications.'
          : 'Create jobs and manage recruitment.'}
      </span>
    </motion.button>
  );
}

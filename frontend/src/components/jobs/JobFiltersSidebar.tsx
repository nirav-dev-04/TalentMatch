import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../lib/motionVariants';

interface FilterGroupProps {
  title: string;
  activeCount?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}

function CollapsibleFilterGroup({
  title,
  activeCount = 0,
  defaultOpen = false,
  children,
}: FilterGroupProps) {
  const [open, setOpen] = useState(defaultOpen);
  const { prefersReducedMotion } = useMotionPreferences();
  const duration = prefersReducedMotion ? 0 : 0.24;

  return (
    <div className="border-b border-[#DDE7E1] py-1.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] ${
          open
            ? 'bg-[#E8F3ED]/65 text-[#075E46]'
            : 'text-[#172720] hover:bg-[#F7F7F2]'
        }`}
      >
        <span className="flex items-center gap-2">
          <span>{title}</span>
          {activeCount > 0 && (
            <span
              aria-label={`${activeCount} active in ${title}`}
              className="rounded-full bg-[#075E46] px-2 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums"
            >
              {activeCount}
            </span>
          )}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: MOTION_EASE }}
          className={`flex shrink-0 items-center justify-center ${
            open ? 'text-[#075E46]' : 'text-[#64746C]'
          }`}
        >
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration, ease: MOTION_EASE }}
            className="overflow-hidden"
          >
            <div className="space-y-2.5 px-2.5 pb-3 pt-2.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface JobFiltersSidebarProps {
  skillsInput: string;
  onSkillsChange: (value: string) => void;
  companyInput: string;
  onCompanyChange: (value: string) => void;
  selectedWorkModes: string[];
  onToggleWorkMode: (value: string) => void;
  selectedJobTypes: string[];
  onToggleJobType: (value: string) => void;
  selectedExperienceLevels: string[];
  onToggleExperienceLevel: (value: string) => void;
  postedWithinDays?: number;
  onPostedWithinDaysChange: (days?: number) => void;
  salaryPeriod: string;
  onSalaryPeriodChange: (period: string) => void;
  minSalaryInput: string;
  onMinSalaryChange: (value: string) => void;
  activeFilterCount: number;
  onClearAll: () => void;
  hideHeader?: boolean;
}

const WORK_MODES = [
  { label: 'On-site', value: 'OnSite' },
  { label: 'Hybrid', value: 'Hybrid' },
  { label: 'Remote', value: 'Remote' },
];

const JOB_TYPES = [
  { label: 'Full-time', value: 'FullTime' },
  { label: 'Part-time', value: 'PartTime' },
  { label: 'Internship', value: 'Internship' },
  { label: 'Contract', value: 'Contract' },
];

const EXPERIENCE_LEVELS = [
  { label: 'Fresher', value: 'Fresher' },
  { label: 'Junior', value: 'Junior' },
  { label: 'Mid-Level', value: 'MidLevel' },
  { label: 'Senior', value: 'Senior' },
];

const DATE_POSTED_OPTIONS: { label: string; days?: number }[] = [
  { label: 'Any time', days: undefined },
  { label: 'Last 24 hours', days: 1 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
];

const QUICK_SKILLS = ['C#', 'ASP.NET Core', 'React', 'TypeScript', 'PostgreSQL'];

export function JobFiltersSidebar({
  skillsInput,
  onSkillsChange,
  companyInput,
  onCompanyChange,
  selectedWorkModes,
  onToggleWorkMode,
  selectedJobTypes,
  onToggleJobType,
  selectedExperienceLevels,
  onToggleExperienceLevel,
  postedWithinDays,
  onPostedWithinDaysChange,
  salaryPeriod,
  onSalaryPeriodChange,
  minSalaryInput,
  onMinSalaryChange,
  activeFilterCount,
  onClearAll,
  hideHeader = false,
}: JobFiltersSidebarProps) {
  const skillsCount = skillsInput.trim()
    ? skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0;
  const salaryCompanyCount =
    (salaryPeriod ? 1 : 0) +
    (minSalaryInput.trim() ? 1 : 0) +
    (companyInput.trim() ? 1 : 0);

  return (
    <div className="space-y-1">
      {!hideHeader && (
        <div className="flex items-center justify-between border-b border-[#DDE7E1] px-1 pb-3">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-sm font-bold text-[#172720]">Filters</h2>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#075E46] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </div>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="cursor-pointer rounded-md px-1.5 py-0.5 text-xs font-semibold text-[#075E46] hover:bg-[#E8F3ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46]"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Work Mode (OR checkboxes) */}
      <CollapsibleFilterGroup title="Work Mode" activeCount={selectedWorkModes.length}>
        {WORK_MODES.map((opt) => (
          <label
            key={opt.value}
            className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm text-[#172720]"
          >
            <input
              type="checkbox"
              checked={selectedWorkModes.includes(opt.value)}
              onChange={() => onToggleWorkMode(opt.value)}
              className="h-4 w-4 rounded border-[#DDE7E1] accent-[#075E46]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </CollapsibleFilterGroup>

      {/* Employment Type (OR checkboxes) */}
      <CollapsibleFilterGroup title="Employment Type" activeCount={selectedJobTypes.length}>
        {JOB_TYPES.map((opt) => (
          <label
            key={opt.value}
            className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm text-[#172720]"
          >
            <input
              type="checkbox"
              checked={selectedJobTypes.includes(opt.value)}
              onChange={() => onToggleJobType(opt.value)}
              className="h-4 w-4 rounded border-[#DDE7E1] accent-[#075E46]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </CollapsibleFilterGroup>

      {/* Experience Level (OR checkboxes) */}
      <CollapsibleFilterGroup
        title="Experience Level"
        activeCount={selectedExperienceLevels.length}
      >
        {EXPERIENCE_LEVELS.map((opt) => (
          <label
            key={opt.value}
            className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm text-[#172720]"
          >
            <input
              type="checkbox"
              checked={selectedExperienceLevels.includes(opt.value)}
              onChange={() => onToggleExperienceLevel(opt.value)}
              className="h-4 w-4 rounded border-[#DDE7E1] accent-[#075E46]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </CollapsibleFilterGroup>

      {/* Date Posted (Radio) */}
      <CollapsibleFilterGroup title="Date Posted" activeCount={postedWithinDays !== undefined ? 1 : 0}>
        {DATE_POSTED_OPTIONS.map((opt) => (
          <label
            key={opt.label}
            className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm text-[#172720]"
          >
            <input
              type="radio"
              name={hideHeader ? 'mobile-date-posted' : 'desktop-date-posted'}
              checked={postedWithinDays === opt.days}
              onChange={() => onPostedWithinDaysChange(opt.days)}
              className="h-4 w-4 border-[#DDE7E1] accent-[#075E46]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </CollapsibleFilterGroup>

      {/* Skills */}
      <CollapsibleFilterGroup title="Skills" activeCount={skillsCount}>
        <input
          type="text"
          value={skillsInput}
          onChange={(e) => onSkillsChange(e.target.value)}
          placeholder="C#, React, PostgreSQL..."
          aria-label="Filter by skills"
          className="h-10 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-sm text-[#172720] focus:border-[#075E46] focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {QUICK_SKILLS.map((sk) => {
            const active = skillsInput.toLowerCase().includes(sk.toLowerCase());
            return (
              <button
                key={sk}
                type="button"
                onClick={() => onSkillsChange(active ? '' : sk)}
                className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-[#075E46] bg-[#E8F3ED] text-[#075E46]'
                    : 'border-[#DDE7E1] bg-[#F7F7F2] text-[#64746C] hover:text-[#172720]'
                }`}
              >
                {sk}
              </button>
            );
          })}
        </div>
      </CollapsibleFilterGroup>

      {/* Salary & Company */}
      <CollapsibleFilterGroup title="Salary & Company" activeCount={salaryCompanyCount}>
        <div className="space-y-2.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64746C]">Salary Period</label>
            <select
              value={salaryPeriod}
              onChange={(e) => onSalaryPeriodChange(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#DDE7E1] bg-white px-2.5 text-xs text-[#172720] focus:border-[#075E46] focus:outline-none"
            >
              <option value="">Any Period</option>
              <option value="Monthly">Monthly</option>
              <option value="Annual">Annual</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64746C]">Minimum Salary</label>
            <input
              type="number"
              min={0}
              value={minSalaryInput}
              onChange={(e) => onMinSalaryChange(e.target.value)}
              placeholder="e.g. 15000"
              className="h-9 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-xs text-[#172720] focus:border-[#075E46] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#64746C]">Company Name</label>
            <input
              type="text"
              value={companyInput}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Filter by company..."
              className="h-9 w-full rounded-xl border border-[#DDE7E1] bg-white px-3 text-xs text-[#172720] focus:border-[#075E46] focus:outline-none"
            />
          </div>
        </div>
      </CollapsibleFilterGroup>
    </div>
  );
}

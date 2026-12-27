import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';
import { AnimatedCounter } from '../../motion/AnimatedCounter';

export interface RoleCriterion {
  label: string;
  weight: number;
  score: number;
}

export interface RolePreset {
  id: string;
  label: string;
  roleTitle: string;
  breakdown: RoleCriterion[];
  matchedSkills: string[];
  unconfirmedSkills: string[];
}

export function calculateWeightedRelevance(breakdown: RoleCriterion[]): number {
  const total = breakdown.reduce((sum, item) => sum + item.score * item.weight, 0);
  return Math.round(total * 100) / 100;
}

interface AnimatedScoreBreakdownProps {
  presets: RolePreset[];
  selectedId: string;
  onSelect: (id: string) => void;
  hoverCycle: number;
  sequenceStep: number;
}

export function AnimatedScoreBreakdown({
  presets,
  selectedId,
  onSelect,
  hoverCycle,
  sequenceStep,
}: AnimatedScoreBreakdownProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const activePreset = presets.find((p) => p.id === selectedId) ?? presets[0];
  const overall = calculateWeightedRelevance(activePreset.breakdown);

  // When resting (sequenceStep === 0), all criteria & chips stay clearly visible.
  // When hovered (sequenceStep >= 1), criteria & chips highlight sequentially.
  const isSequencing = !prefersReducedMotion && sequenceStep > 0;

  return (
    <div className="rounded-2xl border border-white/15 bg-white p-6 text-[#172720] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE7E1] pb-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sample role presets">
          {presets.map((preset) => {
            const isActive = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(preset.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#075E46] text-white'
                    : 'border border-[#DDE7E1] bg-[#F7F7F2] text-[#64746C] hover:text-[#172720]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium uppercase tracking-wide text-[#64746C]">
          Illustrative Example
        </span>
      </div>

      <motion.div
        key={activePreset.id}
        initial={prefersReducedMotion ? false : { opacity: 0.65, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: MOTION_EASE }}
        className="mt-5 flex items-center justify-between gap-4"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64746C]">
            Explainable Match Breakdown
          </p>
          <h3 className="mt-1 font-heading text-lg font-bold text-[#172720]">
            {activePreset.roleTitle}
          </h3>
        </div>
        <motion.div
          animate={{
            scale: isSequencing && sequenceStep >= 5 ? 1.04 : 1,
            backgroundColor: isSequencing && sequenceStep >= 5 ? '#0D8A62' : '#075E46',
          }}
          transition={{ duration: 0.28, ease: MOTION_EASE }}
          className="rounded-xl px-4 py-2 text-center text-white"
        >
          <span className="font-heading text-2xl font-extrabold tabular-nums">
            <AnimatedCounter
              key={`${activePreset.id}-${hoverCycle}`}
              value={overall}
              decimals={2}
            />
            %
          </span>
          <span className="block text-[10px] uppercase tracking-wider text-[#E8F3ED]">
            Relevance
          </span>
        </motion.div>
      </motion.div>

      <div className="mt-6 space-y-4">
        {activePreset.breakdown.map((comp, idx) => {
          const highlighted = !isSequencing || sequenceStep >= idx + 1;
          return (
            <div key={comp.label} className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-[#172720]">
                <span className={highlighted ? 'text-[#172720]' : 'text-[#64746C]'}>
                  {comp.label}
                </span>
                <span className="font-semibold text-[#075E46] tabular-nums">{comp.score}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full border border-[#DDE7E1] bg-[#F7F7F2]">
                <motion.div
                  key={`${activePreset.id}-${hoverCycle}-${comp.label}`}
                  initial={
                    prefersReducedMotion
                      ? { width: `${comp.score}%` }
                      : { width: '0%' }
                  }
                  animate={{ width: `${comp.score}%` }}
                  transition={{
                    duration: 0.55,
                    delay: prefersReducedMotion ? 0 : idx * 0.09,
                    ease: MOTION_EASE,
                  }}
                  className="h-full rounded-full bg-[#16866A]"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-3.5">
          <p className="text-xs font-semibold text-[#075E46]">Matched Skills</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {activePreset.matchedSkills.map((skill, idx) => (
              <motion.span
                key={`${activePreset.id}-${hoverCycle}-${skill}`}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0.35, scale: 0.92, y: 3 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: prefersReducedMotion ? 0 : 0.12 + idx * 0.07,
                  ease: MOTION_EASE,
                }}
                className="rounded-md bg-[#E8F3ED] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
              >
                {skill}
              </motion.span>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-3.5">
          <p className="text-xs font-semibold text-[#64746C]">Unconfirmed Requirements</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {activePreset.unconfirmedSkills.map((skill, idx) => (
              <motion.span
                key={`${activePreset.id}-${hoverCycle}-${skill}`}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0.4, scale: 0.94 }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  backgroundColor:
                    isSequencing && sequenceStep >= 5 ? '#FEF3C7' : '#FFFFFF',
                  borderColor:
                    isSequencing && sequenceStep >= 5 ? '#F59E0B' : '#DDE7E1',
                }}
                transition={{
                  duration: 0.25,
                  delay: prefersReducedMotion ? 0 : 0.2 + idx * 0.08,
                  ease: MOTION_EASE,
                }}
                className="rounded-md border px-2 py-0.5 text-[11px] font-medium text-[#64746C]"
              >
                {skill}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

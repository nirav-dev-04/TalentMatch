import { Check, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';

export interface RecruitmentStageProps {
  step: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  index: number;
  isActive: boolean;
  isCompleted: boolean;
  isSelected: boolean;
  isFinalStageComplete: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onSelect: () => void;
}

export function RecruitmentStage({
  step,
  title,
  desc,
  icon: Icon,
  isActive,
  isCompleted,
  isSelected,
  isFinalStageComplete,
  onActivate,
  onDeactivate,
  onSelect,
}: RecruitmentStageProps) {
  const { prefersReducedMotion } = useMotionPreferences();

  const highlighted = isActive || isSelected;

  return (
    <button
      type="button"
      onMouseEnter={onActivate}
      onMouseLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
      onClick={onSelect}
      aria-pressed={isSelected}
      className="group relative flex w-full cursor-pointer items-start gap-4 rounded-xl p-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#075E46] lg:flex-col lg:gap-3"
    >
      <motion.div
        animate={{
          scale: !prefersReducedMotion && highlighted ? 1.08 : 1,
          y: !prefersReducedMotion && highlighted ? -2 : 0,
          backgroundColor: highlighted
            ? '#075E46'
            : isCompleted
              ? '#E8F3ED'
              : '#FFFFFF',
          borderColor: highlighted
            ? '#075E46'
            : isCompleted
              ? '#14966D'
              : 'rgba(7, 94, 70, 0.25)',
          color: highlighted ? '#FFFFFF' : '#075E46',
          boxShadow: highlighted
            ? '0 10px 22px -10px rgba(7, 94, 70, 0.45)'
            : '0 2px 8px -4px rgba(16, 44, 36, 0.08)',
        }}
        transition={{ duration: 0.25, ease: MOTION_EASE }}
        className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
      >
        <Icon className="h-5 w-5" />
        {(isCompleted || isFinalStageComplete) && (
          <motion.span
            initial={prefersReducedMotion ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#14966D] text-white ring-2 ring-[#F7F7F2]"
          >
            <Check className="h-2.5 w-2.5" />
          </motion.span>
        )}
      </motion.div>

      <div className="space-y-1">
        <span
          className={`block text-[11px] font-bold uppercase tracking-wider transition-colors ${
            highlighted ? 'text-[#075E46]' : 'text-[#16866A]'
          }`}
        >
          Stage {step}
        </span>
        <h3 className="font-heading text-sm font-bold leading-snug text-[#172720]">
          {title}
        </h3>
        <p className="text-xs leading-relaxed text-[#64746C]">{desc}</p>
      </div>
    </button>
  );
}

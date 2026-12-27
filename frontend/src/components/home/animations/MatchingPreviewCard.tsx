import { CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';
import { AnimatedCounter } from '../../motion/AnimatedCounter';

interface MatchingPreviewCardProps {
  isActivated: boolean;
  isPaused: boolean;
}

export function MatchingPreviewCard({ isActivated, isPaused }: MatchingPreviewCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const skip = prefersReducedMotion;

  const targetScore = isActivated || skip ? 88 : 0;
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (targetScore / 100) * circumference;

  return (
    <motion.div
      initial={skip ? false : { opacity: 0, y: 18, scale: 0.96, rotate: 2.5 }}
      animate={
        skip
          ? { opacity: 1, y: 0, scale: 1, rotate: 1.5 }
          : isPaused
            ? { opacity: 1, y: 0, scale: 1, rotate: 1.5 }
            : {
                opacity: 1,
                scale: isActivated ? [1, 1.02, 1] : 1,
                rotate: 1.5,
                y: [0, 5, 0],
              }
      }
      transition={{
        opacity: { duration: 0.45, delay: 1.2, ease: MOTION_EASE },
        scale: { duration: 0.35, ease: MOTION_EASE },
        y: isPaused || skip ? { duration: 0.45, delay: 1.2 } : { repeat: Infinity, duration: 6, delay: 1.8, ease: 'easeInOut' },
      }}
      className={`w-full xl:w-[254px] rounded-2xl border bg-white p-3.5 transition-colors shadow-[0_14px_34px_-12px_rgba(16,44,36,0.16)] ${
        isActivated ? 'border-[#14966D]' : 'border-[#DDE7E1]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#075E46]">
          <Sparkles className="h-3.5 w-3.5 text-[#14966D]" />
          AI Match Analysis
        </span>
        <span className="rounded bg-[#F7F7F2] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#64746C] border border-[#DDE7E1]">
          Illustrative
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        {/* Circular Score Ring */}
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
          <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r={radius} fill="none" stroke="#E8F3ED" strokeWidth="4.5" />
            <motion.circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="#075E46"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: skip ? dashOffset : circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.75, ease: MOTION_EASE }}
            />
          </svg>
          <span className="absolute font-heading text-xs font-extrabold text-[#075E46] tabular-nums">
            <AnimatedCounter value={targetScore} />%
          </span>
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-xs font-bold text-[#172720]">.NET Full-Stack Role</p>
          <p className="inline-flex items-center gap-1 text-[10px] font-medium text-[#14966D]">
            <CheckCircle2 className="h-3 w-3 shrink-0" />
            Skills &amp; Project Evidence
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1 border-t border-[#DDE7E1] pt-2">
        <span className="rounded bg-[#E8F3ED] px-1.5 py-0.5 text-[10px] font-medium text-[#075E46]">
          C# · React
        </span>
        <span className="inline-flex items-center gap-0.5 rounded border border-[#DDE7E1] bg-[#F7F7F2] px-1.5 py-0.5 text-[10px] text-[#64746C]">
          <HelpCircle className="h-2.5 w-2.5" />
          Docker (Unconfirmed)
        </span>
      </div>
    </motion.div>
  );
}

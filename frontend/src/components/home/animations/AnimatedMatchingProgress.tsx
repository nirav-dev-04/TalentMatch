import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';

interface AnimatedMatchingProgressProps {
  /** 0 = resting, 1..3 = sequential activation during hover */
  step: number;
}

const stages = [
  'Candidate Profile',
  'Job Requirements',
  'Explainable Match Analysis',
];

export function AnimatedMatchingProgress({ step }: AnimatedMatchingProgressProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const effectiveStep = prefersReducedMotion ? 3 : step;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#E8F3ED]">
      {stages.map((label, idx) => {
        const isFinal = idx === stages.length - 1;
        const isActive = effectiveStep >= idx + 1;
        const arrowActive = effectiveStep >= idx + 2;

        return (
          <div key={label} className="flex items-center gap-2">
            <motion.span
              animate={{
                backgroundColor: isFinal
                  ? isActive
                    ? '#14966D'
                    : '#075E46'
                  : isActive
                    ? 'rgba(20, 150, 109, 0.28)'
                    : 'rgba(255, 255, 255, 0.1)',
                borderColor: isFinal
                  ? isActive
                    ? '#E8F3ED'
                    : '#16866A'
                  : isActive
                    ? '#14966D'
                    : 'rgba(255, 255, 255, 0.15)',
                scale: !prefersReducedMotion && isActive ? 1.03 : 1,
              }}
              transition={{ duration: 0.28, ease: MOTION_EASE }}
              className="rounded-lg border px-3 py-1.5 text-white"
            >
              {label}
            </motion.span>

            {idx < stages.length - 1 && (
              <div className="flex items-center gap-1" aria-hidden="true">
                <svg width="20" height="8" viewBox="0 0 20 8" className="hidden sm:block">
                  <line
                    x1="0"
                    y1="4"
                    x2="20"
                    y2="4"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <motion.line
                    x1="0"
                    y1="4"
                    x2="20"
                    y2="4"
                    stroke="#14966D"
                    strokeWidth="2"
                    strokeLinecap="round"
                    initial={false}
                    animate={{ pathLength: arrowActive ? 1 : 0 }}
                    transition={{ duration: 0.3, ease: MOTION_EASE }}
                  />
                </svg>
                <motion.span
                  animate={{
                    x: !prefersReducedMotion && arrowActive ? 2 : 0,
                    color: arrowActive ? '#E8F3ED' : '#16866A',
                  }}
                  transition={{ duration: 0.25 }}
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

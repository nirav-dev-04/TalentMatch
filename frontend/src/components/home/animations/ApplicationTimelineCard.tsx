import { CheckCircle2, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';

const timelineStages = [
  { label: 'Applied', done: true },
  { label: 'Under Review', done: true },
  { label: 'Shortlisted', done: true },
  { label: 'Interview', done: false },
];

interface ApplicationTimelineCardProps {
  isEngaged: boolean;
  isActivated: boolean;
  allowFloat: boolean;
}

export function ApplicationTimelineCard({
  isEngaged,
  isActivated,
  allowFloat,
}: ApplicationTimelineCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const skip = prefersReducedMotion;

  return (
    <motion.div
      animate={
        skip
          ? { opacity: 1, y: 0, rotate: 1 }
          : allowFloat
            ? {
                opacity: 1,
                rotate: 2,
                y: [0, 4, 0],
              }
            : { opacity: 1, y: 0, rotate: 1 }
      }
      transition={{
        rotate: { type: 'spring', stiffness: 200, damping: 20 },
        y: allowFloat
          ? { repeat: Infinity, duration: 5.4, ease: 'easeInOut' }
          : { duration: 0.35, ease: MOTION_EASE },
      }}
      className="w-full xl:w-[244px] rounded-2xl border border-[#DDE7E1] bg-white p-3.5 shadow-[0_14px_32px_-12px_rgba(16,44,36,0.14)]"
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-[#172720]">Application Tracker</span>
        <span className="rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]">
          {isActivated || skip ? 'Shortlisted' : isEngaged ? 'Reviewing' : 'Ready'}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {timelineStages.map((stage, idx) => {
          const active = skip ? stage.done : isEngaged && (stage.done || (isActivated && idx === 3));
          return (
            <motion.div
              key={stage.label}
              animate={{ opacity: active || !isEngaged ? 1 : 0.7 }}
              transition={{ duration: 0.25, delay: isEngaged ? idx * 0.08 : 0, ease: MOTION_EASE }}
              className="flex items-center justify-between text-[11px]"
            >
              <span className="inline-flex items-center gap-2 font-medium text-[#172720]">
                {active ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#14966D]" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-[#64746C]" />
                )}
                {stage.label}
              </span>
              <span
                className={`h-1.5 w-8 rounded-full transition-colors duration-300 ${
                  active ? 'bg-[#075E46]' : 'bg-[#DDE7E1]'
                }`}
              />
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

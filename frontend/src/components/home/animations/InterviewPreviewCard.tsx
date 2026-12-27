import { Calendar, CheckCircle2, Video } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';

interface InterviewPreviewCardProps {
  isPaused: boolean;
}

export function InterviewPreviewCard({ isPaused }: InterviewPreviewCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const skip = prefersReducedMotion;

  return (
    <motion.div
      initial={skip ? false : { opacity: 0, y: 18, scale: 0.96, rotate: -2 }}
      animate={
        skip
          ? { opacity: 1, y: 0, scale: 1, rotate: -1 }
          : isPaused
            ? { opacity: 1, y: 0, scale: 1, rotate: -1 }
            : {
                opacity: 1,
                scale: 1,
                rotate: -1,
                y: [0, -4, 0],
              }
      }
      transition={{
        opacity: { duration: 0.45, delay: 2.5, ease: MOTION_EASE },
        scale: { duration: 0.45, delay: 2.5, ease: MOTION_EASE },
        y: isPaused || skip ? { duration: 0.45, delay: 2.5 } : { repeat: Infinity, duration: 6.2, delay: 3.2, ease: 'easeInOut' },
      }}
      className="w-full xl:w-[238px] rounded-2xl border border-[#DDE7E1] bg-white p-3.5 shadow-[0_14px_32px_-12px_rgba(16,44,36,0.14)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#075E46]">
          <Calendar className="h-3.5 w-3.5 text-[#14966D]" />
          Interview Schedule
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]">
          <CheckCircle2 className="h-2.5 w-2.5 text-[#14966D]" />
          Scheduled
        </span>
      </div>

      <div className="mt-2.5 rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-2.5 space-y-1">
        <p className="text-xs font-bold text-[#172720]">Technical Interview</p>
        <p className="text-[11px] text-[#64746C]">Round 2 · Engineering Panel</p>
        <div className="flex items-center gap-1.5 pt-1 text-[10px] font-semibold text-[#075E46]">
          <Video className="h-3 w-3 text-[#14966D]" />
          <span>Online Video Session</span>
        </div>
      </div>
    </motion.div>
  );
}

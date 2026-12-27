import { Calendar, CheckCircle2, Video } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';

interface InterviewPreviewCardProps {
  isEngaged: boolean;
  allowFloat: boolean;
}

export function InterviewPreviewCard({ isEngaged, allowFloat }: InterviewPreviewCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const skip = prefersReducedMotion;

  return (
    <motion.div
      animate={
        skip
          ? { opacity: 1, y: 0, rotate: -1 }
          : allowFloat
            ? {
                opacity: 1,
                rotate: -2,
                y: [0, -4, 0],
              }
            : { opacity: 1, y: 0, rotate: -1 }
      }
      transition={{
        rotate: { type: 'spring', stiffness: 200, damping: 20 },
        y: allowFloat
          ? { repeat: Infinity, duration: 5.8, ease: 'easeInOut' }
          : { duration: 0.35, ease: MOTION_EASE },
      }}
      className="w-full xl:w-[238px] rounded-2xl border border-[#DDE7E1] bg-white p-3.5 shadow-[0_14px_32px_-12px_rgba(16,44,36,0.14)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#075E46]">
          <Calendar className="h-3.5 w-3.5 text-[#14966D]" />
          Interview Schedule
        </span>
        <motion.span
          animate={{
            scale: isEngaged || skip ? 1 : 0.96,
            opacity: isEngaged || skip ? 1 : 0.78,
          }}
          transition={{ duration: 0.25, delay: isEngaged ? 0.55 : 0 }}
          className="inline-flex items-center gap-1 rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]"
        >
          <CheckCircle2 className="h-2.5 w-2.5 text-[#14966D]" />
          Scheduled
        </motion.span>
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

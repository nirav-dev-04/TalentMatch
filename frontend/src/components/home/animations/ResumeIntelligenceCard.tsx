import { CheckCircle2, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';

const extractedSkills = ['C#', 'ASP.NET Core', 'PostgreSQL', 'React'];

interface ResumeIntelligenceCardProps {
  isEngaged: boolean;
  allowFloat: boolean;
  sequenceKey: number;
}

export function ResumeIntelligenceCard({
  isEngaged,
  allowFloat,
  sequenceKey,
}: ResumeIntelligenceCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const skip = prefersReducedMotion;

  return (
    <motion.div
      animate={
        skip
          ? { opacity: 1, y: 0, rotate: -1.5 }
          : allowFloat
            ? {
                opacity: 1,
                rotate: -2.5,
                y: [0, -5, 0],
              }
            : { opacity: 1, y: 0, rotate: -1.5 }
      }
      transition={{
        rotate: { type: 'spring', stiffness: 200, damping: 20 },
        y: allowFloat
          ? { repeat: Infinity, duration: 5.2, ease: 'easeInOut' }
          : { duration: 0.35, ease: MOTION_EASE },
      }}
      className="w-full xl:w-[238px] rounded-2xl border border-[#DDE7E1] bg-white p-3.5 shadow-[0_14px_32px_-12px_rgba(16,44,36,0.14)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#075E46]">
          <FileText className="h-3.5 w-3.5" />
          Resume Intelligence
        </span>
        <motion.span
          animate={{
            opacity: isEngaged || skip ? 1 : 0.72,
            scale: isEngaged || skip ? 1 : 0.96,
          }}
          transition={{ duration: 0.3, delay: isEngaged ? 0.45 : 0, ease: MOTION_EASE }}
          className="inline-flex items-center gap-1 rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]"
        >
          <CheckCircle2 className="h-2.5 w-2.5 text-[#14966D]" />
          Parsed
        </motion.span>
      </div>

      {/* Document preview with hover-triggered scanning beam */}
      <div className="relative mt-2.5 overflow-hidden rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-2.5">
        <div className="space-y-1.5">
          <div className="h-2 w-24 rounded bg-[#102C24]/20" />
          <div className="h-1.5 w-full rounded bg-[#DDE7E1]" />
          <div className="h-1.5 w-4/5 rounded bg-[#DDE7E1]" />
        </div>
        {!skip && isEngaged && (
          <motion.div
            key={`scan-${sequenceKey}`}
            initial={{ y: -6, opacity: 0 }}
            animate={{ y: [0, 36, 0], opacity: [0, 0.95, 0] }}
            transition={{ duration: 1.1, delay: 0.15, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#14966D] to-transparent"
          />
        )}
      </div>

      {/* Skill chips with hover highlight */}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {extractedSkills.map((skill, idx) => (
          <motion.span
            key={skill}
            animate={
              skip
                ? { opacity: 1, y: 0 }
                : isEngaged
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0.85, y: 0, scale: 0.98 }
            }
            transition={{ duration: 0.24, delay: isEngaged ? 0.25 + idx * 0.06 : 0, ease: MOTION_EASE }}
            className="rounded-md bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]"
          >
            {skill}
          </motion.span>
        ))}
      </div>
    </motion.div>
  );
}

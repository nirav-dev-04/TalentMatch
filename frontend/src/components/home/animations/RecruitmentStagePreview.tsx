import {
  Award,
  CalendarCheck2,
  CheckCircle2,
  FileCheck2,
  FileText,
  GitCompareArrows,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';
import { AnimatedCounter } from '../../motion/AnimatedCounter';

export interface JourneyStageInfo {
  step: string;
  title: string;
  desc: string;
}

interface RecruitmentStagePreviewProps {
  stageIndex: number; // 0..5
  stage: JourneyStageInfo;
}

export function RecruitmentStagePreview({ stageIndex, stage }: RecruitmentStagePreviewProps) {
  const { prefersReducedMotion } = useMotionPreferences();

  return (
    <div className="mt-8 rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-[0_10px_28px_-14px_rgba(16,44,36,0.12)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDE7E1] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-[#E8F3ED] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#075E46]">
            Stage {stage.step}
          </span>
          <h4 className="font-heading text-sm font-bold text-[#172720] sm:text-base">
            {stage.title}
          </h4>
        </div>
        <span className="text-[11px] font-medium uppercase tracking-wide text-[#64746C]">
          Illustrative Preview
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={stage.step}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: MOTION_EASE }}
          className="mt-4 grid items-center gap-5 md:grid-cols-12"
        >
          <div className="space-y-2 md:col-span-5">
            <p className="text-sm leading-relaxed text-[#64746C]">{stage.desc}</p>
            <p className="text-[11px] font-medium text-[#075E46]">
              Progression depends on recruiter evaluation and explicit candidate decisions.
            </p>
          </div>

          <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 md:col-span-7">
            {stageIndex === 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-dashed border-[#DDE7E1] bg-white px-3 py-2">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#172720]">
                    <FileText className="h-4 w-4 text-[#075E46]" />
                    candidate-resume.pdf
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3ED] px-2.5 py-0.5 text-[10px] font-semibold text-[#075E46]">
                    <CheckCircle2 className="h-3 w-3" />
                    Candidate Reviewed
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[#E8F3ED]">
                  <motion.div
                    initial={prefersReducedMotion ? { width: '100%' } : { width: '15%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.7, ease: MOTION_EASE }}
                    className="h-full rounded-full bg-[#14966D]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['C#', 'ASP.NET Core', 'PostgreSQL', 'React'].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-md border border-[#DDE7E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#075E46]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {stageIndex === 1 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-2 text-[#172720]">
                    <Search className="h-3.5 w-3.5 text-[#075E46]" />
                    Full-Stack · Gandhinagar / Remote
                  </span>
                  <span className="rounded bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]">
                    Verified
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['Hybrid & Remote', 'Full-Time', 'Verified Employers'].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-md bg-[#E8F3ED] px-2.5 py-1 text-[11px] font-medium text-[#075E46]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="font-semibold text-[#172720]">Junior ASP.NET Core Developer</span>
                  <span className="text-[11px] text-[#64746C]">Verified Company</span>
                </div>
              </div>
            )}

            {stageIndex === 2 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-[#172720]">
                    <FileCheck2 className="h-4 w-4 text-[#075E46]" />
                    Resume Version: v2-backend.pdf
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#075E46] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    <Send className="h-2.5 w-2.5" />
                    Submitted
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="text-[#64746C]">Application Status</span>
                  <span className="font-semibold text-[#075E46]">Applied → Under Review</span>
                </div>
              </div>
            )}

            {stageIndex === 3 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2">
                  <div className="flex items-center gap-2">
                    <GitCompareArrows className="h-4 w-4 text-[#075E46]" />
                    <span className="text-xs font-semibold text-[#172720]">
                      Deterministic Compatibility
                    </span>
                  </div>
                  <span className="font-heading text-base font-extrabold text-[#075E46] tabular-nums">
                    <AnimatedCounter value={85.25} decimals={2} />%
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="rounded-md bg-[#E8F3ED] px-2.5 py-1 font-medium text-[#075E46]">
                    Matched: C#, ASP.NET Core, PostgreSQL
                  </span>
                  <span className="rounded-md border border-[#DDE7E1] bg-white px-2.5 py-1 font-medium text-[#64746C]">
                    Unconfirmed: Docker
                  </span>
                </div>
              </div>
            )}

            {stageIndex === 4 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#172720]">
                    <CalendarCheck2 className="h-4 w-4 text-[#075E46]" />
                    Round 2 · Technical Interview
                  </span>
                  <span className="rounded-full bg-[#E8F3ED] px-2.5 py-0.5 text-[10px] font-semibold text-[#075E46]">
                    Scheduled
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="text-[#64746C]">Conflict-Checked Slot</span>
                  <span className="font-medium text-[#172720]">Tue · 11:00 AM IST · Online</span>
                </div>
              </div>
            )}

            {stageIndex === 5 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#172720]">
                    <Award className="h-4 w-4 text-[#075E46]" />
                    Formal Offer Letter
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#075E46] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    <ShieldCheck className="h-3 w-3" />
                    Explicit Hire Confirmation
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-white px-3 py-2 text-xs">
                  <span className="text-[#64746C]">Candidate Response</span>
                  <span className="font-semibold text-[#075E46]">Accept or Decline</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

import { CheckCircle2, FileText, FolderGit2, GraduationCap } from 'lucide-react';
import { motion } from 'motion/react';
import { MOTION_EASE } from '../../../lib/motionVariants';
import { AnimatedWorkflowArrow } from './AnimatedWorkflowArrow';
import { useBlockSequence } from './useBlockSequence';

const skills = ['C#', 'ASP.NET Core', 'PostgreSQL', 'React'];

export function ResumeExtractionAnimation() {
  const { containerRef, step, isEngaged, prefersReducedMotion, bindProps } = useBlockSequence(6, 280);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Manual Resume Screening demonstration"
      {...bindProps}
      className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-colors hover:border-[#075E46]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] lg:grid-cols-12 lg:p-8"
    >
      <div className="space-y-3 lg:col-span-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075E46]">
          <FileText className="h-4 w-4" />
          01 · Manual Resume Screening
        </span>
        <h3 className="font-heading text-xl font-bold text-[#172720]">
          Turn unstructured PDFs into reviewable candidate profiles
        </h3>
        <p className="text-sm leading-relaxed text-[#64746C]">
          Recruiters often spend hours scanning inconsistent resumes line by line. TalentMatch
          extracts skills, education, work history, and projects into structured fields that
          candidates review and approve before saving.
        </p>
      </div>

      <div className="grid items-center gap-3 sm:grid-cols-11 lg:col-span-7">
        {/* Before: Raw PDF Document with scanning beam & sequential line highlights */}
        <div className="relative overflow-hidden rounded-xl border border-dashed border-[#DDE7E1] bg-[#F7F7F2] p-4 sm:col-span-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
              Before · Raw PDF
            </p>
            <FileText className="h-3.5 w-3.5 text-[#64746C]" />
          </div>

          <div className="relative mt-3 space-y-2">
            {[
              { w: 'w-3/4', activeAt: 1 },
              { w: 'w-full', activeAt: 1 },
              { w: 'w-5/6', activeAt: 2 },
              { w: 'w-2/3', activeAt: 2 },
            ].map((line, i) => (
              <div
                key={i}
                className={`h-2.5 ${line.w} rounded transition-colors duration-300 ${
                  step >= line.activeAt ? 'bg-[#075E46]/35' : 'bg-[#DDE7E1]'
                }`}
              />
            ))}

            {!prefersReducedMotion && isEngaged && (
              <motion.div
                initial={{ y: -4, opacity: 0 }}
                animate={{ y: [0, 52, 0], opacity: [0, 0.9, 0] }}
                transition={{ duration: 1.3, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#14966D] to-transparent"
              />
            )}
          </div>
        </div>

        {/* Center Connector Arrow */}
        <div className="flex justify-center sm:col-span-1">
          <AnimatedWorkflowArrow active={step >= 2} />
        </div>

        {/* After: Structured Profile Card */}
        <div
          className={`rounded-xl border p-4 transition-colors duration-300 sm:col-span-6 ${
            step >= 3
              ? 'border-[#075E46]/40 bg-[#E8F3ED]/70'
              : 'border-[#DDE7E1] bg-[#F7F7F2]/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
              With TalentMatch · Draft
            </p>
            {step >= 6 && (
              <motion.span
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, ease: MOTION_EASE }}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#075E46] border border-[#075E46]/20"
              >
                <CheckCircle2 className="h-3 w-3 text-[#14966D]" />
                Candidate Review
              </motion.span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {skills.map((s, idx) => (
              <motion.span
                key={s}
                animate={{
                  opacity: step >= 3 || prefersReducedMotion ? 1 : 0.72,
                  scale: step >= 3 ? 1 : 0.96,
                }}
                transition={{ duration: 0.2, delay: step >= 3 ? idx * 0.07 : 0 }}
                className="rounded-md border border-[#DDE7E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#075E46]"
              >
                {s}
              </motion.span>
            ))}
          </div>

          <div className="mt-3 space-y-1.5 text-[11px]">
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                step >= 4 ? 'bg-white text-[#172720] font-medium' : 'text-[#64746C]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#075E46]" />
              <span>B.Tech Computer Engineering</span>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                step >= 5 ? 'bg-white text-[#172720] font-medium' : 'text-[#64746C]'
              }`}
            >
              <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-[#075E46]" />
              <span>Project Evidence: REST API Platform</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

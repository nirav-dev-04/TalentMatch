import { CheckCircle2, GitCompareArrows, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { MOTION_EASE } from '../../../lib/motionVariants';
import { AnimatedCounter } from '../../motion/AnimatedCounter';
import { AnimatedWorkflowArrow } from './AnimatedWorkflowArrow';
import { useBlockSequence } from './useBlockSequence';

export function CandidateMatchingAnimation() {
  const { containerRef, step, prefersReducedMotion, bindProps } = useBlockSequence(5, 300);

  const activeScore = step >= 4 || prefersReducedMotion ? 84 : 0;
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (activeScore / 100) * circumference;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Irrelevant Job Applications matching demonstration"
      {...bindProps}
      className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-colors hover:border-[#075E46]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] lg:grid-cols-12 lg:p-8"
    >
      <div className="space-y-3 lg:col-span-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075E46]">
          <GitCompareArrows className="h-4 w-4" />
          02 · Irrelevant Job Applications
        </span>
        <h3 className="font-heading text-xl font-bold text-[#172720]">
          Compare role requirements with verified candidate skills upfront
        </h3>
        <p className="text-sm leading-relaxed text-[#64746C]">
          Candidates frequently apply without knowing how closely their background aligns.
          TalentMatch compares job requirements against candidate skills and projects so both sides
          see matched and unconfirmed areas clearly.
        </p>
      </div>

      <div className="grid items-center gap-3 sm:grid-cols-11 lg:col-span-7">
        {/* Role Requirements */}
        <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 sm:col-span-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
            Role Requirements
          </p>
          <ul className="mt-2.5 space-y-2 text-xs">
            <li
              className={`flex items-center gap-2 rounded-lg px-2 py-1 transition-colors ${
                step >= 1 ? 'bg-white text-[#172720] font-medium' : 'text-[#64746C]'
              }`}
            >
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  step >= 1 ? 'text-[#14966D]' : 'text-[#64746C]/50'
                }`}
              />
              <span>TypeScript &amp; React</span>
            </li>
            <li
              className={`flex items-center gap-2 rounded-lg px-2 py-1 transition-colors ${
                step >= 2 ? 'bg-white text-[#172720] font-medium' : 'text-[#64746C]'
              }`}
            >
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  step >= 2 ? 'text-[#14966D]' : 'text-[#64746C]/50'
                }`}
              />
              <span>REST API Integration</span>
            </li>
            <li className="flex items-center gap-2 px-2 py-1 text-[#64746C]">
              <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#64746C]" />
              <span>Docker (Preferred)</span>
            </li>
          </ul>
        </div>

        {/* Center Connector Arrow */}
        <div className="flex justify-center sm:col-span-1">
          <AnimatedWorkflowArrow active={step >= 3} />
        </div>

        {/* Explainable Comparison */}
        <div
          className={`rounded-xl border p-4 transition-colors sm:col-span-5 ${
            step >= 4 ? 'border-[#075E46]/40 bg-[#E8F3ED]/70' : 'border-[#DDE7E1] bg-[#F7F7F2]/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
              Illustrative Fit
            </p>
            <span className="text-[10px] font-medium text-[#64746C]">Advisory Only</span>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
              <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                <circle cx="24" cy="24" r={radius} fill="none" stroke="#FFFFFF" strokeWidth="4.5" />
                <motion.circle
                  cx="24"
                  cy="24"
                  r={radius}
                  fill="none"
                  stroke="#075E46"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.6, ease: MOTION_EASE }}
                />
              </svg>
              <span className="absolute font-heading text-xs font-extrabold text-[#075E46] tabular-nums">
                <AnimatedCounter value={activeScore} />%
              </span>
            </div>

            <div className="text-xs text-[#172720]">
              <p className="font-semibold">Matched: TypeScript, React</p>
              <p className="mt-0.5 text-[11px] text-[#64746C]">
                {step >= 5 || prefersReducedMotion
                  ? 'Unconfirmed: Docker (no evidence)'
                  : 'Evaluating evidence...'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { CheckCircle2, Kanban } from 'lucide-react';
import { Fragment } from 'react';
import { AnimatedWorkflowArrow } from './AnimatedWorkflowArrow';
import { useBlockSequence } from './useBlockSequence';

const stages = [
  { stage: 'Applied', note: 'Resume locked', atStep: 1 },
  { stage: 'Shortlisted', note: 'Match reviewed', atStep: 2 },
  { stage: 'Interview', note: 'Round scheduled', atStep: 3 },
  { stage: 'Offer', note: 'Candidate response', atStep: 4 },
];

export function HiringPipelineAnimation() {
  const { containerRef, step, bindProps } = useBlockSequence(4, 340);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Fragmented Recruitment Processes pipeline demonstration"
      {...bindProps}
      className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-colors hover:border-[#075E46]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] lg:grid-cols-12 lg:p-8"
    >
      <div className="space-y-3 lg:col-span-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#075E46]">
          <Kanban className="h-4 w-4" />
          03 · Fragmented Recruitment Processes
        </span>
        <h3 className="font-heading text-xl font-bold text-[#172720]">
          Replace scattered spreadsheets with one connected hiring pipeline
        </h3>
        <p className="text-sm leading-relaxed text-[#64746C]">
          Instead of juggling email threads, notes, and disconnected calendars, TalentMatch tracks
          every stage transition, interview schedule, feedback note, and offer decision in one
          auditable workspace.
        </p>
      </div>

      <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
            Unified Applicant Tracking Pipeline
          </p>
          <span className="text-[10px] font-medium text-[#64746C]">Illustrative Flow</span>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          {stages.map((col, idx) => {
            const isCurrent = step === col.atStep;
            const isDone = step >= col.atStep;
            return (
              <Fragment key={col.stage}>
                <div
                  className={`flex-1 rounded-xl border p-2.5 transition-all duration-300 ${
                    isCurrent
                      ? 'border-[#075E46] bg-white ring-2 ring-[#E8F3ED]'
                      : isDone
                        ? 'border-[#075E46]/30 bg-white'
                        : 'border-[#DDE7E1] bg-white/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#075E46]">{col.stage}</span>
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14966D]" />}
                  </div>
                  <span className="mt-0.5 block text-[11px] text-[#64746C]">{col.note}</span>
                </div>

                {idx < stages.length - 1 && (
                  <div className="flex justify-center">
                    <AnimatedWorkflowArrow active={step > col.atStep} />
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

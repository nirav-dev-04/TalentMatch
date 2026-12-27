import { ArrowRight, CheckCircle2, FileText, GitCompareArrows, Kanban } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';

export function ProblemsSolutionsSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="border-b border-[#DDE7E1] bg-[#F7F7F2] py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            Why TalentMatch
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            Hiring shouldn&apos;t be this complicated.
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            Traditional recruitment leaves candidates guessing and hiring teams buried in manual
            sorting. TalentMatch replaces guesswork with structured, transparent workflows.
          </p>
        </div>

        <div className="space-y-6">
          {/* Problem 1: Manual Resume Screening */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
            className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:grid-cols-12 lg:p-8"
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
            <div className="grid items-center gap-3 sm:grid-cols-7 lg:col-span-7">
              <div className="rounded-xl border border-dashed border-[#DDE7E1] bg-[#F7F7F2] p-4 sm:col-span-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  Before · Raw PDF Resume
                </p>
                <div className="mt-3 space-y-2">
                  <div className="h-2.5 w-3/4 rounded bg-[#DDE7E1]" />
                  <div className="h-2 w-full rounded bg-[#DDE7E1]/70" />
                  <div className="h-2 w-5/6 rounded bg-[#DDE7E1]/70" />
                  <div className="h-2 w-2/3 rounded bg-[#DDE7E1]/70" />
                </div>
              </div>
              <div className="flex justify-center sm:col-span-1">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F3ED] text-[#075E46]">
                  <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" />
                </span>
              </div>
              <div className="rounded-xl border border-[#075E46]/25 bg-[#E8F3ED]/60 p-4 sm:col-span-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
                  With TalentMatch · Structured
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {['C#', 'ASP.NET Core', 'PostgreSQL', 'React'].map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#075E46] border border-[#DDE7E1]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#172720]">
                  Candidate-approved education &amp; project evidence
                </p>
              </div>
            </div>
          </motion.div>

          {/* Problem 2: Irrelevant Job Applications */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
            className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:grid-cols-12 lg:p-8"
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
                TalentMatch compares job requirements against candidate skills and projects so both
                sides see matched and unconfirmed areas clearly.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  Role Requirements
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#172720]">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16866A]" />
                    TypeScript &amp; React
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16866A]" />
                    REST API Integration
                  </li>
                  <li className="flex items-center gap-1.5 text-[#64746C]">
                    <span className="h-3.5 w-3.5 rounded-full border border-[#DDE7E1] inline-block" />
                    Docker (Preferred)
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-[#075E46]/25 bg-[#E8F3ED]/60 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
                  Explainable Comparison
                </p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-[#075E46]">84% Fit</p>
                <p className="mt-1 text-xs text-[#172720]">
                  Matched: TypeScript, React, REST API · Unconfirmed: Docker
                </p>
              </div>
            </div>
          </motion.div>

          {/* Problem 3: Fragmented Recruitment Processes */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
            className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:grid-cols-12 lg:p-8"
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
                Instead of juggling email threads, notes, and disconnected calendars, TalentMatch
                tracks every stage transition, interview schedule, feedback note, and offer decision
                in one auditable workspace.
              </p>
            </div>
            <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 lg:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                Unified Applicant Tracking Pipeline
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { stage: 'Applied', note: 'Resume locked' },
                  { stage: 'Shortlisted', note: 'Match reviewed' },
                  { stage: 'Interview', note: 'Round scheduled' },
                  { stage: 'Offer', note: 'Candidate response' },
                ].map((col) => (
                  <div key={col.stage} className="rounded-lg border border-[#DDE7E1] bg-white p-2.5">
                    <span className="block text-xs font-bold text-[#075E46]">{col.stage}</span>
                    <span className="mt-0.5 block text-[11px] text-[#64746C]">{col.note}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

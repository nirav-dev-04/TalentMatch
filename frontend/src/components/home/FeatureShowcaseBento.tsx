import {
  Award,
  Calendar,
  FileText,
  GitCompareArrows,
  Kanban,
  Sparkles,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from '../../lib/motionVariants';
import { AnimatedCounter } from '../motion/AnimatedCounter';

export function FeatureShowcaseBento() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="features" className="scroll-mt-20 bg-white py-16 sm:py-24 border-y border-[#DDE7E1]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
              Core Platform Features
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
              One cohesive workspace from resume to offer
            </h2>
          </div>
          <span className="text-xs font-medium text-[#64746C]">
            All previews below show illustrative sample data
          </span>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Card 1: AI Resume Intelligence (span 7) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-6 transition-all hover:border-[#0D8A62] lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
                <FileText className="h-4 w-4" />
                AI Resume Intelligence
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#64746C] border border-[#DDE7E1]">
                Illustrative Preview
              </span>
            </div>
            <p className="mt-2 text-sm text-[#64746C]">
              Extracts technical skills, education, experiences, and projects via Groq structured
              JSON—always reviewed and approved by the candidate before saving.
            </p>
            <div className="mt-5 rounded-xl border border-[#DDE7E1] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#172B24]">backend_resume_v2.pdf</span>
                <span className="rounded-full bg-[#E8F4EE] px-2.5 py-0.5 font-semibold text-[#075E46]">
                  Parsed · Ready for Review
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {['C#', 'ASP.NET Core', 'Entity Framework Core', 'PostgreSQL', 'TypeScript'].map(
                  (skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-[#E8F4EE] px-2.5 py-1 text-xs font-medium text-[#075E46]"
                    >
                      {skill}
                    </span>
                  )
                )}
              </div>
            </div>
          </motion.div>

          {/* Card 2: Candidate-Job Matching (span 5) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.4, delay: 0.06 }}
            className="rounded-2xl border border-[#DDE7E1] bg-[#102C24] p-6 text-white transition-all hover:border-[#0D8A62] lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#D2AF70]">
                <GitCompareArrows className="h-4 w-4" />
                Candidate-Job Matching
              </span>
              <span className="text-[11px] text-slate-300">Illustrative Preview</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Deterministic C# scoring across required skills, experience, projects, and preferred
              skills.
            </p>
            <div className="mt-5 rounded-xl bg-white/10 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-200">Overall Compatibility</span>
                <span className="font-heading text-2xl font-extrabold text-[#D2AF70] tabular-nums">
                  <AnimatedCounter value={84} />%
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={prefersReducedMotion ? { width: '84%' } : { width: '0%' }}
                  whileInView={{ width: '84%' }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, ease: MOTION_EASE }}
                  className="h-full rounded-full bg-[#0D8A62]"
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                Matched: C#, ASP.NET Core, SQL · Unconfirmed: Redis
              </p>
            </div>
          </motion.div>

          {/* Card 3: AI Job Description Generation (span 4) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-all hover:border-[#0D8A62] lg:col-span-4"
          >
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
              <Sparkles className="h-4 w-4" />
              AI Job Descriptions
            </span>
            <p className="mt-2 text-sm text-[#64746C]">
              Generate editable role overviews, responsibilities, and qualifications from recruiter
              inputs before publishing.
            </p>
            <div className="mt-4 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3 text-xs text-[#172B24]">
              <p className="font-semibold">Draft: Junior .NET Developer</p>
              <p className="mt-1 text-[#64746C]">
                Editable overview + extracted required &amp; preferred skills.
              </p>
            </div>
          </motion.div>

          {/* Card 4: Applicant Tracking System (span 4) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.4, delay: 0.14 }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-all hover:border-[#0D8A62] lg:col-span-4"
          >
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
              <Kanban className="h-4 w-4" />
              Applicant Tracking System
            </span>
            <p className="mt-2 text-sm text-[#64746C]">
              Kanban hiring pipeline, private recruiter notes, and append-only status history with
              candidate reapply support.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-medium">
              {['Applied', 'Under Review', 'Shortlisted', 'Interview'].map((stage) => (
                <span
                  key={stage}
                  className="rounded-lg border border-[#DDE7E1] bg-[#F5F8F6] px-2.5 py-1 text-[#172B24]"
                >
                  {stage}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Card 5: Interview Scheduling & Offer Management (span 4) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.4, delay: 0.18 }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-all hover:border-[#0D8A62] lg:col-span-4"
          >
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#075E46]">
                <Calendar className="h-4 w-4" />
                Interviews
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#075E46]">
                <Award className="h-4 w-4" />
                Offers
              </span>
            </div>
            <p className="mt-2 text-sm text-[#64746C]">
              Multi-round scheduling with conflict detection, private feedback, offer responses, and
              explicit recruiter hire confirmation.
            </p>
            <div className="mt-4 rounded-xl border border-[#DDE7E1] bg-[#E8F4EE]/60 p-3 text-xs text-[#075E46]">
              Round 2: Technical · Offer Accepted → Confirm Hire
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

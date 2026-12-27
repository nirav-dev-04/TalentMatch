import {
  BarChart3,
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
    <section id="features" className="scroll-mt-20 border-b border-[#DDE7E1] bg-[#F7F7F2] py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
              Platform Capabilities
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
              Every stage of hiring in one connected workspace
            </h2>
          </div>
          <span className="text-xs font-medium text-[#64746C]">
            All interface previews show illustrative sample data
          </span>
        </div>

        {/* Asymmetric 12-Column Enterprise Showcase */}
        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* 1. AI Resume Intelligence (Large Primary Panel - 7 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, ease: MOTION_EASE }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
                <FileText className="h-4 w-4" />
                AI Resume Intelligence
              </span>
              <span className="text-[11px] font-medium text-[#64746C]">Candidate Review</span>
            </div>
            <p className="mt-2 text-sm text-[#64746C]">
              Converts PDF resumes into structured skills, education, work experience, and project
              entries that candidates inspect and approve before saving.
            </p>
            <div className="mt-5 grid gap-3 rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#172720]">candidate_resume.pdf</p>
                <p className="text-[11px] text-[#64746C]">Parsed → Ready for Candidate Approval</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['C#', 'ASP.NET Core', 'PostgreSQL', 'React'].map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-[#E8F3ED] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* 2. Explainable Candidate Matching (5 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: 0.05, ease: MOTION_EASE }}
            className="rounded-2xl border border-[#102C24] bg-[#102C24] p-6 text-white lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#D2AF70]">
                <GitCompareArrows className="h-4 w-4" />
                Explainable Candidate Matching
              </span>
              <span className="text-[11px] text-slate-300">Illustrative</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Scores required skills, experience, projects, and preferred skills transparently.
            </p>
            <div className="mt-5 rounded-xl border border-white/10 bg-white/10 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-200">Compatibility Score</span>
                <span className="font-heading text-2xl font-extrabold text-[#D2AF70] tabular-nums">
                  <AnimatedCounter value={84} />%
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                Matched: C#, ASP.NET Core · Unconfirmed: Redis
              </p>
            </div>
          </motion.div>

          {/* 3. AI Job Description Generation (4 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: 0.08, ease: MOTION_EASE }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:col-span-4"
          >
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
              <Sparkles className="h-4 w-4" />
              AI Job Description Generation
            </span>
            <p className="mt-2 text-sm text-[#64746C]">
              Draft clear role overviews, responsibilities, and qualifications—fully editable by
              recruiters before publishing.
            </p>
            <div className="mt-4 rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-3 text-xs">
              <p className="font-semibold text-[#172720]">Job Editor · Draft Ready</p>
              <p className="mt-1 text-[#64746C]">Editable summary &amp; required skills list</p>
            </div>
          </motion.div>

          {/* 4. Applicant Tracking System (4 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: 0.12, ease: MOTION_EASE }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:col-span-4"
          >
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
              <Kanban className="h-4 w-4" />
              Applicant Tracking System
            </span>
            <p className="mt-2 text-sm text-[#64746C]">
              Structured Kanban hiring pipeline with stage transitions, private notes, and complete
              status history.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-medium">
              {['Applied', 'Under Review', 'Shortlisted', 'Offer'].map((stage) => (
                <span
                  key={stage}
                  className="rounded-lg border border-[#DDE7E1] bg-[#F7F7F2] px-2.5 py-1 text-[#172720]"
                >
                  {stage}
                </span>
              ))}
            </div>
          </motion.div>

          {/* 5. Interviews and Offers (4 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: 0.16, ease: MOTION_EASE }}
            className="rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:col-span-4"
          >
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
              <Calendar className="h-4 w-4" />
              Interviews and Offers
            </span>
            <p className="mt-2 text-sm text-[#64746C]">
              Multi-round scheduling with conflict detection, interviewer feedback, offer responses,
              and explicit hire confirmation.
            </p>
            <div className="mt-4 rounded-xl border border-[#DDE7E1] bg-[#E8F3ED]/60 p-3 text-xs font-medium text-[#075E46]">
              Technical Round · Offer Accepted → Confirm Hire
            </div>
          </motion.div>

          {/* 6. Recruitment Analytics (Full-width bottom bar - 12 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: 0.2, ease: MOTION_EASE }}
            className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-white p-6 lg:col-span-12 lg:grid-cols-12"
          >
            <div className="space-y-2 lg:col-span-5">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#075E46]">
                <BarChart3 className="h-4 w-4" />
                Recruitment Analytics
              </span>
              <p className="text-sm text-[#64746C]">
                Track historical hiring funnels, application trends over time, interview completion
                rates, offer acceptance, and job-wise performance using real database records.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
              {[
                { stage: 'Applied', pct: 100 },
                { stage: 'Shortlisted', pct: 48 },
                { stage: 'Interviewed', pct: 28 },
                { stage: 'Hired', pct: 14 },
              ].map((bar) => (
                <div key={bar.stage} className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-3">
                  <span className="block text-[11px] font-medium text-[#64746C]">
                    {bar.stage} (Sample)
                  </span>
                  <div className="mt-2 h-2 w-full rounded-full bg-white border border-[#DDE7E1]">
                    <div
                      className="h-full rounded-full bg-[#075E46]"
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

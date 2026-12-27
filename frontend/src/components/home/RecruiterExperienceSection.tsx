import { ArrowRight, Building2, CheckCircle2, Kanban, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';

const recruiterWorkflow = [
  'Register and configure your company profile',
  'Obtain platform verification before publishing',
  'Create, edit, and publish job openings',
  'Generate and refine job descriptions',
  'Review applicants and submitted resumes',
  'Run explainable candidate matching',
  'Move candidates across pipeline stages',
  'Schedule interviews and record feedback',
  'Issue offers and confirm hires',
  'Monitor recruitment funnel analytics',
];

export function RecruiterExperienceSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="recruiters" className="scroll-mt-20 border-b border-[#DDE7E1] bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1360px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Recruiter Narrative, 10-Step Workflow & Actions (Distinct from Candidate Section) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
          className="space-y-6 lg:col-span-6"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            For Employers &amp; Hiring Teams
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            Spend less time screening. Make more informed hiring decisions.
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            Equip your hiring team with structured applicant tracking, explainable compatibility
            evidence, and coordinated multi-round interview scheduling.
          </p>

          <ul className="grid gap-2.5 sm:grid-cols-2 text-sm text-[#172720]">
            {recruiterWorkflow.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16866A]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to="/recruiter/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#16866A]"
            >
              <Building2 className="h-4 w-4" />
              Create Recruiter Account
            </Link>
            <Link
              to="/recruiter/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#172720] transition-colors hover:border-[#075E46] hover:bg-[#E8F3ED]/60"
            >
              Recruiter Sign In
              <ArrowRight className="h-4 w-4 text-[#075E46]" />
            </Link>
          </div>
        </motion.div>

        {/* Right: Hiring Team Photography + Recruiter Workspace Previews */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
          className="space-y-4 lg:col-span-6"
        >
          <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2]">
            <img
              src="/images/landing/recruiter-team.jpg"
              alt="Diverse recruitment team collaborating around candidate reports in a sunlit office"
              loading="lazy"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#075E46]">
                  <Kanban className="h-3.5 w-3.5" />
                  Hiring Pipeline
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#64746C]">
                  Illustrative
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                <div className="rounded-lg bg-white p-2 border border-[#DDE7E1]">
                  <span className="block font-bold text-[#172720]">12</span>
                  <span className="text-[#64746C]">Applied</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-[#DDE7E1]">
                  <span className="block font-bold text-[#075E46]">5</span>
                  <span className="text-[#64746C]">Shortlisted</span>
                </div>
                <div className="rounded-lg bg-white p-2 border border-[#DDE7E1]">
                  <span className="block font-bold text-[#16866A]">3</span>
                  <span className="text-[#64746C]">Interview</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#075E46]">
                  <Users className="h-3.5 w-3.5" />
                  Interview &amp; Feedback
                </span>
                <span className="rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]">
                  Round 2
                </span>
              </div>
              <p className="text-xs font-medium text-[#172720]">
                Technical Evaluation · Conflict-checked schedule
              </p>
              <p className="text-[11px] text-[#64746C]">
                Private recruiter notes &amp; structured scorecards
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

import { ArrowRight, CheckCircle2, FileText, Sparkles, UserPlus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';

const candidateBenefits = [
  'Search verified job opportunities',
  'Upload and review resumes',
  'Receive explainable match insights',
  'Save jobs for later review',
  'Apply, withdraw, and reapply when eligible',
  'Track application progress in real time',
  'View upcoming interview schedules',
  'Respond to job offers directly',
];

export function CandidateExperienceSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="candidates" className="scroll-mt-20 border-b border-[#DDE7E1] bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1360px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Editorial Portrait + Candidate Product Previews */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
          className="space-y-4 lg:col-span-6"
        >
          <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2]">
            <img
              src="/images/landing/candidate-portrait.jpg"
              alt="Young software professional smiling in a bright contemporary studio"
              loading="lazy"
              className="aspect-[16/10] w-full object-cover object-top"
            />
          </div>

          {/* Two compact product previews side-by-side */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#075E46]">
                  <FileText className="h-3.5 w-3.5" />
                  Resume Profile
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#64746C]">
                  Illustrative
                </span>
              </div>
              <p className="text-xs text-[#172720] font-medium">
                Approved Skills &amp; Project Evidence
              </p>
              <div className="flex flex-wrap gap-1">
                {['C#', 'ASP.NET Core', 'SQL', 'React'].map((s) => (
                  <span
                    key={s}
                    className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#075E46] border border-[#DDE7E1]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#075E46]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Status Timeline
                </span>
                <span className="rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold text-[#075E46]">
                  Shortlisted
                </span>
              </div>
              <div className="space-y-1 text-[11px] text-[#64746C]">
                <p className="text-[#172720] font-medium">Applied → Under Review → Shortlisted</p>
                <p>Full status history preserved on every role</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right: Candidate Narrative, Benefits & Actions */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
          className="space-y-6 lg:col-span-6"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            For Candidates
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            Your next career move starts here.
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            Build a structured profile from your resume, see exactly why a role fits your skills,
            and follow every application milestone without black-box silence.
          </p>

          <ul className="grid gap-2.5 sm:grid-cols-2 text-sm text-[#172720]">
            {candidateBenefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16866A]" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to="/candidate/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#16866A]"
            >
              <UserPlus className="h-4 w-4" />
              Create Candidate Account
            </Link>
            <Link
              to="/candidate/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#172720] transition-colors hover:border-[#075E46] hover:bg-[#E8F3ED]/60"
            >
              Candidate Sign In
              <ArrowRight className="h-4 w-4 text-[#075E46]" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

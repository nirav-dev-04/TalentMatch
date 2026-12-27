import { ArrowRight, CheckCircle2, Search, UserPlus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';
import { AnimatedCounter } from '../motion/AnimatedCounter';

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="border-b border-[#DDE7E1] bg-[#F7F7F2] py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-[1360px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
        {/* Left Column: Editorial Headline, Value Proposition & Candidate Actions */}
        <div className="space-y-6 lg:col-span-6">
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.page, ease: MOTION_EASE }}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#075E46]"
          >
            Recruitment Marketplace &amp; Applicant Tracking
          </motion.p>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.05, ease: MOTION_EASE }}
            className="font-heading text-4xl font-extrabold leading-[1.06] tracking-tight text-[#172720] sm:text-5xl lg:text-[58px]"
          >
            Find the right opportunity.{' '}
            <span className="text-[#075E46]">Build the right team.</span>
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.1, ease: MOTION_EASE }}
            className="max-w-xl text-base leading-relaxed text-[#64746C] sm:text-lg"
          >
            Discover verified job opportunities, understand how your skills match a role, and
            manage every step of recruitment in one connected platform.
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.16, ease: MOTION_EASE }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#16866A] active:scale-[0.99]"
            >
              <Search className="h-4 w-4" />
              Explore Jobs
            </Link>
            <Link
              to="/candidate/register"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#172720] transition-colors hover:border-[#075E46] hover:bg-[#E8F3ED]/60 active:scale-[0.99]"
            >
              <UserPlus className="h-4 w-4 text-[#075E46]" />
              Create Candidate Account
            </Link>
          </motion.div>

          {/* Subtle Editorial Trust Line */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.22, ease: MOTION_EASE }}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#DDE7E1] pt-5 text-xs font-medium text-[#64746C]"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16866A]" />
              Verified company postings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16866A]" />
              Explainable skill matching
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16866A]" />
              Human-controlled decisions
            </span>
          </motion.div>
        </div>

        {/* Right Column: Structured Editorial Mosaic (2 Photographs + 1 Product Match Preview) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATIONS.hero, delay: 0.12, ease: MOTION_EASE }}
          className="lg:col-span-6"
        >
          <div className="grid grid-cols-12 gap-4">
            {/* Primary Career Photography (Top Full Width) */}
            <div className="col-span-12 overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white">
              <img
                src="/images/landing/hero-career.jpg"
                alt="Hiring team welcoming a candidate with a handshake across a bright studio table"
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover object-center"
              />
            </div>

            {/* Secondary Interview Portrait (Bottom Left 5 cols) */}
            <div className="col-span-12 sm:col-span-5 overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white">
              <img
                src="/images/landing/hero-interview.jpg"
                alt="Focused one-on-one candidate interview conversation in a modern office"
                className="aspect-[4/3] sm:aspect-auto sm:h-full w-full object-cover object-top"
              />
            </div>

            {/* Integrated TalentMatch Product Preview (Bottom Right 7 cols) */}
            <div className="col-span-12 sm:col-span-7 flex flex-col justify-between rounded-2xl border border-[#DDE7E1] bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                    Illustrative Match Preview
                  </span>
                  <h2 className="mt-0.5 font-heading text-base font-bold text-[#172720]">
                    Full-Stack Developer
                  </h2>
                </div>
                <span className="rounded-lg bg-[#E8F3ED] px-2.5 py-1 font-heading text-lg font-extrabold text-[#075E46] tabular-nums">
                  <AnimatedCounter value={86} />%
                </span>
              </div>

              <div className="my-3 space-y-2 border-y border-[#DDE7E1] py-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#64746C]">Required Skills</span>
                  <span className="font-semibold text-[#075E46]">4 of 5 matched</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['TypeScript', 'React', 'PostgreSQL', 'REST API'].map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-[#E8F3ED] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                    >
                      {skill}
                    </span>
                  ))}
                  <span className="rounded-md border border-[#DDE7E1] bg-[#F7F7F2] px-2 py-0.5 text-[11px] font-medium text-[#64746C]">
                    Docker (Unconfirmed)
                  </span>
                </div>
              </div>

              <Link
                to="/jobs"
                className="inline-flex items-center justify-between text-xs font-semibold text-[#075E46] hover:text-[#16866A]"
              >
                <span>Browse verified openings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

import { CheckCircle2, Search, UserPlus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';
import { TalentMatchProductAnimation } from './animations/TalentMatchProductAnimation';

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

        {/* Right Column: Coordinated TalentMatch Animated Product Showcase */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATIONS.hero, delay: 0.1, ease: MOTION_EASE }}
          className="lg:col-span-6"
        >
          <TalentMatchProductAnimation />
        </motion.div>
      </div>
    </section>
  );
}

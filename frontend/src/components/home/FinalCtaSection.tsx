import { Search, UserPlus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';

export function FinalCtaSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
          className="grid items-center overflow-hidden rounded-3xl border border-[#DDE7E1] bg-[#102C24] text-white lg:grid-cols-12"
        >
          <div className="space-y-5 p-8 sm:p-12 lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D2AF70]">
              Take the Next Step
            </p>
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Your next opportunity is worth discovering.
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-[#E8F3ED]/90">
              Explore verified openings across engineering and product teams, or create your
              candidate account to see how your skills align.
            </p>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#075E46] transition-colors hover:bg-[#E8F3ED]"
              >
                <Search className="h-4 w-4" />
                Explore Jobs
              </Link>
              <Link
                to="/candidate/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <UserPlus className="h-4 w-4 text-[#D2AF70]" />
                Create Candidate Account
              </Link>
            </div>
          </div>

          <div className="h-64 lg:col-span-5 lg:h-full">
            <img
              src="/images/landing/cta-horizon.jpg"
              alt="Sunlit modern office desk by tall windows with indoor plants"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

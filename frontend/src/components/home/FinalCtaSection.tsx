import { ArrowRight, Search } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';

export function FinalCtaSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.45 }}
        className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#075E46] px-6 py-14 text-center text-white sm:px-12 sm:py-20"
      >
        <div className="mx-auto max-w-2xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D2AF70]">
            Ready to Get Started
          </p>
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            The right opportunity changes everything.
          </h2>
          <p className="text-base text-[#E8F4EE]">
            Explore verified open roles as a candidate or register your company to manage jobs,
            matching, and interviews in one place.
          </p>
          <div className="flex flex-wrap justify-center gap-3.5 pt-2">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#075E46] transition-all hover:bg-[#E8F4EE] active:scale-[0.98]"
            >
              <Search className="h-4 w-4" />
              Explore Jobs
            </Link>
            <Link
              to="/recruiter/register"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-[#102C24] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62] active:scale-[0.98]"
            >
              Start Hiring
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

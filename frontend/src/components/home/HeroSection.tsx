import { ArrowRight, CheckCircle2, Cpu, FileSearch, Lock, Search, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';
import { AnimatedCounter } from '../motion/AnimatedCounter';

const heroPillars = [
  {
    icon: Cpu,
    title: 'Groq Structured Parsing',
    detail: 'Extracts skills & projects with candidate review',
  },
  {
    icon: ShieldCheck,
    title: 'Deterministic C# Scoring',
    detail: 'Explainable criteria, never a black box',
  },
  {
    icon: Lock,
    title: 'Private Resume Vault',
    detail: 'Contact details redacted before AI extraction',
  },
];

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-[#DDE7E1] bg-gradient-to-b from-white via-[#F5F8F6] to-[#F5F8F6] py-12 sm:py-16 lg:py-20">
      <div className="pointer-events-none absolute -right-28 -top-28 h-[420px] w-[420px] rounded-full bg-[#E8F4EE] opacity-75 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Column: Editorial Messaging & Action Hierarchy */}
        <div className="space-y-6 lg:col-span-6">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.page, ease: MOTION_EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-[#DDE7E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#075E46] shadow-2xs"
          >
            <span className="h-2 w-2 rounded-full bg-[#0D8A62]" aria-hidden="true" />
            <span>AI-Powered Recruitment &amp; Applicant Tracking</span>
          </motion.div>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.06, ease: MOTION_EASE }}
            className="font-heading text-4xl font-extrabold leading-[1.06] tracking-tight text-[#172B24] sm:text-5xl lg:text-[58px]"
          >
            Great talent meets{' '}
            <span className="text-[#075E46]">greater opportunities.</span>
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.12, ease: MOTION_EASE }}
            className="max-w-xl text-base leading-relaxed text-[#64746C] sm:text-lg"
          >
            Connect with verified companies, parse resumes into structured profiles, and run
            transparent, deterministic candidate-job matching from application to offer.
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.18, ease: MOTION_EASE }}
            className="flex flex-wrap items-center gap-3.5 pt-1"
          >
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62] active:scale-[0.98]"
            >
              <Search className="h-4 w-4" />
              Find a Job
            </Link>
            <Link
              to="/recruiter/register"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#172B24] transition-all hover:border-[#075E46] hover:bg-[#E8F4EE]/50 active:scale-[0.98]"
            >
              Start Hiring
              <ArrowRight className="h-4 w-4 text-[#075E46]" />
            </Link>
          </motion.div>

          {/* Architectural 3-Pillar Capability Strip */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.section, delay: 0.24, ease: MOTION_EASE }}
            className="grid gap-3 border-t border-[#DDE7E1] pt-6 sm:grid-cols-3"
          >
            {heroPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#172B24]">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#075E46]" />
                    <span>{pillar.title}</span>
                  </div>
                  <p className="text-xs leading-snug text-[#64746C]">{pillar.detail}</p>
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* Right Column: Clean Editorial Frame + Anchored Intelligence Dock */}
        <div className="relative lg:col-span-6">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: MOTION_EASE }}
            className="relative mx-auto max-w-xl"
          >
            {/* Architectural offset backdrop */}
            <div className="absolute -bottom-3 -right-3 h-full w-full rounded-2xl border border-[#DDE7E1] bg-[#E8F4EE]" />

            {/* Clean main photograph without overlapping stickers */}
            <div className="relative overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
              <img
                src="/images/hero-collaboration.jpg"
                alt="Software engineer and hiring lead collaborating in a sunlit modern office"
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover"
              />

              {/* Unified Bottom Intelligence Dock */}
              <div className="border-t border-[#DDE7E1] bg-white/95 px-5 py-4 backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075E46]">
                        <FileSearch className="h-3.5 w-3.5" />
                        AI Resume Parse
                      </span>
                      <span className="rounded bg-[#F5F8F6] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#64746C] border border-[#DDE7E1]">
                        Illustrative
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['C#', 'ASP.NET Core', 'PostgreSQL', 'React'].map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-[#E8F4EE] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2">
                    <div className="text-right">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#64746C]">
                        Compatibility
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0D8A62]">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified Fit
                      </span>
                    </div>
                    <span className="font-heading text-2xl font-extrabold text-[#075E46] tabular-nums">
                      <AnimatedCounter value={88} />%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

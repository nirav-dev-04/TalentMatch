import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileSearch, Search, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: normX * 14, y: normY * 14 });
  };

  const resetParallax = () => setParallax({ x: 0, y: 0 });

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={resetParallax}
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F5F8F6] to-[#F5F8F6] py-14 sm:py-20 lg:py-24"
    >
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#E8F4EE] opacity-80 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column (~48% -> 6 cols) */}
        <div className="space-y-6 lg:col-span-6">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#DDE7E1] bg-[#E8F4EE] px-3.5 py-1.5 text-xs font-semibold text-[#075E46]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0D8A62]" />
            <span>AI-Powered Recruitment &amp; Applicant Tracking</span>
          </motion.div>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="font-heading text-4xl font-extrabold leading-[1.08] tracking-tight text-[#172B24] sm:text-5xl lg:text-[62px]"
          >
            Great talent meets greater opportunities.
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="max-w-xl text-base leading-relaxed text-[#64746C] sm:text-lg"
          >
            Connect with the right opportunities, discover relevant candidates, and simplify
            recruitment through AI-powered insights and an intelligent hiring platform.
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62] active:scale-[0.98]"
            >
              <Search className="h-4 w-4" />
              Find a Job
            </Link>
            <Link
              to="/register?role=recruiter"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#172B24] transition-all hover:border-[#075E46] hover:bg-[#E8F4EE]/50 active:scale-[0.98]"
            >
              Start Hiring
              <ArrowRight className="h-4 w-4 text-[#075E46]" />
            </Link>
          </motion.div>
        </div>

        {/* Right Column (~52% -> 6 cols) */}
        <div className="relative lg:col-span-6">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative mx-auto max-w-xl"
          >
            {/* Soft mint backing frame */}
            <div className="absolute -bottom-4 -right-4 h-full w-full rounded-3xl bg-[#E8F4EE] border border-[#DDE7E1]" />

            {/* Main hero photograph */}
            <div className="relative overflow-hidden rounded-3xl border border-[#DDE7E1] bg-white shadow-sm">
              <img
                src="/images/hero-collaboration.jpg"
                alt="Software engineer and hiring lead collaborating in a sunlit modern office"
                fetchPriority="high"
                className="aspect-[16/11] w-full object-cover"
              />
            </div>

            {/* Layered secondary photograph */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : { x: parallax.x * -0.4, y: parallax.y * -0.4 }
              }
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              className="hidden sm:block absolute -bottom-8 -left-6 w-44 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md"
            >
              <img
                src="/images/interview-session.jpg"
                alt="Recruitment interview conversation in a modern meeting room"
                className="aspect-[4/3] w-full object-cover"
              />
            </motion.div>

            {/* Floating Illustrative AI Resume Analysis Preview */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: parallax.x * 0.6,
                      y: [parallax.y * 0.6, parallax.y * 0.6 - 6, parallax.y * 0.6],
                    }
              }
              transition={{
                y: { repeat: Infinity, duration: 5, ease: 'easeInOut' },
                x: { type: 'spring', stiffness: 120, damping: 20 },
              }}
              className="mt-4 sm:mt-0 sm:absolute sm:-left-8 sm:top-6 w-full sm:w-64 rounded-2xl border border-[#DDE7E1] bg-white p-3.5 shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075E46]">
                  <FileSearch className="h-3.5 w-3.5" />
                  AI Resume Parse
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-[#64746C]">
                  Illustrative
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {['C#', 'ASP.NET Core', 'PostgreSQL', 'React'].map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-[#E8F4EE] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* Floating Illustrative Compatibility Score Card */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: parallax.x * -0.5,
                      y: [parallax.y * -0.5, parallax.y * -0.5 + 6, parallax.y * -0.5],
                    }
              }
              transition={{
                y: { repeat: Infinity, duration: 5.5, ease: 'easeInOut' },
                x: { type: 'spring', stiffness: 120, damping: 20 },
              }}
              className="mt-3 sm:mt-0 sm:absolute sm:-bottom-6 sm:right-6 w-full sm:w-60 rounded-2xl border border-[#DDE7E1] bg-white p-3.5 shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#172B24]">Compatibility Score</span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-[#64746C]">
                  Illustrative
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-heading text-2xl font-extrabold text-[#075E46]">88%</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0D8A62]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Skills &amp; Projects Verified
                </span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

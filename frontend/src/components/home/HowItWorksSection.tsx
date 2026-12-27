import {
  Award,
  CalendarCheck2,
  GitCompareArrows,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';

const journeyStages = [
  {
    step: '01',
    icon: UserCheck,
    title: 'Create and review candidate profile',
    desc: 'Build your profile manually or upload a PDF resume and approve extracted details.',
  },
  {
    step: '02',
    icon: Search,
    title: 'Discover suitable opportunities',
    desc: 'Filter verified company openings by skills, location, work mode, and job type.',
  },
  {
    step: '03',
    icon: Send,
    title: 'Submit an application',
    desc: 'Apply with a chosen resume version and track every status change in one timeline.',
  },
  {
    step: '04',
    icon: GitCompareArrows,
    title: 'Review explainable compatibility',
    desc: 'Inspect matched skills, unconfirmed requirements, and project evidence scores.',
  },
  {
    step: '05',
    icon: CalendarCheck2,
    title: 'Participate in interviews',
    desc: 'Join scheduled online, phone, or on-site interview rounds with clear details.',
  },
  {
    step: '06',
    icon: Award,
    title: 'Receive and respond to an offer',
    desc: 'Review offer terms and accept or decline directly before final hire confirmation.',
  },
];

export function HowItWorksSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="scroll-mt-20 border-b border-[#DDE7E1] bg-[#F7F7F2] py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
              End-to-End Journey
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
              How TalentMatch works
            </h2>
            <p className="mt-3 text-base text-[#64746C]">
              A transparent six-stage recruitment lifecycle connecting candidates and hiring teams.
            </p>
          </div>
          <p className="text-xs text-[#64746C]">
            Progression through interviews and offers depends on recruiter review at each stage.
          </p>
        </div>

        {/* Desktop horizontal flow / Mobile vertical timeline */}
        <div className="relative mt-12">
          {/* Desktop progressive connecting line */}
          <motion.div
            initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.7, ease: MOTION_EASE }}
            style={{ transformOrigin: 'left center' }}
            className="pointer-events-none absolute left-6 right-6 top-6 hidden h-0.5 bg-[#075E46]/30 lg:block"
          />

          {/* Mobile vertical connecting line */}
          <div className="pointer-events-none absolute bottom-6 left-6 top-6 w-0.5 bg-[#DDE7E1] lg:hidden" />

          <div className="grid gap-8 lg:grid-cols-6 lg:gap-5">
            {journeyStages.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <motion.div
                  key={stage.step}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{
                    duration: MOTION_DURATIONS.section,
                    delay: idx * 0.06,
                    ease: MOTION_EASE,
                  }}
                  className="relative flex items-start gap-4 lg:flex-col lg:gap-3"
                >
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#075E46]/25 bg-white text-[#075E46]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#16866A]">
                      Stage {stage.step}
                    </span>
                    <h3 className="font-heading text-sm font-bold leading-snug text-[#172720]">
                      {stage.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#64746C]">{stage.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

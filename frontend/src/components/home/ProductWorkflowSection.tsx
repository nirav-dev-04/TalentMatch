import { CalendarCheck2, FileSearch, GitCompareArrows, Search, Send } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';

const workflowSteps = [
  {
    step: '01',
    icon: FileSearch,
    title: 'Upload and analyze a resume',
    description:
      'Candidates upload a text-readable PDF resume. TalentMatch extracts skills, education, experience, and projects into a structured draft for candidate review.',
    previewTitle: 'Extracted Profile Draft',
    previewItems: ['C# & ASP.NET Core', 'PostgreSQL', 'B.Tech Computer Engineering'],
    badge: 'Candidate Reviewed',
  },
  {
    step: '02',
    icon: Search,
    title: 'Discover relevant opportunities',
    description:
      'Filter verified company openings by title, skills, location, work mode, and employment type—without unverified or closed listings.',
    previewTitle: 'Verified Job Filter',
    previewItems: ['Remote & Hybrid Roles', 'Skill-Tag Matching', 'Verified Employers Only'],
    badge: 'Live Discovery',
  },
  {
    step: '03',
    icon: Send,
    title: 'Apply and track application progress',
    description:
      'Submit with a chosen resume version and follow every transition—Applied, Under Review, Shortlisted, Interview, or Offer—in one timeline.',
    previewTitle: 'Application Status Log',
    previewItems: ['Applied → Under Review', 'Under Review → Shortlisted', 'Withdraw & Reapply Eligible'],
    badge: 'Full History',
  },
  {
    step: '04',
    icon: GitCompareArrows,
    title: 'Review candidate compatibility',
    description:
      'Compare required skills (60%), experience (15%), project evidence (15%), and preferred skills (10%) with clear matched and unconfirmed indicators.',
    previewTitle: 'Deterministic Breakdown',
    previewItems: ['Matched: React, TypeScript', 'Unconfirmed: Docker', 'Advisory Only'],
    badge: 'Explainable Fit',
  },
  {
    step: '05',
    icon: CalendarCheck2,
    title: 'Schedule interviews and manage offers',
    description:
      'Coordinate multi-round online or on-site interviews with conflict detection, record feedback, issue offers, and confirm hires explicitly.',
    previewTitle: 'Interview & Offer Flow',
    previewItems: ['Round 2: Technical', 'Conflict-Checked Slot', 'Offer Accepted → Confirm Hire'],
    badge: 'Coordinated',
  },
];

export function ProductWorkflowSection() {
  const { prefersReducedMotion } = useMotionPreferences();

  return (
    <section className="border-b border-[#DDE7E1] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            Product Workflow
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            From resume upload to confirmed hire
          </h2>
          <p className="text-base text-[#64746C]">
            Every step connects candidate preparation with recruiter evaluation in a single,
            transparent workflow.
          </p>
        </div>

        <div className="space-y-6">
          {workflowSteps.map((item, idx) => {
            const Icon = item.icon;
            const isReversed = idx % 2 === 1;

            return (
              <motion.div
                key={item.step}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
                className="grid items-center gap-6 rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-6 lg:grid-cols-12 lg:p-8"
              >
                <div className={`space-y-3 lg:col-span-7 ${isReversed ? 'lg:order-2' : ''}`}>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#075E46]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8F3ED] text-[#075E46]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>Step {item.step}</span>
                  </div>
                  <h3 className="font-heading text-xl font-bold text-[#172720]">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-[#64746C]">{item.description}</p>
                </div>

                <div className={`lg:col-span-5 ${isReversed ? 'lg:order-1' : ''}`}>
                  <div className="rounded-xl border border-[#DDE7E1] bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-[#DDE7E1] pb-2.5">
                      <span className="font-heading text-xs font-bold text-[#172720]">
                        {item.previewTitle}
                      </span>
                      <span className="rounded-full bg-[#E8F3ED] px-2.5 py-0.5 text-[10px] font-semibold text-[#075E46]">
                        {item.badge}
                      </span>
                    </div>
                    <ul className="space-y-1.5">
                      {item.previewItems.map((line) => (
                        <li
                          key={line}
                          className="rounded-lg border border-[#DDE7E1] bg-[#F7F7F2] px-3 py-1.5 text-xs font-medium text-[#172720]"
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

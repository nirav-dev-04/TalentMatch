import { Fragment } from 'react';
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  FileSearch,
  FileUp,
  GitCompareArrows,
  History,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { MOTION_EASE } from '../../lib/motionVariants';
import { AnimatedWorkflowConnector } from './animations/AnimatedWorkflowConnector';
import { useBlockSequence } from './animations/useBlockSequence';

interface WorkflowStep {
  step: string;
  icon: typeof FileSearch;
  title: string;
  description: string;
  previewTitle: string;
  badge: string;
}

const workflowSteps: WorkflowStep[] = [
  {
    step: '01',
    icon: FileSearch,
    title: 'Upload and analyze a resume',
    description:
      'Candidates upload a text-readable PDF resume. TalentMatch extracts skills, education, experience, and projects into a structured draft for candidate review.',
    previewTitle: 'Extracted Profile Draft',
    badge: 'Candidate Reviewed',
  },
  {
    step: '02',
    icon: Search,
    title: 'Discover relevant opportunities',
    description:
      'Filter verified company openings by title, skills, location, work mode, and employment type—without unverified or closed listings.',
    previewTitle: 'Verified Job Filter',
    badge: 'Live Discovery',
  },
  {
    step: '03',
    icon: Send,
    title: 'Apply and track application progress',
    description:
      'Submit with a chosen resume version and follow every transition—Applied, Under Review, Shortlisted, Interview, or Offer—in one timeline.',
    previewTitle: 'Application Status Log',
    badge: 'Full History',
  },
  {
    step: '04',
    icon: GitCompareArrows,
    title: 'Review candidate compatibility',
    description:
      'Compare required skills (60%), experience (15%), project evidence (15%), and preferred skills (10%) with clear matched and unconfirmed indicators.',
    previewTitle: 'Deterministic Breakdown',
    badge: 'Explainable Fit',
  },
  {
    step: '05',
    icon: CalendarCheck2,
    title: 'Schedule interviews and manage offers',
    description:
      'Coordinate multi-round online or on-site interviews with conflict detection, record feedback, issue offers, and confirm hires explicitly.',
    previewTitle: 'Interview & Offer Flow',
    badge: 'Coordinated',
  },
];

function WorkflowStepPreview({ stepIndex, step, prefersReducedMotion }: { stepIndex: number; step: number; prefersReducedMotion: boolean }) {
  const s = prefersReducedMotion ? 5 : step;

  if (stepIndex === 0) {
    const items = ['C# & ASP.NET Core', 'PostgreSQL', 'B.Tech Computer Engineering'];
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[#DDE7E1] bg-[#F7F7F2] px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#172720]">
            <FileUp className={`h-3.5 w-3.5 transition-colors ${s >= 1 ? 'text-[#075E46]' : 'text-[#64746C]'}`} />
            candidate-resume.pdf
          </span>
          <span className="text-[10px] font-semibold text-[#075E46]">
            {s >= 4 ? 'Parsed' : s >= 1 ? 'Scanning...' : 'Ready'}
          </span>
        </div>

        {/* Scanning progress bar */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#E8F3ED]">
          <motion.div
            className="h-full rounded-full bg-[#14966D]"
            initial={false}
            animate={{ width: s === 0 ? '15%' : s >= 4 ? '100%' : `${25 + s * 20}%` }}
            transition={{ duration: 0.35, ease: MOTION_EASE }}
          />
        </div>

        <ul className="space-y-1.5">
          {items.map((line, i) => {
            const active = s >= i + 1;
            return (
              <motion.li
                key={line}
                animate={{
                  backgroundColor: active ? '#E8F3ED' : '#F7F7F2',
                  borderColor: active ? '#14966D' : '#DDE7E1',
                }}
                transition={{ duration: 0.25 }}
                className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium text-[#172720]"
              >
                <span>{line}</span>
                <motion.span
                  animate={{ opacity: active ? 1 : 0.25, scale: active ? 1 : 0.85 }}
                  transition={{ duration: 0.2 }}
                  className="text-[#075E46]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </motion.span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (stepIndex === 1) {
    const queryText = s === 0 ? '' : s === 1 ? 'Full-' : 'Full-Stack';
    const filters = ['Remote & Hybrid Roles', 'Skill-Tag Matching', 'Verified Employers Only'];
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-[#F7F7F2] px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-[#172720]">
            <Search className="h-3.5 w-3.5 text-[#075E46]" />
            <span className="font-mono text-[11px]">
              {queryText || <span className="text-[#64746C]">Search role or skill...</span>}
              {s >= 1 && s < 4 && (
                <motion.span
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.7, repeat: Infinity }}
                  className="ml-0.5 inline-block h-3 w-0.5 bg-[#075E46] align-middle"
                />
              )}
            </span>
          </div>
          {s >= 4 && (
            <span className="rounded bg-[#E8F3ED] px-1.5 py-0.5 text-[10px] font-semibold text-[#075E46]">
              Verified Open Roles
            </span>
          )}
        </div>

        <ul className="space-y-1.5">
          {filters.map((line, i) => {
            const active = s >= i + 2;
            return (
              <motion.li
                key={line}
                animate={{
                  backgroundColor: active ? '#E8F3ED' : '#F7F7F2',
                  borderColor: active ? '#14966D' : '#DDE7E1',
                }}
                transition={{ duration: 0.25 }}
                className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium text-[#172720]"
              >
                <span>{line}</span>
                <span className={`text-[10px] font-semibold ${active ? 'text-[#075E46]' : 'text-[#64746C]'}`}>
                  {active ? 'Active' : 'Filter'}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (stepIndex === 2) {
    const rows = [
      { label: 'Applied → Under Review', tag: 'Logged' },
      { label: 'Under Review → Shortlisted', tag: 'Preserved History' },
      { label: 'Withdraw & Reapply Eligible', tag: 'Candidate Control' },
    ];
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-[#64746C]">
          <span className="inline-flex items-center gap-1 font-medium text-[#075E46]">
            <History className="h-3.5 w-3.5" />
            Immutable Audit Timeline
          </span>
          <span>{s >= 4 ? '3 events' : 'Tracking'}</span>
        </div>
        <ul className="space-y-1.5">
          {rows.map((row, i) => {
            const active = s >= i + 1;
            return (
              <motion.li
                key={row.label}
                animate={{
                  backgroundColor: active ? '#E8F3ED' : '#F7F7F2',
                  borderColor: active ? '#14966D' : '#DDE7E1',
                }}
                transition={{ duration: 0.25 }}
                className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium text-[#172720]"
              >
                <span className="flex items-center gap-1.5">
                  <Check className={`h-3.5 w-3.5 ${active ? 'text-[#075E46]' : 'text-[#9CA3AF]'}`} />
                  {row.label}
                </span>
                <span className="text-[10px] font-semibold text-[#075E46]">
                  {active ? row.tag : ''}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (stepIndex === 3) {
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-semibold">
          {[
            { label: 'Skills', w: '60%' },
            { label: 'Exp', w: '15%' },
            { label: 'Projects', w: '15%' },
            { label: 'Pref', w: '10%' },
          ].map((item, i) => {
            const active = s >= i + 1;
            return (
              <div
                key={item.label}
                className={`rounded-md border px-1.5 py-1 transition-colors ${
                  active ? 'border-[#14966D] bg-[#E8F3ED] text-[#075E46]' : 'border-[#DDE7E1] bg-[#F7F7F2] text-[#64746C]'
                }`}
              >
                <div>{item.w}</div>
                <div className="font-normal">{item.label}</div>
              </div>
            );
          })}
        </div>
        <ul className="space-y-1.5">
          <li className={`flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            s >= 2 ? 'border-[#14966D] bg-[#E8F3ED] text-[#172720]' : 'border-[#DDE7E1] bg-[#F7F7F2] text-[#172720]'
          }`}>
            <span>Matched: React, TypeScript</span>
            <CheckCircle2 className={`h-3.5 w-3.5 ${s >= 2 ? 'text-[#075E46]' : 'text-[#9CA3AF]'}`} />
          </li>
          <li className={`flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            s >= 3 ? 'border-[#D97706]/50 bg-[#FEF3C7]/40 text-[#92400E]' : 'border-[#DDE7E1] bg-[#F7F7F2] text-[#64746C]'
          }`}>
            <span>Unconfirmed: Docker</span>
            <span className="text-[10px] font-semibold">Gap Flagged</span>
          </li>
          <li className="flex items-center justify-between rounded-lg border border-[#DDE7E1] bg-[#F7F7F2] px-3 py-1.5 text-xs font-medium text-[#172720]">
            <span>Project Evidence Verified</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#075E46]">
              <Sparkles className="h-3 w-3" />
              Advisory Only
            </span>
          </li>
        </ul>
      </div>
    );
  }

  // Step 05
  const events = [
    { label: 'Round 2: Technical', status: 'Calendar Slot' },
    { label: 'Conflict-Checked Slot', status: 'Interview Confirmed' },
    { label: 'Offer Accepted → Confirm Hire', status: 'Explicit Hire Confirmation' },
  ];
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-[#64746C]">
        <span className="inline-flex items-center gap-1 font-medium text-[#075E46]">
          <Clock className="h-3.5 w-3.5" />
          Schedule &amp; Offer Lock
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#075E46]">
          <ShieldCheck className="h-3 w-3" />
          Conflict-Free
        </span>
      </div>
      <ul className="space-y-1.5">
        {events.map((ev, i) => {
          const active = s >= i + 1;
          return (
            <motion.li
              key={ev.label}
              animate={{
                backgroundColor: active ? '#E8F3ED' : '#F7F7F2',
                borderColor: active ? '#14966D' : '#DDE7E1',
              }}
              transition={{ duration: 0.25 }}
              className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium text-[#172720]"
            >
              <span>{ev.label}</span>
              <span className={`text-[10px] font-semibold ${active ? 'text-[#075E46]' : 'text-[#64746C]'}`}>
                {active ? ev.status : 'Pending'}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

function WorkflowStepBlock({ item, idx }: { item: WorkflowStep; idx: number }) {
  const { containerRef, step, isEngaged, prefersReducedMotion, bindProps } = useBlockSequence(5, 300);
  const Icon = item.icon;
  const isReversed = idx % 2 === 1;

  return (
    <motion.div
      ref={containerRef}
      {...bindProps}
      tabIndex={0}
      aria-label={`Step ${item.step}: ${item.title}`}
      animate={{
        borderColor: isEngaged ? '#14966D' : '#DDE7E1',
      }}
      transition={{ duration: 0.25, ease: MOTION_EASE }}
      className="grid items-center gap-6 rounded-2xl border bg-[#F7F7F2] p-6 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-[#075E46] lg:grid-cols-12 lg:p-8"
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
        <motion.div
          animate={{ y: !prefersReducedMotion && isEngaged ? -2 : 0 }}
          transition={{ duration: 0.3, ease: MOTION_EASE }}
          className="space-y-3 rounded-xl border border-[#DDE7E1] bg-white p-4 shadow-[0_6px_20px_-10px_rgba(16,44,36,0.1)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#DDE7E1] pb-2.5">
            <span className="font-heading text-xs font-bold text-[#172720]">
              {item.previewTitle}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                step >= 4 || prefersReducedMotion
                  ? 'bg-[#075E46] text-white'
                  : 'bg-[#E8F3ED] text-[#075E46]'
              }`}
            >
              {item.badge}
            </span>
          </div>

          <WorkflowStepPreview
            stepIndex={idx}
            step={step}
            prefersReducedMotion={prefersReducedMotion}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

export function ProductWorkflowSection() {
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

        <div className="space-y-1">
          {workflowSteps.map((item, idx) => (
            <Fragment key={item.step}>
              <WorkflowStepBlock item={item} idx={idx} />
              {idx < workflowSteps.length - 1 && <AnimatedWorkflowConnector />}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

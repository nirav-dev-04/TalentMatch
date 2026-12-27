import { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Scale } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from '../../lib/motionVariants';
import { AnimatedCounter } from '../motion/AnimatedCounter';

interface RolePreset {
  id: string;
  label: string;
  roleTitle: string;
  overall: number;
  breakdown: { label: string; score: number }[];
  matchedSkills: string[];
  unconfirmedSkills: string[];
}

const rolePresets: RolePreset[] = [
  {
    id: 'dotnet',
    label: 'Backend Engineer',
    roleTitle: 'Junior ASP.NET Core Developer',
    overall: 84,
    breakdown: [
      { label: 'Required Skills (60%)', score: 90 },
      { label: 'Relevant Experience (15%)', score: 80 },
      { label: 'Project & Work Evidence (15%)', score: 85 },
      { label: 'Preferred Skills (10%)', score: 65 },
    ],
    matchedSkills: ['C#', 'ASP.NET Core', 'PostgreSQL', 'REST API'],
    unconfirmedSkills: ['Redis', 'Docker'],
  },
  {
    id: 'react',
    label: 'Frontend Engineer',
    roleTitle: 'Frontend TypeScript Engineer',
    overall: 91,
    breakdown: [
      { label: 'Required Skills (60%)', score: 95 },
      { label: 'Relevant Experience (15%)', score: 88 },
      { label: 'Project & Work Evidence (15%)', score: 90 },
      { label: 'Preferred Skills (10%)', score: 80 },
    ],
    matchedSkills: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query'],
    unconfirmedSkills: ['Playwright'],
  },
  {
    id: 'fullstack',
    label: 'Full-Stack Developer',
    roleTitle: 'Full-Stack Software Engineer',
    overall: 78,
    breakdown: [
      { label: 'Required Skills (60%)', score: 82 },
      { label: 'Relevant Experience (15%)', score: 75 },
      { label: 'Project & Work Evidence (15%)', score: 80 },
      { label: 'Preferred Skills (10%)', score: 60 },
    ],
    matchedSkills: ['C#', 'React', 'SQL', 'Git'],
    unconfirmedSkills: ['AWS', 'Kubernetes'],
  },
];

export function MatchingEngineSection() {
  const prefersReducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>('dotnet');
  const activePreset = rolePresets.find((p) => p.id === selectedId) ?? rolePresets[0];

  return (
    <section id="ai-matching" className="scroll-mt-20 bg-[#102C24] py-16 text-white sm:py-24">
      <div className="mx-auto max-w-[1360px] space-y-10 px-4 sm:px-6 lg:px-8">
        {/* Flow Relationship Strip */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#E8F3ED]">
          <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5">
            Candidate Profile
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#16866A]" />
          <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5">
            Job Requirements
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#16866A]" />
          <span className="rounded-lg border border-[#16866A] bg-[#075E46] px-3 py-1.5 text-white">
            Explainable Match Analysis
          </span>
        </div>

        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left: Explanatory Content */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="space-y-5 lg:col-span-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D2AF70]">
              Explainable Matching Engine
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Transparent compatibility scoring under human control
            </h2>
            <p className="text-base leading-relaxed text-slate-300">
              Every match score breaks down into four weighted criteria—so candidates and recruiters
              can inspect matched strengths and unconfirmed gaps rather than trusting a black box.
            </p>

            <ul className="space-y-3 text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16866A]" />
                <span>
                  Weighted across required skills (60%), experience (15%), project evidence (15%),
                  and preferred skills (10%).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D2AF70]" />
                <span>
                  Missing evidence is marked as unconfirmed rather than assumed failure.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#E8F3ED]" />
                <span>
                  Advisory only: compatibility scores assist review and never guarantee or automate
                  hiring outcomes.
                </span>
              </li>
            </ul>
          </motion.div>

          {/* Right: Interactive Compatibility Demonstration */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="lg:col-span-7"
          >
            <div className="rounded-2xl border border-white/15 bg-white p-6 text-[#172720] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE7E1] pb-4">
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sample role presets">
                  {rolePresets.map((preset) => {
                    const isActive = preset.id === activePreset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedId(preset.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#075E46] text-white'
                            : 'border border-[#DDE7E1] bg-[#F7F7F2] text-[#64746C] hover:text-[#172720]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] font-medium uppercase tracking-wide text-[#64746C]">
                  Illustrative Example
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64746C]">
                    Explainable Match Breakdown
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-bold text-[#172720]">
                    {activePreset.roleTitle}
                  </h3>
                </div>
                <div className="rounded-xl bg-[#075E46] px-4 py-2 text-center text-white">
                  <span className="font-heading text-2xl font-extrabold tabular-nums">
                    <AnimatedCounter key={activePreset.id} value={activePreset.overall} />%
                  </span>
                  <span className="block text-[10px] uppercase tracking-wider text-[#E8F3ED]">
                    Relevance
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {activePreset.breakdown.map((comp) => (
                  <div key={comp.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium text-[#172720]">
                      <span>{comp.label}</span>
                      <span className="font-semibold text-[#075E46] tabular-nums">{comp.score}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full border border-[#DDE7E1] bg-[#F7F7F2]">
                      <motion.div
                        key={`${activePreset.id}-${comp.label}`}
                        initial={prefersReducedMotion ? { width: `${comp.score}%` } : { width: '0%' }}
                        animate={{ width: `${comp.score}%` }}
                        transition={{ duration: 0.55, ease: MOTION_EASE }}
                        className="h-full rounded-full bg-[#16866A]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-3.5">
                  <p className="text-xs font-semibold text-[#075E46]">Matched Skills</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activePreset.matchedSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-[#E8F3ED] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-3.5">
                  <p className="text-xs font-semibold text-[#64746C]">Unconfirmed Requirements</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activePreset.unconfirmedSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md border border-[#DDE7E1] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64746C]"
                      >
                        {s}
                      </span>
                    ))}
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

import { useState } from 'react';
import { CheckCircle2, HelpCircle, Scale } from 'lucide-react';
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
    label: '.NET Backend',
    roleTitle: 'Junior ASP.NET Core Developer',
    overall: 84,
    breakdown: [
      { label: 'Required Skills Coverage (60%)', score: 90 },
      { label: 'Relevant Experience (15%)', score: 80 },
      { label: 'Project & Work Evidence (15%)', score: 85 },
      { label: 'Preferred Skills Coverage (10%)', score: 65 },
    ],
    matchedSkills: ['C#', 'ASP.NET Core', 'PostgreSQL', 'REST API'],
    unconfirmedSkills: ['Redis', 'Docker'],
  },
  {
    id: 'react',
    label: 'React Frontend',
    roleTitle: 'Frontend TypeScript Engineer',
    overall: 91,
    breakdown: [
      { label: 'Required Skills Coverage (60%)', score: 95 },
      { label: 'Relevant Experience (15%)', score: 88 },
      { label: 'Project & Work Evidence (15%)', score: 90 },
      { label: 'Preferred Skills Coverage (10%)', score: 80 },
    ],
    matchedSkills: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query'],
    unconfirmedSkills: ['Playwright'],
  },
  {
    id: 'fullstack',
    label: 'Full-Stack',
    roleTitle: 'Full-Stack Software Engineer',
    overall: 78,
    breakdown: [
      { label: 'Required Skills Coverage (60%)', score: 82 },
      { label: 'Relevant Experience (15%)', score: 75 },
      { label: 'Project & Work Evidence (15%)', score: 80 },
      { label: 'Preferred Skills Coverage (10%)', score: 60 },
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
    <section id="ai-matching" className="scroll-mt-20 border-y border-[#DDE7E1] bg-white py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Explanatory Content */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
          className="space-y-5 lg:col-span-5"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            Explainable Matching Engine
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            Transparent compatibility scoring under human control
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            TalentMatch pairs AI-extracted resume evidence with a deterministic, versioned C#
            matching engine. Every score breaks down into concrete criteria—never an opaque black
            box.
          </p>

          <ul className="space-y-3 text-sm text-[#172B24]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D8A62]" />
              <span>
                Compares required skills, preferred skills, experience, and project evidence.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#075E46]" />
              <span>
                Missing candidate evidence is marked as unconfirmed rather than assumed failure.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#075E46]" />
              <span>
                Advisory only: TalentMatch never automatically shortlists, rejects, or hires
                candidates.
              </span>
            </li>
          </ul>
        </motion.div>

        {/* Right: Interactive Compatibility Visualization */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
          className="lg:col-span-7"
        >
          <div className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-6 sm:p-8">
            {/* Interactive Role Preset Switcher */}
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
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#075E46] text-white shadow-2xs'
                          : 'border border-[#DDE7E1] bg-white text-[#64746C] hover:text-[#172B24]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#64746C]">
                Illustrative Preview
              </span>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64746C]">
                  Deterministic Match Breakdown
                </p>
                <h3 className="mt-1 font-heading text-lg font-bold text-[#172B24]">
                  {activePreset.roleTitle}
                </h3>
              </div>
              <div className="rounded-xl bg-[#075E46] px-4 py-2 text-center text-white">
                <span className="font-heading text-2xl font-extrabold tabular-nums">
                  <AnimatedCounter key={activePreset.id} value={activePreset.overall} />%
                </span>
                <span className="block text-[10px] uppercase tracking-wider text-[#E8F4EE]">
                  Relevance
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {activePreset.breakdown.map((comp) => (
                <div key={comp.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-[#172B24]">
                    <span>{comp.label}</span>
                    <span className="font-semibold text-[#075E46] tabular-nums">{comp.score}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full border border-[#DDE7E1] bg-white">
                    <motion.div
                      key={`${activePreset.id}-${comp.label}`}
                      initial={prefersReducedMotion ? { width: `${comp.score}%` } : { width: '0%' }}
                      animate={{ width: `${comp.score}%` }}
                      transition={{ duration: 0.55, ease: MOTION_EASE }}
                      className="h-full rounded-full bg-[#0D8A62]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#DDE7E1] bg-white p-3.5">
                <p className="text-xs font-semibold text-[#075E46]">Matched Skills</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activePreset.matchedSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-[#E8F4EE] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[#DDE7E1] bg-white p-3.5">
                <p className="text-xs font-semibold text-[#64746C]">Unconfirmed Skills</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activePreset.unconfirmedSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded-md border border-[#DDE7E1] bg-[#F5F8F6] px-2 py-0.5 text-[11px] font-medium text-[#64746C]"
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
    </section>
  );
}

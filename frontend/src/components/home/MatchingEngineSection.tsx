import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, Scale } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { MOTION_EASE } from '../../lib/motionVariants';
import { AnimatedMatchingProgress } from './animations/AnimatedMatchingProgress';
import { AnimatedScoreBreakdown, type RolePreset } from './animations/AnimatedScoreBreakdown';
import { PerspectiveHoverCard } from './animations/PerspectiveHoverCard';

const rolePresets: RolePreset[] = [
  {
    id: 'dotnet',
    label: 'Backend Engineer',
    roleTitle: 'Junior ASP.NET Core Developer',
    breakdown: [
      { label: 'Required Skills (60%)', weight: 0.6, score: 90 },
      { label: 'Relevant Experience (15%)', weight: 0.15, score: 80 },
      { label: 'Project & Work Evidence (15%)', weight: 0.15, score: 85 },
      { label: 'Preferred Skills (10%)', weight: 0.1, score: 65 },
    ],
    matchedSkills: ['C#', 'ASP.NET Core', 'PostgreSQL', 'REST API'],
    unconfirmedSkills: ['Redis', 'Docker'],
  },
  {
    id: 'react',
    label: 'Frontend Engineer',
    roleTitle: 'Frontend TypeScript Engineer',
    breakdown: [
      { label: 'Required Skills (60%)', weight: 0.6, score: 95 },
      { label: 'Relevant Experience (15%)', weight: 0.15, score: 88 },
      { label: 'Project & Work Evidence (15%)', weight: 0.15, score: 90 },
      { label: 'Preferred Skills (10%)', weight: 0.1, score: 80 },
    ],
    matchedSkills: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query'],
    unconfirmedSkills: ['Playwright'],
  },
  {
    id: 'fullstack',
    label: 'Full-Stack Developer',
    roleTitle: 'Full-Stack Software Engineer',
    breakdown: [
      { label: 'Required Skills (60%)', weight: 0.6, score: 82 },
      { label: 'Relevant Experience (15%)', weight: 0.15, score: 75 },
      { label: 'Project & Work Evidence (15%)', weight: 0.15, score: 80 },
      { label: 'Preferred Skills (10%)', weight: 0.1, score: 60 },
    ],
    matchedSkills: ['C#', 'React', 'SQL', 'Git'],
    unconfirmedSkills: ['AWS', 'Kubernetes'],
  },
];

export function MatchingEngineSection() {
  const prefersReducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>('dotnet');
  const [hoverCycle, setHoverCycle] = useState<number>(0);
  const [sequenceStep, setSequenceStep] = useState<number>(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const handlePanelHoverChange = useCallback(
    (hovered: boolean) => {
      if (prefersReducedMotion) return;
      clearTimers();

      if (!hovered) {
        setSequenceStep(0);
        return;
      }

      setHoverCycle((c) => c + 1);
      setSequenceStep(1);
      for (let s = 2; s <= 5; s++) {
        const id = window.setTimeout(() => {
          setSequenceStep(s);
        }, (s - 1) * 240);
        timersRef.current.push(id);
      }
    },
    [clearTimers, prefersReducedMotion]
  );

  // Map 0..5 panel sequence to 0..3 flow strip steps
  const progressStep = sequenceStep === 0 ? 0 : Math.min(3, Math.ceil(sequenceStep / 1.5));

  return (
    <section
      id="ai-matching"
      className="scroll-mt-20 overflow-x-clip bg-[#102C24] py-16 text-white sm:py-24"
    >
      <div className="mx-auto max-w-[1360px] space-y-10 px-4 sm:px-6 lg:px-8">
        {/* Flow Relationship Strip */}
        <AnimatedMatchingProgress step={progressStep} />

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

          {/* Right: Interactive 3D Compatibility Demonstration */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="lg:col-span-7 lg:pr-4"
          >
            <PerspectiveHoverCard onHoverChange={handlePanelHoverChange}>
              <AnimatedScoreBreakdown
                presets={rolePresets}
                selectedId={selectedId}
                onSelect={setSelectedId}
                hoverCycle={hoverCycle}
                sequenceStep={sequenceStep}
              />
            </PerspectiveHoverCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

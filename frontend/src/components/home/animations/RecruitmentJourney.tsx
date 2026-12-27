import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CalendarCheck2,
  GitCompareArrows,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../../lib/motionVariants';
import { RecruitmentStage } from './RecruitmentStage';
import { RecruitmentStagePreview } from './RecruitmentStagePreview';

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

export function RecruitmentJourney() {
  const { prefersReducedMotion } = useMotionPreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [touchPlayed, setTouchPlayed] = useState(false);

  // Auto-sequence step (0 = idle, 1..6 = sequential activation)
  const [sequenceStep, setSequenceStep] = useState<number>(0);
  // Individual hover/focus override (takes priority over auto-sequence)
  const [hoveredStageIndex, setHoveredStageIndex] = useState<number | null>(null);
  // Explicit click/tap selection (for persistent inspection & touch devices)
  const [selectedStageIndex, setSelectedStageIndex] = useState<number>(0);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const runSequentialAnimation = useCallback(() => {
    if (prefersReducedMotion) return;
    clearTimers();
    setSequenceStep(1);
    setSelectedStageIndex(0);
    for (let s = 2; s <= 6; s++) {
      const id = window.setTimeout(() => {
        setSequenceStep(s);
        setSelectedStageIndex(s - 1);
      }, (s - 1) * 480);
      timersRef.current.push(id);
    }
  }, [clearTimers, prefersReducedMotion]);

  // Mobile/touch: play introductory sequence once when visible
  useEffect(() => {
    if (!isTouchDevice || prefersReducedMotion || touchPlayed) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setTouchPlayed(true);
      setSequenceStep(6);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setTouchPlayed(true);
          runSequentialAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimers();
    };
  }, [isTouchDevice, prefersReducedMotion, touchPlayed, runSequentialAnimation, clearTimers]);

  const handleSectionMouseEnter = () => {
    if (prefersReducedMotion || isTouchDevice) return;
    if (hoveredStageIndex !== null) return;
    runSequentialAnimation();
  };

  const handleSectionMouseLeave = () => {
    if (prefersReducedMotion || isTouchDevice) return;
    clearTimers();
    setSequenceStep(0);
    setHoveredStageIndex(null);
  };

  const handleStageActivate = (idx: number) => {
    clearTimers();
    setHoveredStageIndex(idx);
    setSelectedStageIndex(idx);
  };

  const handleStageDeactivate = () => {
    setHoveredStageIndex(null);
  };

  const handleStageSelect = (idx: number) => {
    clearTimers();
    setSelectedStageIndex(idx);
    setHoveredStageIndex(idx);
  };

  // Determine which stage index is currently active for the shared preview & connector
  const effectiveActiveIndex =
    hoveredStageIndex !== null
      ? hoveredStageIndex
      : sequenceStep > 0
        ? sequenceStep - 1
        : selectedStageIndex;

  // Connector progress (0..1 across the 5 gaps)
  const connectorProgress = prefersReducedMotion
    ? 1
    : hoveredStageIndex !== null
      ? hoveredStageIndex / 5
      : sequenceStep > 0
        ? (sequenceStep - 1) / 5
        : 0;

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleSectionMouseEnter}
      onMouseLeave={handleSectionMouseLeave}
      className="mt-12"
    >
      <div className="relative">
        {/* Desktop horizontal connecting path */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-10 right-10 top-8 hidden h-0.5 bg-[#E8F3ED] lg:block"
        >
          <motion.div
            className="h-full origin-left bg-[#14966D]"
            initial={false}
            animate={{ scaleX: connectorProgress }}
            transition={{ duration: 0.4, ease: MOTION_EASE }}
          />
        </div>

        {/* Mobile vertical connecting path */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-8 left-8 top-8 w-0.5 bg-[#E8F3ED] lg:hidden"
        >
          <motion.div
            className="w-full origin-top bg-[#14966D]"
            style={{ height: '100%' }}
            initial={false}
            animate={{ scaleY: connectorProgress }}
            transition={{ duration: 0.4, ease: MOTION_EASE }}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-6 lg:gap-4">
          {journeyStages.map((stage, idx) => {
            const isStageActive =
              hoveredStageIndex !== null
                ? hoveredStageIndex === idx
                : sequenceStep === idx + 1;
            const isStageCompleted =
              hoveredStageIndex !== null
                ? idx < hoveredStageIndex
                : sequenceStep > idx + 1;
            const isFinalStageComplete =
              idx === journeyStages.length - 1 &&
              (sequenceStep === 6 || hoveredStageIndex === 5);

            return (
              <RecruitmentStage
                key={stage.step}
                step={stage.step}
                title={stage.title}
                desc={stage.desc}
                icon={stage.icon}
                index={idx}
                isActive={isStageActive}
                isCompleted={isStageCompleted}
                isSelected={selectedStageIndex === idx}
                isFinalStageComplete={isFinalStageComplete}
                onActivate={() => handleStageActivate(idx)}
                onDeactivate={handleStageDeactivate}
                onSelect={() => handleStageSelect(idx)}
              />
            );
          })}
        </div>
      </div>

      <RecruitmentStagePreview
        stageIndex={effectiveActiveIndex}
        stage={journeyStages[effectiveActiveIndex] ?? journeyStages[0]}
      />
    </div>
  );
}

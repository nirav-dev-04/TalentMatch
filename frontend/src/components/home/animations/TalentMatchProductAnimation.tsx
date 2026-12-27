import { Pause, Play, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';
import { AnimatedLogo } from '../../branding/AnimatedLogo';
import { AnimatedCursor } from './AnimatedCursor';
import { ApplicationTimelineCard } from './ApplicationTimelineCard';
import { InterviewPreviewCard } from './InterviewPreviewCard';
import { MatchingPreviewCard } from './MatchingPreviewCard';
import { ProductAnimationBackground } from './ProductAnimationBackground';
import { ResumeIntelligenceCard } from './ResumeIntelligenceCard';

export function TalentMatchProductAnimation() {
  const { prefersReducedMotion } = useMotionPreferences();
  const [cycleKey, setCycleKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isActivated, setIsActivated] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsActivated(true);
      return;
    }

    setIsActivated(false);
    const timer = window.setTimeout(() => {
      setIsActivated(true);
    }, 3900);

    return () => window.clearTimeout(timer);
  }, [cycleKey, prefersReducedMotion]);

  const handleReplay = () => {
    setIsPaused(false);
    setCycleKey((k) => k + 1);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#DDE7E1] bg-white p-4 sm:p-6 shadow-[0_20px_50px_-20px_rgba(16,44,36,0.16)]">
      <ProductAnimationBackground />

      {/* Top Controls (Accessible Pause & Replay) */}
      <div className="relative z-20 mb-3 flex items-center justify-between gap-2">
        <span className="rounded-full border border-[#DDE7E1] bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#075E46]">
          Interactive Product Showcase
        </span>

        {!prefersReducedMotion && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume animation' : 'Pause animation'}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DDE7E1] bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#172720] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
            >
              {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{isPaused ? 'Play' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay animation"
              className="inline-flex items-center gap-1 rounded-lg border border-[#DDE7E1] bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#172720] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Replay</span>
            </button>
          </div>
        )}
      </div>

      {/* Desktop Layered Composition (xl+) / Tablet & Mobile Clean Grid (< xl) */}
      <div key={cycleKey} className="relative z-10 xl:min-h-[430px]">
        <AnimatedCursor isPaused={isPaused} />

        {/* Central Dimensional TalentMatch Logo */}
        <div className="mb-4 flex justify-center xl:mb-0 xl:absolute xl:left-1/2 xl:top-1/2 xl:-translate-x-1/2 xl:-translate-y-1/2 xl:z-20">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.84 }}
            animate={
              prefersReducedMotion || isPaused
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 1, scale: 1, y: [0, -4, 0] }
            }
            transition={{
              opacity: { duration: 0.45 },
              scale: { type: 'spring', stiffness: 180, damping: 18 },
              y:
                prefersReducedMotion || isPaused
                  ? { duration: 0.2 }
                  : { repeat: Infinity, duration: 5, ease: 'easeInOut' },
            }}
            className="flex h-24 w-24 items-center justify-center rounded-3xl border border-[#075E46]/20 bg-white shadow-[0_18px_38px_-10px_rgba(7,94,70,0.32)]"
          >
            <AnimatedLogo variant="light" size="xl" iconOnly />
          </motion.div>
        </div>

        {/* Clean 2x2 / 1-col grid (< xl) / Layered positions (xl+) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:block">
          {/* Top Left: Resume Intelligence */}
          <div className="xl:absolute xl:left-1 xl:top-2 xl:z-10">
            <ResumeIntelligenceCard isPaused={isPaused} />
          </div>

          {/* Top Right: AI Matching Preview */}
          <div className="xl:absolute xl:right-1 xl:top-3 xl:z-10">
            <MatchingPreviewCard isActivated={isActivated} isPaused={isPaused} />
          </div>

          {/* Bottom Left: Interview Scheduling */}
          <div className="xl:absolute xl:left-2 xl:bottom-2 xl:z-10">
            <InterviewPreviewCard isPaused={isPaused} />
          </div>

          {/* Bottom Right: Application Timeline */}
          <div className="xl:absolute xl:right-1 xl:bottom-2 xl:z-10">
            <ApplicationTimelineCard isActivated={isActivated} isPaused={isPaused} />
          </div>
        </div>
      </div>
    </div>
  );
}

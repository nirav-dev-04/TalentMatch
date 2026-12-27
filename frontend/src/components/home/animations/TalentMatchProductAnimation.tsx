import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isEngaged, setIsEngaged] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [sequenceKey, setSequenceKey] = useState(0);
  const [touchHasPlayed, setTouchHasPlayed] = useState(false);

  // Detect hover-less touch devices
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const clearActivationTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Reduced motion: show clean completed state immediately
  useEffect(() => {
    if (prefersReducedMotion) {
      clearActivationTimer();
      setIsEngaged(false);
      setIsActivated(true);
    }
  }, [prefersReducedMotion]);

  // Touchscreen devices without hover: play once on viewport entry, then rest statically
  useEffect(() => {
    if (!isTouchDevice || prefersReducedMotion || touchHasPlayed) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsEngaged(true);
      setIsActivated(true);
      setTouchHasPlayed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTouchHasPlayed(true);
          setIsEngaged(true);
          setSequenceKey((k) => k + 1);
          clearActivationTimer();
          timerRef.current = window.setTimeout(() => {
            setIsActivated(true);
          }, 1200);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearActivationTimer();
    };
  }, [isTouchDevice, prefersReducedMotion, touchHasPlayed]);

  useEffect(() => () => clearActivationTimer(), []);

  const handleEnter = () => {
    if (prefersReducedMotion || isTouchDevice) return;
    clearActivationTimer();
    setIsActivated(false);
    setIsEngaged(true);
    setSequenceKey((k) => k + 1);
    timerRef.current = window.setTimeout(() => {
      setIsActivated(true);
    }, 1150);
  };

  const handleLeave = () => {
    if (prefersReducedMotion || isTouchDevice) return;
    clearActivationTimer();
    setIsEngaged(false);
    setIsActivated(false);
  };

  const allowFloat = isEngaged && !isTouchDevice && !prefersReducedMotion;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="TalentMatch interactive product showcase"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onFocus={handleEnter}
      onBlur={handleLeave}
      className="relative overflow-hidden rounded-3xl border border-[#DDE7E1] bg-white p-4 sm:p-6 shadow-[0_20px_50px_-20px_rgba(16,44,36,0.16)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46]"
    >
      <ProductAnimationBackground />

      {/* Top Label Only (no Pause/Replay controls) */}
      <div className="relative z-20 mb-3 flex items-center justify-between gap-2">
        <span className="rounded-full border border-[#DDE7E1] bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#075E46]">
          Interactive Product Showcase
        </span>
      </div>

      {/* Desktop Layered Composition (xl+) / Tablet & Mobile Clean Grid (< xl) */}
      <div className="relative z-10 xl:min-h-[430px]">
        <AnimatedCursor key={`cursor-${sequenceKey}`} active={allowFloat} />

        {/* Central Dimensional TalentMatch Logo */}
        <div className="mb-4 flex justify-center xl:mb-0 xl:absolute xl:left-1/2 xl:top-1/2 xl:-translate-x-1/2 xl:-translate-y-1/2 xl:z-20">
          <motion.div
            animate={
              prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : allowFloat
                  ? { opacity: 1, scale: 1.06, y: [0, -4, 0] }
                  : { opacity: 1, scale: 1, y: 0 }
            }
            transition={{
              scale: { type: 'spring', stiffness: 240, damping: 18 },
              y: allowFloat
                ? { repeat: Infinity, duration: 4.8, ease: 'easeInOut' }
                : { duration: 0.35, ease: 'easeOut' },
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
            <ResumeIntelligenceCard
              isEngaged={isEngaged}
              allowFloat={allowFloat}
              sequenceKey={sequenceKey}
            />
          </div>

          {/* Top Right: AI Matching Preview */}
          <div className="xl:absolute xl:right-1 xl:top-3 xl:z-10">
            <MatchingPreviewCard
              isEngaged={isEngaged}
              isActivated={isActivated}
              allowFloat={allowFloat}
            />
          </div>

          {/* Bottom Left: Interview Scheduling */}
          <div className="xl:absolute xl:left-2 xl:bottom-2 xl:z-10">
            <InterviewPreviewCard isEngaged={isEngaged} allowFloat={allowFloat} />
          </div>

          {/* Bottom Right: Application Timeline */}
          <div className="xl:absolute xl:right-1 xl:bottom-2 xl:z-10">
            <ApplicationTimelineCard
              isEngaged={isEngaged}
              isActivated={isActivated}
              allowFloat={allowFloat}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

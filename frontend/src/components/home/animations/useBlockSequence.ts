import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';

export function useBlockSequence(maxStep: number, stepDelayMs = 320) {
  const { prefersReducedMotion } = useMotionPreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isEngaged, setIsEngaged] = useState(false);
  const [step, setStep] = useState(0);
  const [touchPlayed, setTouchPlayed] = useState(false);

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

  useEffect(() => {
    if (prefersReducedMotion) {
      clearTimers();
      setStep(maxStep);
    }
  }, [prefersReducedMotion, maxStep, clearTimers]);

  const runSequence = useCallback(() => {
    clearTimers();
    setStep(1);
    for (let s = 2; s <= maxStep; s++) {
      const id = window.setTimeout(() => {
        setStep(s);
      }, (s - 1) * stepDelayMs);
      timersRef.current.push(id);
    }
  }, [clearTimers, maxStep, stepDelayMs]);

  // Touchscreens: play once when block enters viewport
  useEffect(() => {
    if (!isTouchDevice || prefersReducedMotion || touchPlayed) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setTouchPlayed(true);
      setIsEngaged(true);
      setStep(maxStep);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setTouchPlayed(true);
          setIsEngaged(true);
          runSequence();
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
  }, [isTouchDevice, prefersReducedMotion, touchPlayed, maxStep, runSequence, clearTimers]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const onEnter = () => {
    if (prefersReducedMotion || isTouchDevice) return;
    setIsEngaged(true);
    runSequence();
  };

  const onLeave = () => {
    if (prefersReducedMotion || isTouchDevice) return;
    clearTimers();
    setIsEngaged(false);
    setStep(0);
  };

  return {
    containerRef,
    step: prefersReducedMotion ? maxStep : step,
    isEngaged,
    prefersReducedMotion,
    bindProps: {
      onMouseEnter: onEnter,
      onMouseLeave: onLeave,
      onFocus: onEnter,
      onBlur: onLeave,
    },
  };
}

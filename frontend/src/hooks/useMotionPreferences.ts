import { useReducedMotion } from 'motion/react';

export function useMotionPreferences() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  return {
    prefersReducedMotion,
    shouldAnimate: !prefersReducedMotion,
  };
}

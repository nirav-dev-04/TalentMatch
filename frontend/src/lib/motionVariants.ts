import type { Transition, Variants } from 'motion/react';

export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MOTION_DURATIONS = {
  button: 0.14,
  hover: 0.2,
  dropdown: 0.2,
  sidebar: 0.24,
  modal: 0.26,
  page: 0.28,
  section: 0.42,
  hero: 0.55,
  chart: 0.5,
  aiReveal: 0.35,
} as const;

export const defaultTransition: Transition = {
  duration: MOTION_DURATIONS.page,
  ease: MOTION_EASE,
};

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATIONS.page, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const fadeInUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATIONS.section, ease: MOTION_EASE },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
};

export const modalBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const modalContentVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 6 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: MOTION_DURATIONS.modal, ease: MOTION_EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 4,
    transition: { duration: 0.18 },
  },
};

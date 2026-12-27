import { motion } from 'motion/react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { MOTION_EASE } from '../../lib/motionVariants';

interface AnimatedLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  iconOnly?: boolean;
}

export function AnimatedLogo({
  variant = 'light',
  size = 'md',
  iconOnly = false,
}: AnimatedLogoProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const iconDims =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-10 w-10'
        : size === 'xl'
          ? 'h-20 w-20'
          : 'h-8 w-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const bgFill = variant === 'dark' ? '#0D8A62' : '#075E46';
  const wordmarkColor = variant === 'dark' ? 'text-white' : 'text-[#172B24]';
  const accentColor = variant === 'dark' ? 'text-[#D2AF70]' : 'text-[#075E46]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: MOTION_EASE }}
      >
        <rect width="64" height="64" rx="16" fill={bgFill} />
        <motion.path
          d="M18 22H46M32 22V44"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
        />
        <motion.path
          d="M18 42L25 31L32 39L39 31L46 42"
          stroke="#D2AF70"
          strokeWidth="3.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.1, ease: MOTION_EASE }}
        />
        <circle cx="32" cy="22" r="3" fill="#0D8A62" stroke="#FFFFFF" strokeWidth="2" />
      </motion.svg>

      {!iconOnly && (
        <motion.span
          initial={prefersReducedMotion ? false : { opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.12, ease: MOTION_EASE }}
          className={`font-heading font-extrabold tracking-tight ${textSize} ${wordmarkColor}`}
        >
          Talent<span className={accentColor}>Match</span>
        </motion.span>
      )}
    </span>
  );
}

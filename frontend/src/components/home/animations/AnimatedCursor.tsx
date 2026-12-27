import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';

interface AnimatedCursorProps {
  active: boolean;
}

/**
 * Decorative, non-interactive pointer that glides to the AI Match Analysis card
 * when the showcase is hovered, demonstrates a click ripple, and fades out cleanly.
 */
export function AnimatedCursor({ active }: AnimatedCursorProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  if (prefersReducedMotion || !active) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none hidden xl:block absolute z-30"
      initial={{ opacity: 0, left: '50%', top: '52%', scale: 0.9 }}
      animate={{
        opacity: [0, 1, 1, 1, 0],
        left: ['50%', '74%', '74%', '74%', '76%'],
        top: ['52%', '24%', '24%', '24%', '22%'],
        scale: [0.9, 1, 0.86, 1, 0.95],
      }}
      transition={{
        duration: 1.45,
        delay: 0.35,
        times: [0, 0.45, 0.62, 0.78, 1],
        ease: 'easeInOut',
      }}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="drop-shadow-md"
      >
        <path
          d="M5 3L19 10.5L12.5 13L10 19.5L5 3Z"
          fill="#102C24"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>

      <motion.span
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: [0, 0.7, 0], scale: [0.4, 1.8, 2.2] }}
        transition={{ duration: 0.5, delay: 1.05, ease: 'easeOut' }}
        className="absolute -left-2 -top-2 h-6 w-6 rounded-full border-2 border-[#14966D]"
      />
    </motion.div>
  );
}

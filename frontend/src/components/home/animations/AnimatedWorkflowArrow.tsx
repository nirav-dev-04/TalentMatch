import { ArrowDown, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';

interface AnimatedWorkflowArrowProps {
  active: boolean;
  direction?: 'horizontal' | 'vertical' | 'responsive';
}

export function AnimatedWorkflowArrow({
  active,
  direction = 'responsive',
}: AnimatedWorkflowArrowProps) {
  const { prefersReducedMotion } = useMotionPreferences();

  return (
    <motion.span
      aria-hidden="true"
      animate={
        prefersReducedMotion || !active
          ? { x: 0, y: 0, opacity: active ? 1 : 0.65, scale: 1 }
          : direction === 'vertical'
            ? { y: [0, 4, 0], opacity: [0.75, 1, 0.85], scale: [1, 1.06, 1] }
            : { x: [0, 4, 0], opacity: [0.75, 1, 0.85], scale: [1, 1.06, 1] }
      }
      transition={{ duration: 0.9, ease: 'easeInOut' }}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
        active
          ? 'bg-[#075E46] text-white shadow-xs'
          : 'bg-[#E8F3ED] text-[#075E46]'
      }`}
    >
      {direction === 'vertical' ? (
        <ArrowDown className="h-4 w-4" />
      ) : direction === 'horizontal' ? (
        <ArrowRight className="h-4 w-4" />
      ) : (
        <>
          <ArrowDown className="h-4 w-4 sm:hidden" />
          <ArrowRight className="hidden h-4 w-4 sm:block" />
        </>
      )}
    </motion.span>
  );
}

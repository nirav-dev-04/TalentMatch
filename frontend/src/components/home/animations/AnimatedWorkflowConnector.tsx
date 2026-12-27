import { ArrowDown } from 'lucide-react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';

export function AnimatedWorkflowConnector() {
  const { prefersReducedMotion } = useMotionPreferences();

  return (
    <div className="flex justify-center py-1" aria-hidden="true">
      <div className="flex flex-col items-center">
        <svg width="2" height="22" viewBox="0 0 2 22" fill="none">
          <motion.line
            x1="1"
            y1="0"
            x2="1"
            y2="22"
            stroke="#075E46"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="3 3"
            initial={prefersReducedMotion ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ duration: 0.45 }}
          />
        </svg>
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#DDE7E1] bg-[#E8F3ED] text-[#075E46]">
          <ArrowDown className="h-3 w-3" />
        </span>
      </div>
    </div>
  );
}

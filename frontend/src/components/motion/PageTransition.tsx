import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { pageTransitionVariants } from '../../lib/motionVariants';

export function PageTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: ReactNode;
}) {
  const { prefersReducedMotion } = useMotionPreferences();

  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      key={routeKey}
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

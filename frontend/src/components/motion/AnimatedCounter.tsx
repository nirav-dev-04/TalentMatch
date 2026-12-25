import { animate, useMotionValue } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';

export function AnimatedCounter({ value }: { value: number }) {
  const { prefersReducedMotion } = useMotionPreferences();
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState<number>(prefersReducedMotion ? value : 0);
  const hasAnimatedInitialRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }

    const from = hasAnimatedInitialRef.current ? display : 0;
    hasAnimatedInitialRef.current = true;
    motionVal.set(from);

    const controls = animate(motionVal, value, {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });

    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, prefersReducedMotion]);

  return <span className="tabular-nums">{display.toLocaleString()}</span>;
}

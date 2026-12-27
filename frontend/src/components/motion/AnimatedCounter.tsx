import { animate, useMotionValue } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';

export function AnimatedCounter({
  value,
  decimals = 0,
}: {
  value: number;
  decimals?: number;
}) {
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

    const factor = Math.pow(10, decimals);
    const controls = animate(motionVal, value, {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest * factor) / factor),
    });

    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, decimals, prefersReducedMotion]);

  const formatted =
    decimals > 0
      ? display.toLocaleString(undefined, {
          minimumFractionDigits: 0,
          maximumFractionDigits: decimals,
        })
      : display.toLocaleString();

  return <span className="tabular-nums">{formatted}</span>;
}

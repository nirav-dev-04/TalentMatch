import { type ReactNode, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useMotionPreferences } from '../../../hooks/useMotionPreferences';

interface PerspectiveHoverCardProps {
  children: ReactNode;
  className?: string;
  onHoverChange?: (hovered: boolean) => void;
}

/**
 * Stable outer hover-detection wrapper that animates an inner 3D perspective panel
 * upwards and rightwards on desktop hover without cursor-boundary flickering.
 */
export function PerspectiveHoverCard({
  children,
  className = '',
  onHoverChange,
}: PerspectiveHoverCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const motionDisabled = prefersReducedMotion || isTouchDevice;

  const handleMouseEnter = () => {
    setIsHovered(true);
    onHoverChange?.(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setPointerOffset({ x: 0, y: 0 });
    onHoverChange?.(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (motionDisabled || !outerRef.current) return;
    const rect = outerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1..1
    setPointerOffset({ x: nx, y: ny });
  };

  const activeFloat = !motionDisabled && isHovered;

  return (
    <div
      ref={outerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      style={{ perspective: 1100 }}
      className={`relative ${className}`}
    >
      <motion.div
        animate={
          activeFloat
            ? {
                x: 14,
                y: -14,
                rotateX: 4 - pointerOffset.y * 1.2,
                rotateY: 5 + pointerOffset.x * 1.2,
                rotateZ: -2,
                scale: 1.02,
                boxShadow:
                  '0 28px 60px -16px rgba(4, 24, 18, 0.45), 0 12px 24px -10px rgba(7, 94, 70, 0.25)',
              }
            : {
                x: 0,
                y: 0,
                rotateX: 0,
                rotateY: 0,
                rotateZ: 0,
                scale: 1,
                boxShadow: '0 10px 30px -12px rgba(4, 24, 18, 0.25)',
              }
        }
        transition={{
          type: 'spring',
          stiffness: 240,
          damping: 22,
          mass: 0.9,
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="rounded-2xl"
      >
        {children}
      </motion.div>
    </div>
  );
}

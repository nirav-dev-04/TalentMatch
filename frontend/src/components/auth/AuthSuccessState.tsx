import { CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface AuthSuccessStateProps {
  variant?: 'success' | 'email' | 'invalid';
  title: string;
  description: string;
  children?: React.ReactNode;
}

export function AuthSuccessState({
  variant = 'success',
  title,
  description,
  children,
}: AuthSuccessStateProps) {
  const prefersReducedMotion = useReducedMotion();

  const Icon =
    variant === 'email' ? MailCheck : variant === 'invalid' ? ShieldAlert : CheckCircle2;

  const iconContainerClass =
    variant === 'invalid'
      ? 'bg-red-50 text-[#DC2626] border-red-200'
      : 'bg-[#E8F4EE] text-[#075E46] border-[#DDE7E1]';

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-5 text-center"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${iconContainerClass}`}
      >
        <Icon className="h-7 w-7" />
      </motion.div>

      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-extrabold text-[#172B24]">{title}</h1>
        <p className="text-sm leading-relaxed text-[#64746C]">{description}</p>
      </div>

      {children && <div className="space-y-3 pt-2">{children}</div>}
    </motion.div>
  );
}

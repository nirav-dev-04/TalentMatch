import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatedCounter } from '../motion/AnimatedCounter';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-[#64746C]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  to,
  delay = 0,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  to?: string;
  delay?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  const inner = (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
      className={`rounded-2xl border border-[#DDE7E1] bg-white p-5 transition-all ${
        to ? 'hover:border-[#0D8A62] hover:shadow-sm' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#64746C]">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 font-heading text-2xl font-extrabold text-[#172B24]">
        {typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
      </p>
      {sub && <p className="mt-1 truncate text-xs text-[#64746C]">{sub}</p>}
    </motion.div>
  );

  return to ? (
    <Link to={to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded-2xl">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function SemanticStatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  let badgeClass = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = Clock;

  if (
    normalized === 'shortlisted' ||
    normalized === 'hired' ||
    normalized === 'accepted' ||
    normalized === 'completed' ||
    normalized === 'verified' ||
    normalized === 'published' ||
    normalized === 'resolved' ||
    normalized === 'normal' ||
    normalized === 'sufficient' ||
    normalized === 'offerissued'
  ) {
    badgeClass = 'bg-[#E8F4EE] text-[#15803D] border-[#0D8A62]/30';
    Icon = CheckCircle2;
  } else if (normalized === 'applied') {
    badgeClass = 'bg-blue-50 text-[#2563EB] border-blue-200';
    Icon = CheckCircle2;
  } else if (
    normalized === 'rejected' ||
    normalized === 'withdrawn' ||
    normalized === 'declined' ||
    normalized === 'cancelled' ||
    normalized === 'suspended' ||
    normalized === 'restricted' ||
    normalized === 'noshow' ||
    normalized === 'failed' ||
    normalized === 'expired'
  ) {
    badgeClass = 'bg-red-50 text-[#DC2626] border-red-200';
    Icon = XCircle;
  } else if (
    normalized === 'underreview' ||
    normalized === 'pending' ||
    normalized === 'processing' ||
    normalized === 'partial'
  ) {
    badgeClass = 'bg-amber-50 text-[#D97706] border-amber-200';
    Icon = Clock;
  } else if (normalized === 'interviewscheduled' || normalized === 'scheduled' || normalized === 'issued') {
    badgeClass = 'bg-teal-50 text-[#075E46] border-teal-200';
    Icon = CheckCircle2;
  } else if (
    normalized === 'draft' ||
    normalized === 'closed' ||
    normalized === 'archived' ||
    normalized === 'dismissed' ||
    normalized === 'insufficient'
  ) {
    badgeClass = 'bg-slate-100 text-slate-700 border-slate-200';
    Icon = Clock;
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function SkillTag({
  label,
  variant = 'default',
}: {
  label: string;
  variant?: 'default' | 'matched' | 'unconfirmed' | 'required' | 'preferred';
}) {
  const styles =
    variant === 'matched' || variant === 'required'
      ? 'bg-[#E8F4EE] text-[#075E46] border-[#0D8A62]/25'
      : variant === 'unconfirmed'
      ? 'bg-amber-50 text-[#D97706] border-amber-200'
      : variant === 'preferred'
      ? 'bg-[#F5F8F6] text-[#64746C] border-[#DDE7E1]'
      : 'bg-[#F5F8F6] text-[#172B24] border-[#DDE7E1]';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${styles}`}
    >
      {variant === 'matched' && <CheckCircle2 className="h-3 w-3 text-[#0D8A62]" />}
      {variant === 'unconfirmed' && <HelpCircle className="h-3 w-3 text-[#D97706]" />}
      <span>{label}</span>
    </span>
  );
}

export function ProgressRing({
  percentage,
  size = 64,
  strokeWidth = 6,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 70 ? '#075E46' : clamped >= 45 ? '#0D8A62' : '#D97706';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E8F4EE"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={prefersReducedMotion ? { strokeDashoffset: offset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute font-heading text-xs font-extrabold text-[#172B24]">
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#DDE7E1] bg-white p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F4EE] text-[#075E46]">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 font-heading text-base font-bold text-[#172B24]">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#64746C]">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-[#DC2626] sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function StatGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl border border-[#DDE7E1] bg-white p-5">
          <div className="h-3 w-24 rounded bg-[#E8F4EE]" />
          <div className="mt-4 h-7 w-16 rounded bg-[#E8F4EE]" />
          <div className="mt-2 h-3 w-32 rounded bg-[#F5F8F6]" />
        </div>
      ))}
    </div>
  );
}

export function CardListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-[#DDE7E1] bg-white p-5 space-y-3">
          <div className="flex justify-between gap-4">
            <div className="h-5 w-1/3 rounded bg-[#E8F4EE]" />
            <div className="h-5 w-20 rounded-full bg-[#E8F4EE]" />
          </div>
          <div className="h-4 w-1/2 rounded bg-[#F5F8F6]" />
          <div className="flex gap-2">
            <div className="h-6 w-16 rounded-lg bg-[#E8F4EE]" />
            <div className="h-6 w-20 rounded-lg bg-[#E8F4EE]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-[#DDE7E1]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-5 py-4 animate-pulse">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-48 rounded bg-[#E8F4EE]" />
            <div className="h-3 w-32 rounded bg-[#F5F8F6]" />
          </div>
          <div className="h-5 w-20 rounded-full bg-[#E8F4EE]" />
          <div className="h-8 w-20 rounded-xl bg-[#F5F8F6]" />
        </div>
      ))}
    </div>
  );
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  loadingLabel = 'Processing...',
  variant = 'primary',
  isPending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  loadingLabel?: string;
  variant?: 'primary' | 'danger';
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, isPending, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C24]/50 p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="font-heading text-lg font-bold text-[#172B24]">{title}</h3>
            <p className="text-sm leading-relaxed text-[#64746C]">{description}</p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isPending}
                onClick={onCancel}
                className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={onConfirm}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  variant === 'danger'
                    ? 'bg-[#DC2626] hover:bg-red-700'
                    : 'bg-[#075E46] hover:bg-[#0D8A62]'
                }`}
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {isPending ? loadingLabel : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

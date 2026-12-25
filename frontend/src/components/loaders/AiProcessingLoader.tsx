import { motion } from 'motion/react';
import { FileText, Sparkles } from 'lucide-react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';

export function AiProcessingLoader({
  statusLabel,
  subLabel = 'Checking status automatically',
}: {
  statusLabel: string;
  subLabel?: string;
}) {
  const { prefersReducedMotion } = useMotionPreferences();

  return (
    <div className="rounded-xl border border-[#075E46]/20 bg-[#E8F4EE]/50 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-9 items-center justify-center overflow-hidden rounded-lg border border-[#075E46]/25 bg-white text-[#075E46] shadow-xs">
            <FileText className="h-5 w-5" />
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                className="absolute inset-x-0 h-0.5 bg-[#0D8A62] shadow-[0_0_6px_#0D8A62]"
                animate={{ top: ['15%', '85%', '15%'] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#075E46]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{statusLabel}</span>
            </p>
            <p className="text-[11px] text-[#64746C]">{subLabel}</p>
          </div>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DDE7E1]">
        {prefersReducedMotion ? (
          <div className="h-full w-1/2 rounded-full bg-[#075E46]" />
        ) : (
          <motion.div
            className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#075E46] to-[#0D8A62]"
            animate={{ x: ['-100%', '300%'] }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
          />
        )}
      </div>
    </div>
  );
}

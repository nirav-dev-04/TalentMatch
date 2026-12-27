import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';

interface MobileJobFiltersProps {
  open: boolean;
  onClose: () => void;
  onClearAll: () => void;
  children: ReactNode;
}

export function MobileJobFilters({ open, onClose, onClearAll, children }: MobileJobFiltersProps) {
  const { prefersReducedMotion } = useMotionPreferences();

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#102C24]/50"
          />
          <motion.div
            initial={prefersReducedMotion ? false : { y: '100%' }}
            animate={{ y: 0 }}
            exit={prefersReducedMotion ? undefined : { y: '100%' }}
            transition={{ duration: 0.22 }}
            className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#DDE7E1] pb-3">
              <h3 className="font-heading text-base font-bold text-[#172720]">Filter Jobs</h3>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-[#64746C] hover:bg-[#F7F7F2]"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClearAll}
                className="flex-1 rounded-xl border border-[#DDE7E1] py-2.5 text-sm font-medium text-[#172720] cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-[#075E46] py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

import { Eye, EyeOff, Lock } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  rightLabelSlot?: React.ReactNode;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ id, label, error, rightLabelSlot, className = '', ...rest }, ref) => {
    const [visible, setVisible] = useState(false);
    const prefersReducedMotion = useReducedMotion();

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="block text-sm font-medium text-[#172B24]">
            {label}
          </label>
          {rightLabelSlot}
        </div>

        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
          <input
            ref={ref}
            id={id}
            type={visible ? 'text' : 'password'}
            className={`h-12 w-full rounded-xl border border-[#DDE7E1] bg-white pl-10 pr-11 text-sm text-[#172B24] placeholder:text-[#64746C]/70 transition-colors focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20 ${
              error ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''
            } ${className}`}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? `Hide ${label}` : `Show ${label}`}
            aria-pressed={visible}
            className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#64746C] transition-colors hover:bg-[#E8F4EE] hover:text-[#075E46] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] cursor-pointer"
          >
            <motion.span
              key={visible ? 'eye-off' : 'eye'}
              initial={prefersReducedMotion ? false : { opacity: 0.5, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center"
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </motion.span>
          </button>
        </div>

        {error && <p className="text-xs text-[#DC2626]">{error}</p>}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

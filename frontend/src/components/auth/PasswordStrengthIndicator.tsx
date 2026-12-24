import { Check, Circle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface PasswordStrengthIndicatorProps {
  password: string;
}

export function PasswordStrengthIndicator({ password }: PasswordStrengthIndicatorProps) {
  const prefersReducedMotion = useReducedMotion();

  const rules = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'Lowercase letter (a-z)', met: /[a-z]/.test(password) },
    { label: 'Number (0-9)', met: /[0-9]/.test(password) },
    { label: 'Special character (!@#$...)', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const metCount = rules.filter((r) => r.met).length;
  const percent = (metCount / rules.length) * 100;

  const strengthLabel =
    password.length === 0
      ? 'Enter a password'
      : metCount <= 2
      ? 'Weak'
      : metCount <= 4
      ? 'Fair'
      : 'Strong';

  const barColor =
    metCount <= 2
      ? 'bg-red-500'
      : metCount <= 4
      ? 'bg-[#D2AF70]'
      : 'bg-[#0D8A62]';

  return (
    <div className="space-y-2.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#64746C]">Password strength</span>
        <span
          className={`font-semibold ${
            metCount === 5
              ? 'text-[#075E46]'
              : metCount >= 3
              ? 'text-[#172B24]'
              : 'text-[#64746C]'
          }`}
        >
          {strengthLabel}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white border border-[#DDE7E1]">
        <motion.div
          animate={{ width: `${percent}%` }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
          className={`h-full rounded-full ${barColor}`}
        />
      </div>

      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={`flex items-center gap-1.5 text-[11px] ${
              rule.met ? 'font-medium text-[#075E46]' : 'text-[#64746C]'
            }`}
          >
            {rule.met ? (
              <Check className="h-3 w-3 shrink-0 text-[#0D8A62]" />
            ) : (
              <Circle className="h-2.5 w-2.5 shrink-0 text-[#DDE7E1]" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

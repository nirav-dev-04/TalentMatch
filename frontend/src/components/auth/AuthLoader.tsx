import { Loader2 } from 'lucide-react';
import { AnimatedLogo } from '../branding/AnimatedLogo';

export function AuthLoader({ label = 'Verifying your session...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F8F6] px-4 text-[#172B24]"
    >
      <AnimatedLogo variant="light" size="lg" />
      <div className="flex items-center gap-2.5 rounded-full border border-[#DDE7E1] bg-white px-4 py-2 text-xs font-medium text-[#64746C] shadow-xs">
        <Loader2 className="h-4 w-4 animate-spin text-[#075E46]" />
        <span>{label}</span>
      </div>
    </div>
  );
}

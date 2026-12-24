import { ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { TalentMatchLogo } from '../TalentMatchLogo';
import { AuthVisualPanel, type AuthVisualMode } from './AuthVisualPanel';

interface AuthLayoutProps {
  visualMode: AuthVisualMode;
  children: React.ReactNode;
}

export function AuthLayout({ visualMode, children }: AuthLayoutProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-[#F5F8F6] lg:grid lg:grid-cols-12">
      {/* Left Branded Visual Column (~50%) */}
      <div className="lg:col-span-6">
        <AuthVisualPanel mode={visualMode} />
      </div>

      {/* Right Form Column (~50%) */}
      <div className="flex min-h-screen flex-col justify-between bg-white px-4 py-8 sm:px-8 lg:col-span-6 lg:min-h-0 lg:px-12">
        {/* Compact Mobile Header */}
        <div className="flex items-center justify-between lg:hidden">
          <Link to="/" aria-label="TalentMatch Home">
            <TalentMatchLogo variant="light" size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#64746C] hover:text-[#075E46]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>

        {/* Centered Form Container (400-440px) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto my-auto w-full max-w-[440px] py-8"
        >
          {children}
        </motion.div>

        {/* Lightweight Footer Back to Homepage */}
        <div className="mx-auto flex w-full max-w-[440px] items-center justify-between border-t border-[#DDE7E1] pt-4 text-xs text-[#64746C]">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-medium text-[#64746C] transition-colors hover:text-[#075E46]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Homepage
          </Link>
          <Link to="/jobs" className="font-medium text-[#075E46] hover:underline">
            Browse Jobs
          </Link>
        </div>
      </div>
    </div>
  );
}

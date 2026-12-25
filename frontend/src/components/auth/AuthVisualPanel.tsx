import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, FileSearch, GitCompareArrows, Kanban, ShieldCheck } from 'lucide-react';
import { TalentMatchLogo } from '../TalentMatchLogo';

export type AuthVisualMode =
  | 'login'
  | 'login-recruiter'
  | 'register-candidate'
  | 'register-recruiter'
  | 'recovery';

interface AuthVisualPanelProps {
  mode: AuthVisualMode;
}

export function AuthVisualPanel({ mode }: AuthVisualPanelProps) {
  const prefersReducedMotion = useReducedMotion();

  const isRecovery = mode === 'recovery';
  const isLogin = mode === 'login';
  const isRecruiter = mode === 'register-recruiter' || mode === 'login-recruiter';

  const heading = isRecovery
    ? 'Protected account recovery.'
    : mode === 'login-recruiter'
    ? 'Hire with explainable intelligence.'
    : isLogin
    ? 'Your next opportunity starts here.'
    : mode === 'register-recruiter'
    ? 'Build high-performing teams faster.'
    : 'Build your future with TalentMatch.';

  const subtitle = isRecovery
    ? 'Time-limited identity reset tokens and session revocation keep your TalentMatch workspace secure.'
    : isRecruiter
    ? 'Publish verified roles, review deterministic AI match breakdowns, and run structured multi-round interviews.'
    : isLogin
    ? 'Discover meaningful careers, connect with verified employers, and track every application transparently.'
    : 'Create your candidate profile, parse your resume into structured skills, and discover verified roles.';

  const imageSrc = isRecovery ? '/images/auth-security.jpg' : '/images/auth-opportunity.jpg';
  const imageAlt = isRecovery
    ? 'Abstract emerald and gold geometric security shield illustration'
    : 'Abstract floating digital resume and skill matching 3D technology artwork';

  return (
    <div className="relative hidden h-full flex-col justify-between overflow-hidden bg-[#102C24] p-10 text-white lg:flex xl:p-14">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#0D8A62]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#075E46]/30 blur-3xl" />

      <div className="relative z-10">
        <TalentMatchLogo variant="dark" />
      </div>

      <div className="relative z-10 my-auto space-y-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-3"
          >
            <h2 className="font-heading text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              {heading}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-slate-300 xl:text-base">
              {subtitle}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Non-human 3D Artwork Card */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5"
        >
          <img
            src={imageSrc}
            alt={imageAlt}
            className="aspect-[16/10] w-full object-cover"
          />
        </motion.div>

        {/* Role-adaptive illustrative product indicators */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`cards-${mode}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-2 gap-3"
          >
            {isRecovery ? (
              <>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#D2AF70]">
                    <ShieldCheck className="h-4 w-4" />
                    Single-Use Token
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Cryptographic ASP.NET Core Identity reset protection
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E8F4EE]">
                    <CheckCircle2 className="h-4 w-4 text-[#0D8A62]" />
                    Session Revocation
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Active refresh tokens are revoked after password reset
                  </p>
                </div>
              </>
            ) : isRecruiter ? (
              <>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#D2AF70]">
                    <GitCompareArrows className="h-4 w-4" />
                    AI Match Insights
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Illustrative: 86% skill &amp; project evidence match
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E8F4EE]">
                    <Kanban className="h-4 w-4 text-[#0D8A62]" />
                    Hiring Pipeline
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Illustrative: Shortlisted → Interview → Offer
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#D2AF70]">
                    <FileSearch className="h-4 w-4" />
                    Resume Intelligence
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Illustrative: Skills, education &amp; projects extracted
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E8F4EE]">
                    <CheckCircle2 className="h-4 w-4 text-[#0D8A62]" />
                    Application Timeline
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Illustrative: Applied → Under Review → Shortlisted
                  </p>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="relative z-10 text-xs text-slate-400">
        Emerald Enterprise · AI-Assisted Recruitment &amp; ATS
      </p>
    </div>
  );
}

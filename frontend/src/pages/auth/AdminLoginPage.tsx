import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { TalentMatchLogo } from '../../components/TalentMatchLogo';
import { isPermittedReturnUrl, useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';

const adminLoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid administrator email.'),
  password: z.string().min(1, 'Password is required.'),
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [apiError, setApiError] = useState<string | null>(null);

  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const requestedReturnPath = fromState?.pathname
    ? `${fromState.pathname}${fromState.search ?? ''}`
    : undefined;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: AdminLoginFormValues) => {
    setApiError(null);
    try {
      const user = await login(values);
      if (user.role !== 'Admin') {
        await logout();
        setApiError(
          'Access denied. This portal is restricted to authorized TalentMatch administrators.'
        );
        return;
      }

      const target = isPermittedReturnUrl(requestedReturnPath, 'Admin')
        ? requestedReturnPath!
        : '/admin/dashboard';
      navigate(target, { replace: true });
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Invalid administrator credentials.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#102C24] text-white flex flex-col justify-center px-4 py-12">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="mx-auto w-full max-w-md space-y-6"
      >
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="TalentMatch Home" className="rounded-lg focus:outline-none">
            <TalentMatchLogo variant="dark" />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#E8F4EE]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D2AF70]" />
            Admin Console
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white text-[#172B24] shadow-2xl">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#075E46] via-[#0D8A62] to-[#D2AF70]" />
          <div className="p-7 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E1] bg-[#E8F4EE] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
                <ShieldCheck className="h-3 w-3" />
                Restricted Governance Access
              </span>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24]">
                Administrator Sign In
              </h1>
              <p className="text-sm text-[#64746C]">
                Sign in with your authorized administrator credentials to access platform governance.
              </p>
            </div>

          <AuthErrorMessage message={apiError} />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#172B24]">
                Administrator email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@talentmatch.local"
                  {...register('email')}
                  className={`h-12 w-full rounded-xl border border-[#DDE7E1] bg-white pl-10 pr-3.5 text-sm text-[#172B24] placeholder:text-[#64746C]/70 transition-colors focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20 ${
                    errors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''
                  }`}
                />
              </div>
              {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>

            <PasswordInput
              id="admin-password"
              label="Password"
              autoComplete="current-password"
              placeholder="Enter administrator password"
              error={errors.password?.message}
              {...register('password')}
            />

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102C24] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#075E46] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Sign In to Admin Console'
              )}
            </motion.button>
          </form>

          <div className="border-t border-[#DDE7E1] pt-4 flex items-center justify-between text-xs text-[#64746C]">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-semibold text-[#172B24] hover:text-[#075E46]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <Link to="/login" className="font-medium hover:text-[#075E46]">
              Candidate / Recruiter Login
            </Link>
          </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

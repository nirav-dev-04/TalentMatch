import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { AuthSuccessState } from '../../components/auth/AuthSuccessState';
import { TalentMatchLogo } from '../../components/TalentMatchLogo';
import { apiClient, extractApiErrorMessage } from '../../services/api';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const prefersReducedMotion = useReducedMotion();
  const [apiError, setApiError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const sendRecoveryRequest = async (email: string) => {
    setApiError(null);
    try {
      await apiClient.post('/api/auth/forgot-password', { email });
      setSubmittedEmail(email);
      setCooldownSeconds(45);
    } catch (error) {
      setApiError(
        extractApiErrorMessage(error, 'Unable to process password recovery request right now.')
      );
    }
  };

  const onSubmit = async (values: ForgotFormValues) => {
    await sendRecoveryRequest(values.email);
  };

  return (
    <AuthLayout visualMode="recovery">
      {submittedEmail ? (
        <AuthSuccessState
          variant="email"
          title="Check your email"
          description="If an account exists for this email address, password reset instructions have been sent. Please check your inbox and spam folder."
        >
          <AuthErrorMessage message={apiError} />
          <Link
            to="/login"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
          >
            Back to Sign In
          </Link>
          <button
            type="button"
            disabled={cooldownSeconds > 0 || isSubmitting}
            onClick={() => void sendRecoveryRequest(submittedEmail)}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#DDE7E1] bg-white px-4 text-xs font-semibold text-[#172B24] transition-colors hover:bg-[#F5F8F6] disabled:opacity-50 cursor-pointer"
          >
            {cooldownSeconds > 0
              ? `Resend email in ${cooldownSeconds}s`
              : 'Resend recovery email'}
          </button>
        </AuthSuccessState>
      ) : (
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="hidden lg:block pb-2">
              <TalentMatchLogo variant="light" size="sm" />
            </div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
              Forgot your password?
            </h1>
            <p className="text-sm leading-relaxed text-[#64746C]">
              Enter your registered email address and we will send you a time-limited link to
              reset your password.
            </p>
          </div>

          <AuthErrorMessage message={apiError} />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-[#172B24]">
                Registered email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className={`h-12 w-full rounded-xl border border-[#DDE7E1] bg-white pl-10 pr-3.5 text-sm text-[#172B24] placeholder:text-[#64746C]/70 transition-colors focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20 ${
                    errors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''
                  }`}
                />
              </div>
              {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending reset link...
                </>
              ) : (
                'Send Reset Link'
              )}
            </motion.button>
          </form>

          <p className="text-center text-sm text-[#64746C]">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[#075E46] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}

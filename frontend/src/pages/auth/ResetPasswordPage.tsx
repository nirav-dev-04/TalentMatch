import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { AuthSuccessState } from '../../components/auth/AuthSuccessState';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { PasswordStrengthIndicator } from '../../components/auth/PasswordStrengthIndicator';
import { TalentMatchLogo } from '../../components/TalentMatchLogo';
import { apiClient, extractApiErrorMessage } from '../../services/api';

const resetSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Password must include an uppercase letter.')
      .regex(/[a-z]/, 'Password must include a lowercase letter.')
      .regex(/[0-9]/, 'Password must include a number.')
      .regex(/[^A-Za-z0-9]/, 'Password must include a special character.'),
    confirmNewPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    message: 'Passwords do not match.',
    path: ['confirmNewPassword'],
  });

type ResetFormValues = z.infer<typeof resetSchema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const email = searchParams.get('email')?.trim() ?? '';
  const token = searchParams.get('token')?.trim() ?? '';

  const [apiError, setApiError] = useState<string | null>(null);
  const [invalidLink, setInvalidLink] = useState(!email || !token);
  const [resetSuccess, setResetSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmNewPassword: '' },
  });

  const newPasswordValue = watch('newPassword');

  const onSubmit = async (values: ResetFormValues) => {
    setApiError(null);
    try {
      await apiClient.post('/api/auth/reset-password', {
        email,
        token,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmNewPassword,
      });
      setResetSuccess(true);
    } catch (error: any) {
      const title = error?.response?.data?.title;
      if (title === 'INVALID_RESET_TOKEN') {
        setInvalidLink(true);
        return;
      }
      setApiError(extractApiErrorMessage(error, 'Unable to reset password. Please try again.'));
    }
  };

  return (
    <AuthLayout visualMode="recovery">
      {resetSuccess ? (
        <AuthSuccessState
          variant="success"
          title="Password reset successfully"
          description="Your password has been updated and previous sessions were revoked. Sign in using your new password."
        >
          <Link
            to="/login"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
          >
            Continue to Sign In
          </Link>
        </AuthSuccessState>
      ) : invalidLink ? (
        <AuthSuccessState
          variant="invalid"
          title="Invalid or expired reset link"
          description="This password reset link is missing, expired, or has already been used. Request a new link to continue."
        >
          <Link
            to="/forgot-password"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
          >
            Request New Reset Link
          </Link>
          <Link
            to="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#DDE7E1] bg-white px-4 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
          >
            Back to Sign In
          </Link>
        </AuthSuccessState>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="hidden lg:block pb-1">
              <TalentMatchLogo variant="light" size="sm" />
            </div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
              Set a new password
            </h1>
            <p className="text-sm text-[#64746C]">
              Create a strong new password for <span className="font-medium text-[#172B24]">{email}</span>.
            </p>
          </div>

          <AuthErrorMessage message={apiError} />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <PasswordInput
              id="newPassword"
              label="New password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />

            <PasswordStrengthIndicator password={newPasswordValue ?? ''} />

            <PasswordInput
              id="confirmNewPassword"
              label="Confirm new password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              error={errors.confirmNewPassword?.message}
              {...register('confirmNewPassword')}
            />

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Resetting password...
                </>
              ) : (
                'Reset Password'
              )}
            </motion.button>
          </form>

          <p className="text-center text-sm text-[#64746C]">
            <Link to="/login" className="font-semibold text-[#075E46] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { TalentMatchLogo } from '../../components/TalentMatchLogo';
import { getDashboardPathForRole, useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    try {
      const user = await login(values);
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Unable to sign in. Please check your credentials.'));
    }
  };

  return (
    <AuthLayout visualMode="login">
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="hidden lg:block pb-2">
            <TalentMatchLogo variant="light" size="sm" />
          </div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
            Welcome back
          </h1>
          <p className="text-sm text-[#64746C]">
            Sign in to continue to your TalentMatch workspace.
          </p>
        </div>

        <AuthErrorMessage message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-[#172B24]">
              Email address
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

          <PasswordInput
            id="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password?.message}
            rightLabelSlot={
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#075E46] hover:text-[#0D8A62] hover:underline"
              >
                Forgot password?
              </Link>
            }
            {...register('password')}
          />

          <motion.button
            type="submit"
            disabled={isSubmitting}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
            className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </motion.button>
        </form>

        <p className="text-center text-sm text-[#64746C]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#075E46] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

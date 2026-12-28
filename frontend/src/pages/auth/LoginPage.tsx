import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { PasswordInput } from '../../components/auth/PasswordInput';
import {
  getDashboardPathForRole,
  getLoginPathForRole,
  isPermittedReturnUrl,
  useAuth,
} from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage({ requiredRole = 'Candidate' }: { requiredRole?: 'Candidate' | 'Recruiter' }) {
  const { login, googleAuth, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [apiError, setApiError] = useState<string | null>(null);
  const [mismatchLoginPath, setMismatchLoginPath] = useState<string | null>(null);
  const [suggestRegisterPath, setSuggestRegisterPath] = useState<string | null>(null);

  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const requestedReturnPath = fromState?.pathname
    ? `${fromState.pathname}${fromState.search ?? ''}`
    : undefined;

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
    setMismatchLoginPath(null);
    setSuggestRegisterPath(null);
    try {
      const user = await login(values);

      if (user.role !== requiredRole) {
        const correctPath = getLoginPathForRole(user.role);
        await logout();
        setApiError(
          `This account is registered as ${user.role}. Please sign in through the ${user.role} login portal.`
        );
        setMismatchLoginPath(user.role === 'Admin' ? null : correctPath);
        return;
      }

      const target = isPermittedReturnUrl(requestedReturnPath, user.role)
        ? requestedReturnPath!
        : getDashboardPathForRole(user.role);
      navigate(target, { replace: true });
    } catch (error) {
      setApiError(
        extractApiErrorMessage(error, 'Unable to sign in. Please check your credentials.')
      );
    }
  };

  const handleGoogleLogin = async (idToken: string, nonce?: string) => {
    setApiError(null);
    setMismatchLoginPath(null);
    setSuggestRegisterPath(null);
    try {
      const user = await googleAuth({
        idToken,
        intent: 'login',
        role: requiredRole,
        nonce,
      });
      const target = isPermittedReturnUrl(requestedReturnPath, user.role)
        ? requestedReturnPath!
        : getDashboardPathForRole(user.role);
      navigate(target, { replace: true });
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      setApiError(
        extractApiErrorMessage(error, 'Unable to sign in with Google. Please try again.')
      );
      if (status === 404) {
        setSuggestRegisterPath(requiredRole === 'Recruiter' ? '/recruiter/register' : '/candidate/register');
      }
    }
  };

  const isRecruiter = requiredRole === 'Recruiter';
  const heading = isRecruiter ? 'Recruiter Sign In' : 'Candidate Sign In';
  const subtitle = isRecruiter
    ? 'Sign in to manage job postings, AI candidate matching, and hiring pipelines.'
    : 'Sign in to manage your profile, resumes, AI matches, and job applications.';

  return (
    <AuthLayout visualMode={isRecruiter ? 'login-recruiter' : 'login'}>
      <div className="space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E1] bg-[#E8F4EE] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
            {isRecruiter ? 'Recruiter Portal' : 'Candidate Portal'}
          </span>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
            {heading}
          </h1>
          <p className="text-sm text-[#64746C]">{subtitle}</p>
        </div>

        <AuthErrorMessage message={apiError} />
        {mismatchLoginPath && (
          <div className="text-xs">
            <Link to={mismatchLoginPath} className="font-semibold text-[#075E46] hover:underline">
              Go to the matching login page →
            </Link>
          </div>
        )}
        {suggestRegisterPath && (
          <div className="text-xs">
            <Link to={suggestRegisterPath} className="font-semibold text-[#075E46] hover:underline">
              Create your {requiredRole} account with Google →
            </Link>
          </div>
        )}

        <GoogleSignInButton
          mode="signin"
          onCredential={handleGoogleLogin}
          onError={(msg) => setApiError(msg)}
          disabled={isSubmitting}
        />

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#DDE7E1]" />
          <span className="mx-3 shrink-0 text-xs font-medium text-[#64746C]">
            or continue with email
          </span>
          <div className="flex-grow border-t border-[#DDE7E1]" />
        </div>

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

        <div className="space-y-2 border-t border-[#DDE7E1] pt-4 text-center text-sm text-[#64746C]">
          <p>
            {isRecruiter ? "Don't have a recruiter account?" : "Don't have an account?"}{' '}
            <Link
              to={isRecruiter ? '/recruiter/register' : '/candidate/register'}
              className="font-semibold text-[#075E46] hover:underline"
            >
              {isRecruiter ? 'Create Recruiter Account' : 'Create an account'}
            </Link>
          </p>
          <p className="text-xs">
            {isRecruiter ? 'Looking for a job?' : 'Looking to hire?'}{' '}
            <Link
              to={isRecruiter ? '/candidate/login' : '/recruiter/login'}
              className="font-semibold text-[#172B24] hover:text-[#075E46] hover:underline"
            >
              {isRecruiter ? 'Sign in as a candidate' : 'Sign in as a recruiter'}
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}

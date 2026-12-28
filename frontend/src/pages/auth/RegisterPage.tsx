import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail, User as UserIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { getDashboardPathForRole, useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
    email: z.string().trim().email('Please enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Password must include an uppercase letter.')
      .regex(/[a-z]/, 'Password must include a lowercase letter.')
      .regex(/[0-9]/, 'Password must include a number.')
      .regex(/[^A-Za-z0-9]/, 'Password must include a special character.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    role: z.enum(['Candidate', 'Recruiter']),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage({ fixedRole = 'Candidate' }: { fixedRole?: 'Candidate' | 'Recruiter' }) {
  const { register: registerUser, googleAuth } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: fixedRole,
    },
  });

  useEffect(() => {
    setValue('role', fixedRole);
  }, [fixedRole, setValue]);

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    try {
      const user = await registerUser({
        ...values,
        role: fixedRole,
      });
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Unable to create account. Please try again.'));
    }
  };

  const handleGoogleRegister = async (idToken: string, nonce?: string) => {
    setApiError(null);
    try {
      const user = await googleAuth({
        idToken,
        intent: 'register',
        role: fixedRole,
        nonce,
      });
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setApiError(
        extractApiErrorMessage(error, 'Unable to register with Google. Please try again.')
      );
    }
  };

  const isRecruiter = fixedRole === 'Recruiter';
  const heading = isRecruiter ? 'Create Recruiter Account' : 'Create Candidate Account';
  const subtitle = isRecruiter
    ? 'Set up your recruiter account to publish roles and review talent.'
    : 'Build your profile, upload your resume, and discover AI-matched roles.';

  return (
    <AuthLayout visualMode={isRecruiter ? 'register-recruiter' : 'register-candidate'}>
      <div className="space-y-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE7E1] bg-[#E8F4EE] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
            {isRecruiter ? 'Recruiter Portal' : 'Candidate Portal'}
          </span>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
            {heading}
          </h1>
          <p className="text-sm text-[#64746C]">{subtitle}</p>
        </div>

        <AuthErrorMessage message={apiError} />

        <GoogleSignInButton
          mode="signup"
          onCredential={handleGoogleRegister}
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="fullName" className="block text-sm font-medium text-[#172B24]">
              Full Name
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                {...register('fullName')}
                className={`h-12 w-full rounded-xl border border-[#DDE7E1] bg-white pl-10 pr-3.5 text-sm text-[#172B24] placeholder:text-[#64746C]/70 transition-colors focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20 ${
                  errors.fullName ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : ''
                }`}
              />
            </div>
            {errors.fullName && <p className="text-xs text-[#DC2626]">{errors.fullName.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-[#172B24]">
              Email Address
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

          <div className="space-y-1.5">
            <PasswordInput
              id="password"
              label="Password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              error={errors.password?.message}
              {...register('password')}
            />
            <p className="text-xs text-[#64746C]">
              Use 8+ characters, including uppercase, lowercase, a number, and a special character.
            </p>
          </div>

          <PasswordInput
            id="confirmPassword"
            label="Confirm Password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <motion.button
            type="submit"
            disabled={isSubmitting}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
            className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              `Create ${fixedRole} Account`
            )}
          </motion.button>
        </form>

        <div className="space-y-2 border-t border-[#DDE7E1] pt-4 text-center text-sm text-[#64746C]">
          <p>
            Already have an account?{' '}
            <Link
              to={isRecruiter ? '/recruiter/login' : '/candidate/login'}
              className="font-semibold text-[#075E46] hover:underline"
            >
              Sign in
            </Link>
          </p>
          <p className="text-xs">
            {isRecruiter ? 'Looking for a job?' : 'Hiring for your team?'}{' '}
            <Link
              to={isRecruiter ? '/candidate/register' : '/recruiter/register'}
              className="font-semibold text-[#172B24] hover:text-[#075E46] hover:underline"
            >
              {isRecruiter ? 'Register as a candidate' : 'Register as a recruiter'}
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}

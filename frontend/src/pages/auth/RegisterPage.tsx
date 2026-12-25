import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail, User as UserIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AuthErrorMessage } from '../../components/auth/AuthErrorMessage';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordInput } from '../../components/auth/PasswordInput';
import { PasswordStrengthIndicator } from '../../components/auth/PasswordStrengthIndicator';
import { RoleSelectionCard } from '../../components/auth/RoleSelectionCard';
import { TalentMatchLogo } from '../../components/TalentMatchLogo';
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
    role: z.enum(['Candidate', 'Recruiter'], {
      error: 'Please select Candidate or Recruiter.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage({ fixedRole }: { fixedRole?: 'Candidate' | 'Recruiter' }) {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const [apiError, setApiError] = useState<string | null>(null);

  const preselectedRole =
    fixedRole ??
    (searchParams.get('role')?.toLowerCase() === 'recruiter' ? 'Recruiter' : 'Candidate');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: preselectedRole,
    },
  });

  useEffect(() => {
    if (fixedRole) {
      setValue('role', fixedRole);
    }
  }, [fixedRole, setValue]);

  const selectedRole = fixedRole ?? watch('role');
  const passwordValue = watch('password');

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    try {
      const payload: RegisterFormValues = {
        ...values,
        role: fixedRole ?? values.role,
      };
      const user = await registerUser(payload);
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Unable to create account. Please try again.'));
    }
  };

  const heading =
    fixedRole === 'Candidate'
      ? 'Create Candidate Account'
      : fixedRole === 'Recruiter'
        ? 'Create Recruiter Account'
        : 'Create your account';

  const subtitle =
    fixedRole === 'Candidate'
      ? 'Build your profile, upload your resume, and discover AI-matched opportunities.'
      : fixedRole === 'Recruiter'
        ? 'Set up your company profile, publish roles, and evaluate top talent.'
        : 'Select your account type to get started with TalentMatch.';

  const loginPath =
    fixedRole === 'Candidate'
      ? '/candidate/login'
      : fixedRole === 'Recruiter'
        ? '/recruiter/login'
        : '/login';

  return (
    <AuthLayout
      visualMode={selectedRole === 'Recruiter' ? 'register-recruiter' : 'register-candidate'}
    >
      <div className="space-y-5">
        <div className="space-y-1.5">
          <div className="hidden lg:block pb-1">
            <TalentMatchLogo variant="light" size="sm" />
          </div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#172B24] sm:text-3xl">
            {heading}
          </h1>
          <p className="text-sm text-[#64746C]">{subtitle}</p>
        </div>

        <AuthErrorMessage message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {!fixedRole && (
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#172B24]">I am joining as</span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <RoleSelectionCard
                  role="Candidate"
                  selected={selectedRole === 'Candidate'}
                  onSelect={() => setValue('role', 'Candidate', { shouldValidate: true })}
                />
                <RoleSelectionCard
                  role="Recruiter"
                  selected={selectedRole === 'Recruiter'}
                  onSelect={() => setValue('role', 'Recruiter', { shouldValidate: true })}
                />
              </div>
              {errors.role && <p className="text-xs text-[#DC2626]">{errors.role.message}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="fullName" className="block text-sm font-medium text-[#172B24]">
              Full name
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
            autoComplete="new-password"
            placeholder="Create a strong password"
            error={errors.password?.message}
            {...register('password')}
          />

          <PasswordStrengthIndicator password={passwordValue ?? ''} />

          <PasswordInput
            id="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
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
                Creating account...
              </>
            ) : fixedRole ? (
              `Create ${fixedRole} Account`
            ) : (
              'Create Account'
            )}
          </motion.button>
        </form>

        <p className="text-center text-sm text-[#64746C]">
          Already have an account?{' '}
          <Link to={loginPath} className="font-semibold text-[#075E46] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

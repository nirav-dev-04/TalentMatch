import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, UserCheck } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/ui/ToastContext';
import { PageHeader, SemanticStatusBadge } from '../components/ui/EmeraldPrimitives';
import { PasswordInput } from '../components/auth/PasswordInput';
import { PasswordStrengthIndicator } from '../components/auth/PasswordStrengthIndicator';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[0-9]/, 'Must contain a number')
      .regex(/[^A-Za-z0-9]/, 'Must contain a special character'),
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export default function AccountSettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  const newPasswordValue = watch('newPassword') ?? '';

  const onSubmit = async (values: ChangePasswordForm) => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmNewPassword,
      });
      setStatusMessage('Password updated successfully.');
      showToast('Password updated successfully.', 'success');
      reset();
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to update password.');
      setErrorMessage(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Account Settings"
        description="Review your authenticated identity and keep your account security up to date."
      />

      {/* Identity Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 border-b border-[#DDE7E1] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">
              Account Identity
            </h2>
            <p className="text-xs text-[#64746C]">Authenticated TalentMatch profile details</p>
          </div>
        </div>

        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F5F8F6] p-3.5 border border-[#DDE7E1]">
            <dt className="text-xs font-medium text-[#64746C]">Full Name</dt>
            <dd className="mt-1 text-sm font-semibold text-[#172B24] font-['Manrope']">
              {user?.fullName || '—'}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F5F8F6] p-3.5 border border-[#DDE7E1]">
            <dt className="text-xs font-medium text-[#64746C]">Email Address</dt>
            <dd className="mt-1 text-sm font-medium text-[#172B24] truncate">
              {user?.email || '—'}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F5F8F6] p-3.5 border border-[#DDE7E1]">
            <dt className="text-xs font-medium text-[#64746C]">Workspace Role</dt>
            <dd className="mt-1.5">
              <SemanticStatusBadge status={user?.role ?? 'User'} />
            </dd>
          </div>
        </dl>
      </div>

      {/* Change Password Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 border-b border-[#DDE7E1] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">
              Change Password
            </h2>
            <p className="text-xs text-[#64746C]">
              Use a strong, unique password that you do not reuse on other services.
            </p>
          </div>
        </div>

        {statusMessage && (
          <div className="rounded-xl border border-emerald-200 bg-[#E8F4EE] p-3.5 text-sm text-[#075E46] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <PasswordInput
            id="currentPassword"
            label="Current Password"
            placeholder="Enter your current password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />

          <PasswordInput
            id="newPassword"
            label="New Password"
            placeholder="Create a strong new password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />

          {newPasswordValue.length > 0 && (
            <PasswordStrengthIndicator password={newPasswordValue} />
          )}

          <PasswordInput
            id="confirmNewPassword"
            label="Confirm New Password"
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            error={errors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0D8A62] transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Camera, CheckCircle2, KeyRound, Loader2, ShieldCheck, UserCheck } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api';
import { authService } from '../services/authService';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/ui/ToastContext';
import { PageHeader, SemanticStatusBadge } from '../components/ui/EmeraldPrimitives';
import { PasswordInput } from '../components/auth/PasswordInput';
import { PasswordStrengthIndicator } from '../components/auth/PasswordStrengthIndicator';
import { UserAvatar } from '../components/profile/UserAvatar';
import { AvatarUploadDialog } from '../components/profile/AvatarUploadDialog';
import { ConnectedAccounts } from '../components/profile/ConnectedAccounts';

const passwordRules = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Must contain an uppercase letter')
  .regex(/[a-z]/, 'Must contain a lowercase letter')
  .regex(/[0-9]/, 'Must contain a number')
  .regex(/[^A-Za-z0-9]/, 'Must contain a special character');

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordRules,
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });

const setPasswordSchema = z
  .object({
    newPassword: passwordRules,
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
type SetPasswordForm = z.infer<typeof setPasswordSchema>;

export default function AccountSettingsPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);

  const hasPassword = user?.hasPassword !== false;

  const {
    register: registerChange,
    handleSubmit: handleChangeSubmit,
    reset: resetChange,
    watch: watchChange,
    formState: { errors: changeErrors, isSubmitting: isChanging },
  } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  const {
    register: registerSet,
    handleSubmit: handleSetSubmit,
    reset: resetSet,
    watch: watchSet,
    formState: { errors: setErrors, isSubmitting: isSetting },
  } = useForm<SetPasswordForm>({
    resolver: zodResolver(setPasswordSchema),
  });

  const newChangePasswordValue = watchChange('newPassword') ?? '';
  const newSetPasswordValue = watchSet('newPassword') ?? '';

  const onChangePassword = async (values: ChangePasswordForm) => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await apiClient.post('/api/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmNewPassword,
      });
      setStatusMessage('Password updated successfully.');
      showToast('Password updated successfully.', 'success');
      resetChange();
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to update password.');
      setErrorMessage(msg);
      showToast(msg, 'error');
    }
  };

  const onSetPassword = async (values: SetPasswordForm) => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await authService.setPassword({
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmNewPassword,
      });
      await refreshUser();
      setStatusMessage('Local password set successfully. You can now sign in with email or Google.');
      showToast('Local password set successfully.', 'success');
      resetSet();
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to set password.');
      setErrorMessage(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Account Settings"
        description="Manage your profile photograph, connected sign-in providers, and account security."
      />

      {/* Identity & Avatar Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDE7E1] pb-4">
          <div className="flex items-center gap-4">
            <UserAvatar
              name={user?.fullName}
              avatarUrl={user?.avatarUrl}
              size="lg"
              variant={user?.role === 'Admin' ? 'dark' : 'light'}
            />
            <div>
              <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">
                {user?.fullName || 'Account Identity'}
              </h2>
              <p className="text-xs text-[#64746C]">{user?.email || 'Authenticated TalentMatch account'}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <SemanticStatusBadge status={user?.role ?? 'User'} />
                {user?.emailConfirmed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#075E46]">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Email
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAvatarDialogOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2 text-xs font-semibold text-[#172B24] transition-colors hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46]"
          >
            <Camera className="h-3.5 w-3.5" />
            {user?.hasCustomAvatar ? 'Change Photo' : 'Upload Photo'}
          </button>
        </div>

        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#F5F8F6] p-3.5 border border-[#DDE7E1]">
            <dt className="text-xs font-medium text-[#64746C] flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#075E46]" />
              Full Name
            </dt>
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
            <dt className="text-xs font-medium text-[#64746C]">Avatar Source</dt>
            <dd className="mt-1 text-sm font-semibold text-[#075E46]">
              {user?.hasCustomAvatar
                ? 'Custom Upload'
                : user?.googleAvatarUrl && user?.avatarPreference !== 'Initials'
                  ? 'Google Profile'
                  : 'Initials'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Connected Accounts (Candidate & Recruiter only; hidden for Admin) */}
      <ConnectedAccounts />

      {/* Password Management Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 border-b border-[#DDE7E1] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">
              {hasPassword ? 'Change Password' : 'Set Local Password'}
            </h2>
            <p className="text-xs text-[#64746C]">
              {hasPassword
                ? 'Use a strong, unique password that you do not reuse on other services.'
                : 'Your account currently signs in with Google. Set a password if you also want email sign-in.'}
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

        {hasPassword ? (
          <form onSubmit={handleChangeSubmit(onChangePassword)} className="space-y-4">
            <PasswordInput
              id="currentPassword"
              label="Current Password"
              placeholder="Enter your current password"
              autoComplete="current-password"
              error={changeErrors.currentPassword?.message}
              {...registerChange('currentPassword')}
            />

            <PasswordInput
              id="newPassword"
              label="New Password"
              placeholder="Create a strong new password"
              autoComplete="new-password"
              error={changeErrors.newPassword?.message}
              {...registerChange('newPassword')}
            />

            {newChangePasswordValue.length > 0 && (
              <PasswordStrengthIndicator password={newChangePasswordValue} />
            )}

            <PasswordInput
              id="confirmNewPassword"
              label="Confirm New Password"
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              error={changeErrors.confirmNewPassword?.message}
              {...registerChange('confirmNewPassword')}
            />

            <div className="pt-2">
              <button
                type="submit"
                disabled={isChanging}
                className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0D8A62] transition-colors cursor-pointer disabled:opacity-60"
              >
                {isChanging && <Loader2 className="w-4 h-4 animate-spin" />}
                {isChanging ? 'Updating Password...' : 'Update Password'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSetSubmit(onSetPassword)} className="space-y-4">
            <PasswordInput
              id="setNewPassword"
              label="New Password"
              placeholder="Create a strong password"
              autoComplete="new-password"
              error={setErrors.newPassword?.message}
              {...registerSet('newPassword')}
            />

            {newSetPasswordValue.length > 0 && (
              <PasswordStrengthIndicator password={newSetPasswordValue} />
            )}

            <PasswordInput
              id="setConfirmNewPassword"
              label="Confirm New Password"
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              error={setErrors.confirmNewPassword?.message}
              {...registerSet('confirmNewPassword')}
            />

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSetting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0D8A62] transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSetting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSetting ? 'Setting Password...' : 'Set Password'}
              </button>
            </div>
          </form>
        )}
      </div>

      <AvatarUploadDialog
        open={avatarDialogOpen}
        onClose={() => setAvatarDialogOpen(false)}
      />
    </div>
  );
}

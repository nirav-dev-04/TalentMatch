import { ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { extractApiErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';
import type { ConnectedAccounts } from '../../types/auth';
import { GoogleSignInButton } from '../auth/GoogleSignInButton';
import { PasswordInput } from '../auth/PasswordInput';

interface GoogleAccountLinkDialogProps {
  open: boolean;
  hasPassword: boolean;
  onClose: () => void;
  onLinked: (accounts: ConnectedAccounts) => void;
}

export function GoogleAccountLinkDialog({
  open,
  hasPassword,
  onClose,
  onLinked,
}: GoogleAccountLinkDialogProps) {
  const { prefersReducedMotion } = useMotionPreferences();
  const [currentPassword, setCurrentPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGoogleCredential = async (idToken: string, nonce?: string) => {
    setError(null);
    if (hasPassword && !currentPassword.trim()) {
      setError('Please enter your current password before selecting your Google account.');
      return;
    }

    try {
      const updated = await authService.linkGoogleAccount({
        idToken,
        nonce,
        currentPassword: hasPassword ? currentPassword : undefined,
      });
      setCurrentPassword('');
      onLinked(updated);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to link Google account.'));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#102C24]/50 backdrop-blur-[1px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="link-google-title"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 id="link-google-title" className="font-heading text-base font-bold text-[#172B24]">
                    Connect Google Account
                  </h3>
                  <p className="text-xs text-[#64746C]">
                    Verify your password, then authenticate with Google.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close connect Google dialog"
                className="cursor-pointer rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {hasPassword && (
                <PasswordInput
                  id="link-current-password"
                  label="Current TalentMatch Password"
                  placeholder="Enter your current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                  {error}
                </div>
              )}

              <GoogleSignInButton
                mode="signin"
                disabled={hasPassword && !currentPassword.trim()}
                onCredential={handleGoogleCredential}
                onError={(msg) => setError(msg)}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

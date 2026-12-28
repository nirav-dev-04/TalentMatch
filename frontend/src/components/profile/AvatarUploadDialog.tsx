import { Camera, Loader2, Sparkles, Trash2, Upload, User as UserIcon, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../features/auth/AuthContext';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { extractApiErrorMessage } from '../../services/api';
import { profileService } from '../../services/profileService';
import type { AvatarPreference } from '../../types/auth';
import { useToast } from '../ui/ToastContext';
import { UserAvatar } from './UserAvatar';

interface AvatarUploadDialogProps {
  open: boolean;
  onClose: () => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function AvatarUploadDialog({ open, onClose }: AvatarUploadDialogProps) {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const { prefersReducedMotion } = useMotionPreferences();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!user) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image size must not exceed 5 MB.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setError(null);
    setIsWorking(true);
    try {
      const updated = await profileService.uploadAvatar(selectedFile);
      updateUser(updated);
      showToast('Profile photo updated.', 'success');
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to upload profile photo.'));
    } finally {
      setIsWorking(false);
    }
  };

  const handleRemoveCustom = async () => {
    setError(null);
    setIsWorking(true);
    try {
      const updated = await profileService.deleteAvatar();
      updateUser(updated);
      showToast('Custom profile photo removed.', 'success');
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to remove profile photo.'));
    } finally {
      setIsWorking(false);
    }
  };

  const handlePreference = async (pref: AvatarPreference) => {
    setError(null);
    setIsWorking(true);
    try {
      const updated = await profileService.updateAvatarPreference(pref);
      updateUser(updated);
      showToast('Avatar display preference updated.', 'success');
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to update avatar preference.'));
    } finally {
      setIsWorking(false);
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
            aria-labelledby="avatar-dialog-title"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
                  <Camera className="h-4 w-4" />
                </span>
                <div>
                  <h3 id="avatar-dialog-title" className="font-heading text-base font-bold text-[#172B24]">
                    Profile Photograph
                  </h3>
                  <p className="text-xs text-[#64746C]">JPEG, PNG, or WebP up to 5 MB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close photo dialog"
                className="cursor-pointer rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center gap-4">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected profile preview"
                  className="h-28 w-28 rounded-full border-4 border-[#E8F4EE] object-cover"
                />
              ) : (
                <UserAvatar
                  name={user.fullName}
                  avatarUrl={user.avatarUrl}
                  size="profile"
                  className="border-4 border-[#E8F4EE]"
                />
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                disabled={isWorking}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2 text-xs font-semibold text-[#172B24] transition-colors hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46]"
              >
                <Upload className="h-3.5 w-3.5" />
                {user.hasCustomAvatar ? 'Choose Replacement Photo' : 'Choose Photo'}
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            {/* Source Switching Controls */}
            <div className="mt-5 space-y-2 border-t border-[#DDE7E1] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                Display Source
              </p>
              <div className="flex flex-wrap gap-2">
                {user.googleConnected && user.googleAvatarUrl && (
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={() => void handlePreference('Google')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      user.avatarPreference === 'Google'
                        ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                        : 'border-[#DDE7E1] bg-white text-[#172B24] hover:bg-[#F5F8F6]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Use Google Photo
                  </button>
                )}

                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => void handlePreference('Initials')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    user.avatarPreference === 'Initials'
                      ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                      : 'border-[#DDE7E1] bg-white text-[#172B24] hover:bg-[#F5F8F6]'
                  }`}
                >
                  <UserIcon className="h-3.5 w-3.5" />
                  Use Initials
                </button>

                {user.hasCustomAvatar && (
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={() => void handleRemoveCustom()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Custom Photo
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isWorking}
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-[#DDE7E1] px-4 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
              >
                Cancel
              </button>
              {selectedFile && (
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => void handleUpload()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60"
                >
                  {isWorking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Photo
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

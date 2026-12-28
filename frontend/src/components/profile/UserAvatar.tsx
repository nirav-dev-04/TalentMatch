import { useEffect, useState } from 'react';
import { resolveUserAvatarUrl } from '../../services/profileService';

export type UserAvatarSize = 'sm' | 'md' | 'lg' | 'profile';

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: UserAvatarSize;
  variant?: 'light' | 'dark';
  className?: string;
}

const SIZE_CLASSES: Record<UserAvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-22 w-22 text-2xl',
  profile: 'h-28 w-28 sm:h-32 sm:w-32 text-3xl',
};

function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? 'U';
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 'sm',
  variant = 'light',
  className = '',
}: UserAvatarProps) {
  const resolvedUrl = resolveUserAvatarUrl(avatarUrl);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(
    resolvedUrl ? 'loading' : 'error'
  );

  useEffect(() => {
    setStatus(resolvedUrl ? 'loading' : 'error');
  }, [resolvedUrl]);

  const initials = getInitials(name);
  const fallbackBg =
    variant === 'dark'
      ? 'bg-[#0D8A62] text-white ring-1 ring-white/20'
      : 'bg-[#075E46] text-white';

  const showImage = Boolean(resolvedUrl) && status !== 'error';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-heading font-bold select-none ${SIZE_CLASSES[size]} ${fallbackBg} ${className}`}
      aria-label={name ? `${name} avatar` : 'User avatar'}
    >
      {showImage ? (
        <>
          {status === 'loading' && (
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-pulse rounded-full bg-[#E8F4EE]/30"
            />
          )}
          <img
            src={resolvedUrl!}
            alt={name ? `${name}'s profile photo` : 'Profile photo'}
            referrerPolicy="no-referrer"
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`h-full w-full object-cover transition-opacity duration-200 ${
              status === 'loaded' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

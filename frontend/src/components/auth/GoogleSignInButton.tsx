import { Loader2, RefreshCw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGoogleAuthentication } from '../../hooks/useGoogleAuthentication';

interface GoogleSignInButtonProps {
  mode?: 'signin' | 'signup';
  onCredential: (idToken: string, nonce?: string) => Promise<void>;
  onError?: (message: string) => void;
  disabled?: boolean;
}

export function GoogleSignInButton({
  mode = 'signin',
  onCredential,
  onError,
  disabled = false,
}: GoogleSignInButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    clientId,
    isConfigured,
    isReady,
    configError,
    getCurrentNonce,
    refreshNonce,
  } = useGoogleAuthentication();

  const handleCredentialCallback = useCallback(
    async (response: { credential?: string }) => {
      if (inFlightRef.current || disabled) return;
      if (!response.credential) {
        onError?.('Google sign-in was cancelled or returned no credential.');
        return;
      }

      inFlightRef.current = true;
      setIsSubmitting(true);
      try {
        await onCredential(response.credential, getCurrentNonce());
      } finally {
        inFlightRef.current = false;
        setIsSubmitting(false);
        // Prepare a fresh one-time nonce for any subsequent retry
        await refreshNonce();
      }
    },
    [disabled, getCurrentNonce, onCredential, onError, refreshNonce]
  );

  useEffect(() => {
    if (!isReady || !isConfigured || !clientId || !buttonContainerRef.current) return;
    if (!window.google?.accounts?.id) return;

    const container = buttonContainerRef.current;
    container.innerHTML = '';

    const nonce = getCurrentNonce();
    window.google.accounts.id.initialize({
      client_id: clientId,
      nonce,
      auto_select: false,
      cancel_on_tap_outside: true,
      callback: (resp) => {
        void handleCredentialCallback(resp);
      },
    });

    const targetWidth = Math.min(380, Math.max(240, container.clientWidth || 340));
    window.google.accounts.id.renderButton(container, {
      theme: 'outline',
      size: 'large',
      text: mode === 'signup' ? 'signup_with' : 'continue_with',
      shape: 'rectangular',
      width: targetWidth,
      logo_alignment: 'left',
    });
  }, [clientId, getCurrentNonce, handleCredentialCallback, isConfigured, isReady, mode]);

  if (!isConfigured) {
    return (
      <div
        aria-label="Google sign-in unavailable"
        className="flex items-center justify-between gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2.5 text-xs text-[#64746C]"
      >
        <span>Google sign-in is not configured in this environment.</span>
        <span className="font-semibold text-[#075E46]">Use email</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative flex min-h-[44px] w-full items-center justify-center">
        <div
          ref={buttonContainerRef}
          className={`flex w-full justify-center transition-opacity ${
            isSubmitting || disabled ? 'pointer-events-none opacity-55' : ''
          }`}
        />

        {!isReady && !configError && (
          <div className="flex h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-white text-xs font-medium text-[#64746C]">
            <Loader2 className="h-4 w-4 animate-spin text-[#075E46]" />
            <span>Loading Google Sign-In...</span>
          </div>
        )}
      </div>

      {isSubmitting && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-2 text-xs font-medium text-[#075E46]"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Verifying Google account...</span>
        </motion.div>
      )}

      {configError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <span>{configError}</span>
          <button
            type="button"
            onClick={() => void refreshNonce()}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-amber-900 hover:underline"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}
    </div>
  );
}

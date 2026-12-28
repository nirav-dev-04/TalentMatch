import { useCallback, useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            nonce?: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: number;
              logo_alignment?: 'left' | 'center';
            }
          ) => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_ID = 'google-identity-services-script';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let scriptLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GIS_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Unable to load Google sign-in script.'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export function useGoogleAuthentication() {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
  const [isReady, setIsReady] = useState(false);
  const [isConfigured, setIsConfigured] = useState<boolean>(Boolean(clientId));
  const [configError, setConfigError] = useState<string | null>(null);
  const nonceRef = useRef<string | null>(null);

  const refreshNonce = useCallback(async () => {
    if (!clientId) {
      setIsConfigured(false);
      return null;
    }

    try {
      const data = await authService.getGoogleNonce();
      nonceRef.current = data.nonce;
      setIsConfigured(data.isConfigured && Boolean(clientId));
      if (!data.isConfigured) {
        setConfigError('Google sign-in is not configured on the server.');
      } else {
        setConfigError(null);
      }
      return data.nonce;
    } catch {
      setConfigError('Unable to initialize Google sign-in session.');
      return null;
    }
  }, [clientId]);

  useEffect(() => {
    let active = true;
    if (!clientId) {
      setIsConfigured(false);
      setIsReady(false);
      return;
    }

    async function init() {
      try {
        await Promise.all([loadGoogleIdentityScript(), refreshNonce()]);
        if (active) {
          setIsReady(true);
        }
      } catch (err) {
        if (active) {
          setConfigError(err instanceof Error ? err.message : 'Google sign-in unavailable.');
          setIsReady(false);
        }
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [clientId, refreshNonce]);

  return {
    clientId,
    isConfigured,
    isReady,
    configError,
    getCurrentNonce: () => nonceRef.current ?? undefined,
    refreshNonce,
  };
}

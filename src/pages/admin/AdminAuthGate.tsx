import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import {
  fetchAuthStatus,
  fetchGoogleAuthUrl,
  loginFallbackAdmin,
  setupFallbackAdmin,
} from '../../lib/api';
import type { AdminAuthStatus } from '../../types/domain';

interface AdminAuthGateProps {
  authStatus: AdminAuthStatus;
  onAuthenticated: () => void;
  onBackToSite: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  authStatus,
  onAuthenticated,
  onBackToSite,
}) => {
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState(authStatus.authorizedEmail || 'godrikuop@gmail.com');
  const [passcode, setPasscode] = useState('');
  const [submittingFallback, setSubmittingFallback] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(null);
        onAuthenticated();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(String(event.data.error || 'Google sign-in failed.'));
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [onAuthenticated]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setConnecting(true);
    try {
      const { url } = await fetchGoogleAuthUrl();
      const popup = window.open(url, 'rsyc_google_oauth', 'width=560,height=680');
      if (!popup) {
        setConnecting(false);
        setError('Popup was blocked by your browser. Please allow popups and click Sign in with Google again.');
        return;
      }
      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        try {
          const st = await fetchAuthStatus();
          if (st.authenticated) onAuthenticated();
        } catch {
          // ignore transient check failure
        }
      }, 500);
    } catch (err) {
      setConnecting(false);
      setError(err instanceof Error ? err.message : 'Unable to start Google OAuth.');
    }
  };

  const needsInitialClaim = !authStatus.fallbackEnvConfigured && !authStatus.fallbackPasscodeClaimed;

  const handleFallbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittingFallback(true);
    try {
      if (needsInitialClaim) {
        await setupFallbackAdmin(email, passcode);
      } else {
        await loginFallbackAdmin(email, passcode);
      }
      setPasscode('');
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmittingFallback(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D241B] text-[#FAF9F6] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 text-sm text-[#DFC07F] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Riddhi Siddhi Yatra Club</span>
        </button>

        <div className="rounded-2xl border border-[#C8A45D]/30 bg-[#143327] p-7 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D241B] border border-[#C8A45D]/40 text-[#DFC07F]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                Admin Dashboard Login
              </h1>
              <p className="text-xs text-[#DFC07F]">
                Restricted strictly to {authStatus.authorizedEmail}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-400/40 bg-red-950/60 px-4 py-3 text-xs leading-relaxed text-red-100"
            >
              {error}
            </div>
          )}

          {/* Primary Method: Google OAuth 2.0 */}
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={connecting || !authStatus.googleOAuthConfigured}
              className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#0D241B] hover:bg-[#FAF9F6] disabled:opacity-55 transition-colors cursor-pointer"
            >
              <Lock className="h-4 w-4 text-[#0D241B]" />
              <span>
                {connecting
                  ? 'Verifying with Google...'
                  : authStatus.googleOAuthConfigured
                  ? 'Sign in with Google (godrikuop@gmail.com)'
                  : 'Google OAuth (Configure Secrets to Enable)'}
              </span>
            </button>

            {!authStatus.googleOAuthConfigured && (
              <p className="text-[11px] leading-relaxed text-[#FAF9F6]/65">
                Add <span className="font-mono text-[#DFC07F]">GOOGLE_CLIENT_ID</span> &amp;{' '}
                <span className="font-mono text-[#DFC07F]">GOOGLE_CLIENT_SECRET</span> in Secrets with redirect URI{' '}
                <span className="font-mono text-white break-all">{window.location.origin}/auth/callback</span>.
              </p>
            )}
          </div>

          {/* Secure Server-Side Admin Passcode Fallback (for preview before Google OAuth secrets are set) */}
          <div className="mt-6 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[#DFC07F]">
              <KeyRound className="h-3.5 w-3.5" />
              <span>
                {needsInitialClaim
                  ? 'First-Run Admin Setup (Claim Local Admin Passcode)'
                  : 'Admin Passcode Access'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#FAF9F6]/70">
              {needsInitialClaim
                ? 'Set an initial admin passcode (min 8 characters) locked strictly to godrikuop@gmail.com to manage bookings & content immediately.'
                : 'Sign in with your verified admin passcode for godrikuop@gmail.com.'}
            </p>

            <form onSubmit={handleFallbackSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="admin-email" className="block text-xs text-[#FAF9F6]/80">
                  Authorized Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0D241B] px-3.5 text-sm font-mono text-white focus:border-[#C8A45D] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-passcode" className="block text-xs text-[#FAF9F6]/80">
                  {needsInitialClaim ? 'Choose Admin Passcode (8+ chars)' : 'Admin Passcode'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  minLength={needsInitialClaim ? 8 : 4}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter secure passcode"
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0D241B] px-3.5 text-sm text-white focus:border-[#C8A45D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingFallback}
                className="min-h-[46px] w-full rounded-xl bg-[#C8A45D] px-4 py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#DFC07F] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submittingFallback
                  ? 'Verifying...'
                  : needsInitialClaim
                  ? 'Claim Admin Access & Enter Dashboard'
                  : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

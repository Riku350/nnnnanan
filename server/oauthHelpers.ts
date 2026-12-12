import crypto from 'node:crypto';

export const AUTHORIZED_ADMIN_EMAIL = 'godrikuop@gmail.com';
export const STATE_COOKIE_NAME = 'rsyc_oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'rsyc_admin_session';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 1000;

interface PendingStateEntry {
  nonceHash: string;
  expiresAt: number;
}

export interface AdminSessionEntry {
  email: string;
  name: string;
  method: 'google-oauth' | 'fallback-passcode';
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __rsycPendingStates?: Map<string, PendingStateEntry>;
  __rsycAdminSessions?: Map<string, AdminSessionEntry>;
};

const pendingStates = (globalStore.__rsycPendingStates ??= new Map());
const sessions = (globalStore.__rsycAdminSessions ??= new Map());

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export function isAllowedRequestOrigin(
  originHeader: string | undefined,
  forwardedHost?: string | undefined,
  hostHeader?: string | undefined
): boolean {
  if (!originHeader) return false;
  try {
    const parsedOrigin = new URL(originHeader);
    if (originHeader === getExpectedOrigin()) return true;
    const reqHost = (forwardedHost || hostHeader || '').split(',')[0]?.trim();
    if (reqHost && parsedOrigin.host === reqHost) return true;
    return false;
  } catch {
    return false;
  }
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return false;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  return (
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf)
  );
}

export function createAdminSession(
  email: string,
  name: string,
  method: 'google-oauth' | 'fallback-passcode'
): string {
  if (email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
    throw new Error('Unauthorized admin email');
  }
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  const sessionId = crypto.randomBytes(32).toString('hex');
  sessions.set(sessionId, {
    email: AUTHORIZED_ADMIN_EMAIL,
    name: name || 'Prem Sagar Kushwaha (Admin)',
    method,
    expiresAt: now + SESSION_TTL_MS,
  });
  return sessionId;
}

export function getAdminSession(sessionId: string | undefined): AdminSessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  if (entry.email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteAdminSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function hashPasscode(passcode: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPasscode(passcode: string, expectedHash: string, salt: string): boolean {
  const actual = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Admin authentication verified for godrikuop@gmail.com. Closing window...'
    : 'Authentication failed or account unauthorized. You may close this window.';

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Riddhi Siddhi Yatra Club — Admin Sign In</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #0D241B; color: #FAF9F6; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
      .box { max-width: 400px; border: 1px solid rgba(200,164,93,0.35); border-radius: 16px; padding: 28px; background: #143327; }
      h1 { font-size: 18px; color: #DFC07F; margin: 0 0 10px; }
      p { font-size: 14px; color: #E2E8E5; margin: 0; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="box">
      <h1>Riddhi Siddhi Yatra Club</h1>
      <p>${statusText}</p>
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/admin';
        }
      })();
    </script>
  </body>
</html>`;
}

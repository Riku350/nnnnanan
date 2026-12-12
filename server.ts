import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  DEFAULT_SETTINGS,
  db,
  getAllBanners,
  getAllGallery,
  getAllPackages,
  getAllServices,
  getAllTestimonials,
  getSettings,
  logAudit,
} from './server/db.ts';
import {
  AUTHORIZED_ADMIN_EMAIL,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createAdminSession,
  createOAuthState,
  deleteAdminSession,
  getAdminSession,
  getRedirectUri,
  hashPasscode,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  verifyPasscode,
} from './server/oauthHelpers.ts';
import {
  ALLOWED_MEDIA_MIME,
  UPLOADS_DIR,
  deleteUploadedMedia,
  isR2Configured,
  saveUploadedMedia,
} from './server/storage.ts';
import type { AdminSessionEntry } from './server/oauthHelpers.ts';
import type { BookingRecord, BookingStatus } from './src/types/domain.ts';

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const VALID_STATUSES: ReadonlySet<BookingStatus> = new Set([
  'Pending',
  'Confirmed',
  'Rejected',
  'Completed',
]);

interface AdminRequest extends Request {
  adminSession?: AdminSessionEntry;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

// Sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.path}:${req.ip || 'unknown'}`;
    const now = Date.now();
    const list = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    list.push(now);
    rateBuckets.set(key, list);
    next();
  };
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MEDIA_MIME.has(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WebP, MP4, and WebM media files are allowed.'));
  },
});

// Realtime WebSocket broadcast registry
const wsClients = new Set<WebSocket>();
function broadcastRealtime(type: string, payload: unknown): void {
  const message = JSON.stringify({
    type,
    payload,
    timestamp: new Date().toISOString(),
  });
  for (const client of wsClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

function getBearerOrCookieSession(req: Request): { sessionId: string; session: AdminSessionEntry; viaCookie: boolean } | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const session = getAdminSession(token);
    if (session) return { sessionId: token, session, viaCookie: false };
  }
  const cookieSid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getAdminSession(cookieSid);
  if (cookieSid && session) return { sessionId: cookieSid, session, viaCookie: true };
  return null;
}

function requireAdmin(req: AdminRequest, res: Response, next: NextFunction): void {
  const auth = getBearerOrCookieSession(req);
  if (!auth || auth.session.email.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
    res.status(403).json({
      error: `Unauthorized. Administrative access is strictly restricted to ${AUTHORIZED_ADMIN_EMAIL}.`,
    });
    return;
  }
  // Enforce Origin CSRF validation when authenticating via SameSite=None cookie on mutations
  if (auth.viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.origin;
    const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'] : undefined;
    if (!isAllowedRequestOrigin(origin, forwardedHost, req.headers.host)) {
      res.status(403).json({ error: 'Forbidden request origin.' });
      return;
    }
  }
  req.adminSession = auth.session;
  next();
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function verifyTurnstileToken(token: string | undefined, ip: string | undefined): Promise<boolean> {
  const secret = process.env['TURNSTILE_SECRET_KEY'];
  if (!secret) return true;
  if (!token) return false;
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip) form.set('remoteip', ip);
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    const data = (await resp.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env['GOOGLE_CLIENT_ID'] && process.env['GOOGLE_CLIENT_SECRET']);
}

function hasClaimedFallbackPasscode(): boolean {
  const row = db
    .prepare('SELECT email FROM admin_credentials WHERE email = ?')
    .get(AUTHORIZED_ADMIN_EMAIL) as { email?: string } | undefined;
  return Boolean(row?.email);
}

// ============================================================================
// 1. STATIC UPLOADED MEDIA DELIVERY (Path-traversal confined + Video Range)
// ============================================================================
app.get('/uploads/:fileName', (req, res) => {
  const rawName = path.basename(req.params.fileName || '');
  if (!rawName || rawName.includes('..') || rawName.includes('/')) {
    res.status(400).send('Invalid file name');
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).send('Media not found');
    return;
  }
  res.sendFile(resolved);
});

// ============================================================================
// 2. PUBLIC CUSTOMER API (Every /api/* response strictly returns JSON)
// ============================================================================
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: 'sqlite', timestamp: new Date().toISOString() });
});

app.get('/api/public/bootstrap', (_req, res) => {
  res.json({
    services: getAllServices(),
    packages: getAllPackages(),
    gallery: getAllGallery(),
    banners: getAllBanners(true),
    testimonials: getAllTestimonials(true),
    settings: getSettings(),
  });
});

app.post('/api/bookings', createRateLimiter(15, 10 * 60 * 1000), async (req, res) => {
  try {
    const {
      serviceSlug,
      travelDate,
      customerName,
      customerPhone,
      peopleCount,
      notes,
      turnstileToken,
    } = req.body as {
      serviceSlug?: string;
      travelDate?: string;
      customerName?: string;
      customerPhone?: string;
      peopleCount?: number;
      notes?: string;
      turnstileToken?: string;
    };

    const turnstileValid = await verifyTurnstileToken(turnstileToken, req.ip);
    if (!turnstileValid) {
      res.status(400).json({ error: 'Spam verification failed. Please complete the Cloudflare Turnstile check.' });
      return;
    }

    const cleanSlug = String(serviceSlug || '').trim();
    const cleanDate = String(travelDate || '').trim();
    const cleanName = String(customerName || '').trim();
    const cleanPhone = String(customerPhone || '').replace(/\D/g, '');
    const count = Math.max(1, Math.min(50, Math.floor(Number(peopleCount || 1))));
    const cleanNotes = String(notes || '').trim().slice(0, 500);

    if (!cleanSlug) {
      res.status(400).json({ error: 'Please select a service or travel package.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      res.status(400).json({ error: 'Please select a valid travel date.' });
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 100) {
      res.status(400).json({ error: 'Please enter your full name (2–100 characters).' });
      return;
    }
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const svc = db.prepare('SELECT id, name, price, available FROM services WHERE slug = ?').get(cleanSlug) as
      | { id: string; name: string; price: number; available: number }
      | undefined;
    const pkg = svc
      ? undefined
      : (db.prepare('SELECT id, title, price, available FROM packages WHERE slug = ?').get(cleanSlug) as
          | { id: string; title: string; price: number; available: number }
          | undefined);

    if (!svc && !pkg) {
      res.status(404).json({ error: 'Selected service or package was not found.' });
      return;
    }
    if ((svc && !svc.available) || (pkg && !pkg.available)) {
      res.status(400).json({ error: 'This service is temporarily unavailable for booking.' });
      return;
    }

    const itemId = svc?.id || pkg?.id || null;
    const itemName = svc?.name || pkg?.title || cleanSlug;
    const unitPrice = svc?.price ?? pkg?.price ?? 0;
    const totalAmount = unitPrice * count;

    const bookingId = crypto.randomUUID();
    const year = new Date().getFullYear();
    let bookingCode = `RSYC-${year}-${crypto.randomInt(1000, 9999)}`;
    // Ensure uniqueness
    while (db.prepare('SELECT 1 FROM bookings WHERE booking_code = ?').get(bookingCode)) {
      bookingCode = `RSYC-${year}-${crypto.randomInt(10000, 99999)}`;
    }

    const insertTx = db.transaction(() => {
      db.prepare(
        `INSERT INTO bookings (
          id, booking_code, service_id, service_slug, service_name, travel_date,
          customer_name, customer_phone, people_count, unit_price, total_amount, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`
      ).run(
        bookingId,
        bookingCode,
        itemId,
        cleanSlug,
        itemName,
        cleanDate,
        cleanName,
        cleanPhone,
        count,
        unitPrice,
        totalAmount,
        cleanNotes
      );

      db.prepare(
        `INSERT INTO customers (id, name, phone, total_bookings, last_booking_at)
         VALUES (?, ?, ?, 1, datetime('now'))
         ON CONFLICT(phone) DO UPDATE SET
           name = excluded.name,
           total_bookings = total_bookings + 1,
           last_booking_at = datetime('now')`
      ).run(crypto.randomUUID(), cleanName, cleanPhone);

      db.prepare(
        `INSERT INTO payments (id, booking_id, booking_code, amount, method, status)
         VALUES (?, ?, ?, ?, 'UPI', 'Unpaid')`
      ).run(crypto.randomUUID(), bookingId, bookingCode, totalAmount);
    });
    insertTx();

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRecord;
    broadcastRealtime('booking:created', booking);
    res.status(201).json({ booking });
  } catch (err) {
    console.error('Booking submission error:', err);
    res.status(500).json({ error: 'Unable to process your booking right now. Please try again.' });
  }
});

app.get('/api/bookings/track', createRateLimiter(40, 5 * 60 * 1000), (req, res) => {
  const phone = String(req.query['phone'] || '').replace(/\D/g, '');
  const bookingCode = String(req.query['bookingCode'] || '').trim().toUpperCase();

  if (!phone && !bookingCode) {
    res.status(400).json({ error: 'Enter your mobile number or Booking ID to track bookings.' });
    return;
  }

  let rows: BookingRecord[] = [];
  if (phone && bookingCode) {
    rows = db
      .prepare(
        'SELECT * FROM bookings WHERE customer_phone = ? AND UPPER(booking_code) = ? ORDER BY created_at DESC'
      )
      .all(phone, bookingCode) as BookingRecord[];
  } else if (bookingCode) {
    rows = db
      .prepare('SELECT * FROM bookings WHERE UPPER(booking_code) = ? ORDER BY created_at DESC')
      .all(bookingCode) as BookingRecord[];
  } else {
    rows = db
      .prepare('SELECT * FROM bookings WHERE customer_phone = ? ORDER BY created_at DESC')
      .all(phone) as BookingRecord[];
  }

  res.json({ bookings: rows });
});

app.post('/api/contact', createRateLimiter(10, 10 * 60 * 1000), (req, res) => {
  const { name, phone, subject, message } = req.body as {
    name?: string;
    phone?: string;
    subject?: string;
    message?: string;
  };
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const cleanSubject = String(subject || 'General Inquiry').trim().slice(0, 120);
  const cleanMessage = String(message || '').trim().slice(0, 1000);

  if (cleanName.length < 2 || cleanPhone.length < 10 || cleanMessage.length < 5) {
    res.status(400).json({ error: 'Please fill your name, 10-digit mobile number, and message.' });
    return;
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO contact_inquiries (id, name, phone, subject, message)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, cleanName, cleanPhone, cleanSubject, cleanMessage);

  broadcastRealtime('inquiry:created', { id, name: cleanName, phone: cleanPhone, subject: cleanSubject });
  res.status(201).json({ ok: true, id });
});

// ============================================================================
// 3. ADMIN AUTHENTICATION (Google OAuth 2.0 + Server-Side godrikuop@gmail.com)
// ============================================================================
app.get('/api/auth/status', (req, res) => {
  const auth = getBearerOrCookieSession(req);
  res.json({
    authenticated: Boolean(auth),
    email: auth?.session.email ?? null,
    name: auth?.session.name ?? null,
    googleOAuthConfigured: isGoogleOAuthConfigured(),
    fallbackPasscodeClaimed: hasClaimedFallbackPasscode(),
    fallbackEnvConfigured: Boolean(process.env['ADMIN_FALLBACK_PASSCODE']),
    authorizedEmail: AUTHORIZED_ADMIN_EMAIL,
    r2Configured: isR2Configured(),
    turnstileConfigured: Boolean(process.env['TURNSTILE_SECRET_KEY']),
  });
});

app.get('/api/auth/url', (_req, res) => {
  const clientId = process.env['GOOGLE_CLIENT_ID'];
  if (!clientId) {
    res.status(500).json({
      error: 'GOOGLE_CLIENT_ID is not configured in Settings > Secrets yet.',
    });
    return;
  }
  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
    login_hint: AUTHORIZED_ADMIN_EMAIL,
    state,
  });
  res.json({ url: `${GOOGLE_AUTHORIZE_URL}?${params.toString()}` });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res.status(400).type('html').send(renderOAuthCallbackHtml(false, error || 'Invalid or expired OAuth state.'));
    return;
  }

  try {
    const tokenResp = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env['GOOGLE_CLIENT_ID'] || '',
        client_secret: process.env['GOOGLE_CLIENT_SECRET'] || '',
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json()) as { access_token?: string; error?: string };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error || 'Google token exchange failed');
    }

    const userResp = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userInfo = (await userResp.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    const verifiedEmail = (userInfo.email || '').toLowerCase();
    if (!userResp.ok || !userInfo.email_verified || verifiedEmail !== AUTHORIZED_ADMIN_EMAIL) {
      res
        .status(403)
        .type('html')
        .send(
          renderOAuthCallbackHtml(
            false,
            `Access denied. Only ${AUTHORIZED_ADMIN_EMAIL} is authorized to access this Admin Panel.`
          )
        );
      return;
    }

    const sessionId = createAdminSession(verifiedEmail, userInfo.name || 'Admin', 'google-oauth');
    logAudit(verifiedEmail, 'LOGIN', 'admin', verifiedEmail, 'Authenticated via Google OAuth');
    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Google OAuth sign-in failed.'));
  }
});

// First-run setup/claim route (strictly scoped to godrikuop@gmail.com; locked once claimed or env configured)
app.post('/api/auth/setup-fallback', createRateLimiter(10, 15 * 60 * 1000), (req, res) => {
  if (process.env['ADMIN_FALLBACK_PASSCODE'] || hasClaimedFallbackPasscode()) {
    res.status(409).json({ error: 'Admin passcode is already configured.' });
    return;
  }
  const { email, passcode } = req.body as { email?: string; passcode?: string };
  if ((email || '').trim().toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
    res.status(403).json({ error: `Only ${AUTHORIZED_ADMIN_EMAIL} can claim administrative access.` });
    return;
  }
  if (!passcode || passcode.length < 8) {
    res.status(400).json({ error: 'Passcode must be at least 8 characters long.' });
    return;
  }
  const { hash, salt } = hashPasscode(passcode);
  db.prepare(
    'INSERT INTO admin_credentials (email, password_hash, salt) VALUES (?, ?, ?)'
  ).run(AUTHORIZED_ADMIN_EMAIL, hash, salt);

  const sessionId = createAdminSession(AUTHORIZED_ADMIN_EMAIL, 'Prem Sagar Kushwaha', 'fallback-passcode');
  logAudit(AUTHORIZED_ADMIN_EMAIL, 'SETUP_PASSCODE', 'admin', AUTHORIZED_ADMIN_EMAIL, 'Claimed initial admin passcode');
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ ok: true, token: sessionId, email: AUTHORIZED_ADMIN_EMAIL });
});

app.post('/api/auth/fallback-login', createRateLimiter(10, 15 * 60 * 1000), (req, res) => {
  const { email, passcode } = req.body as { email?: string; passcode?: string };
  if ((email || '').trim().toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
    res.status(403).json({ error: `Unauthorized email. Only ${AUTHORIZED_ADMIN_EMAIL} is allowed.` });
    return;
  }
  if (!passcode) {
    res.status(400).json({ error: 'Please enter your admin passcode.' });
    return;
  }

  const envPasscode = process.env['ADMIN_FALLBACK_PASSCODE'];
  let valid = false;
  if (envPasscode) {
    const a = Buffer.from(passcode, 'utf8');
    const b = Buffer.from(envPasscode, 'utf8');
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else {
    const row = db
      .prepare('SELECT password_hash, salt FROM admin_credentials WHERE email = ?')
      .get(AUTHORIZED_ADMIN_EMAIL) as { password_hash: string; salt: string } | undefined;
    if (row) {
      valid = verifyPasscode(passcode, row.password_hash, row.salt);
    }
  }

  if (!valid) {
    res.status(401).json({ error: 'Invalid admin passcode.' });
    return;
  }

  const sessionId = createAdminSession(AUTHORIZED_ADMIN_EMAIL, 'Prem Sagar Kushwaha', 'fallback-passcode');
  logAudit(AUTHORIZED_ADMIN_EMAIL, 'LOGIN', 'admin', AUTHORIZED_ADMIN_EMAIL, 'Authenticated via admin passcode');
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ ok: true, token: sessionId, email: AUTHORIZED_ADMIN_EMAIL });
});

app.post('/api/auth/logout', (req, res) => {
  const auth = getBearerOrCookieSession(req);
  if (auth?.viaCookie) {
    const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'] : undefined;
    if (!isAllowedRequestOrigin(req.headers.origin, forwardedHost, req.headers.host)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
  }
  if (auth) {
    deleteAdminSession(auth.sessionId);
  }
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// ============================================================================
// 4. PROTECTED ADMIN API (Server-verified godrikuop@gmail.com only)
// ============================================================================
app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
  const counts = db
    .prepare(
      `SELECT
        COUNT(*) as totalBookings,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pendingBookings,
        SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmedBookings,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completedBookings,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejectedBookings,
        COALESCE(SUM(CASE WHEN status IN ('Confirmed', 'Completed') THEN total_amount ELSE 0 END), 0) as confirmedRevenue
       FROM bookings`
    )
    .get() as Record<string, number>;

  const customerCount = (db.prepare('SELECT COUNT(*) as c FROM customers').get() as { c: number }).c;
  const recentBookings = db
    .prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 8')
    .all() as BookingRecord[];
  const popularServices = db
    .prepare(
      `SELECT service_name, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue
       FROM bookings GROUP BY service_name ORDER BY count DESC LIMIT 6`
    )
    .all() as Array<{ service_name: string; count: number; revenue: number }>;

  res.json({
    totalBookings: Number(counts.totalBookings || 0),
    pendingBookings: Number(counts.pendingBookings || 0),
    confirmedBookings: Number(counts.confirmedBookings || 0),
    completedBookings: Number(counts.completedBookings || 0),
    rejectedBookings: Number(counts.rejectedBookings || 0),
    totalCustomers: Number(customerCount || 0),
    confirmedRevenue: Number(counts.confirmedRevenue || 0),
    recentBookings,
    statusBreakdown: [
      { status: 'Pending', count: Number(counts.pendingBookings || 0) },
      { status: 'Confirmed', count: Number(counts.confirmedBookings || 0) },
      { status: 'Completed', count: Number(counts.completedBookings || 0) },
      { status: 'Rejected', count: Number(counts.rejectedBookings || 0) },
    ],
    popularServices,
  });
});

app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  const q = String(req.query['q'] || '').trim();
  const status = String(req.query['status'] || '').trim();
  const filter = String(req.query['filter'] || '').trim();

  const clauses: string[] = [];
  const params: unknown[] = [];

  if (status && VALID_STATUSES.has(status as BookingStatus)) {
    clauses.push('status = ?');
    params.push(status);
  }
  if (filter === 'today') {
    clauses.push("(date(created_at) = date('now') OR travel_date = date('now'))");
  }
  if (q) {
    const like = `%${q}%`;
    clauses.push('(customer_phone LIKE ? OR UPPER(booking_code) LIKE UPPER(?) OR customer_name LIKE ? OR service_name LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const bookings = db
    .prepare(`SELECT * FROM bookings ${where} ORDER BY created_at DESC`)
    .all(...params) as BookingRecord[];
  res.json({ bookings });
});

app.patch('/api/admin/bookings/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  const { status, admin_notes } = req.body as { status?: BookingStatus; admin_notes?: string };
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRecord | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }

  const nextStatus = status && VALID_STATUSES.has(status) ? status : existing.status;
  const nextNotes = admin_notes !== undefined ? String(admin_notes).slice(0, 500) : existing.admin_notes;

  db.prepare(
    `UPDATE bookings SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextStatus, nextNotes, id);

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRecord;
  logAudit(
    req.adminSession!.email,
    'UPDATE_BOOKING',
    'booking',
    updated.booking_code,
    `Status changed ${existing.status} -> ${nextStatus}`
  );
  broadcastRealtime('booking:updated', updated);
  res.json({ booking: updated });
});

app.delete('/api/admin/bookings/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT booking_code FROM bookings WHERE id = ?').get(id) as
    | { booking_code: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
  logAudit(req.adminSession!.email, 'DELETE_BOOKING', 'booking', existing.booking_code, 'Deleted booking record');
  broadcastRealtime('booking:deleted', { id, booking_code: existing.booking_code });
  res.json({ ok: true });
});

app.get('/api/admin/bookings/export.csv', requireAdmin, (req: AdminRequest, res) => {
  const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all() as BookingRecord[];
  const escapeCsv = (val: unknown): string => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const header = [
    'Booking ID',
    'Service',
    'Travel Date',
    'Customer Name',
    'Mobile Number',
    'People',
    'Unit Price (INR)',
    'Total Amount (INR)',
    'Status',
    'Notes',
    'Created At',
  ];
  const lines = [
    header.join(','),
    ...bookings.map((b) =>
      [
        b.booking_code,
        b.service_name,
        b.travel_date,
        b.customer_name,
        b.customer_phone,
        b.people_count,
        b.unit_price,
        b.total_amount,
        b.status,
        b.notes,
        b.created_at,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  logAudit(req.adminSession!.email, 'EXPORT_BOOKINGS', 'booking', 'all', `Exported ${bookings.length} records`);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="riddhi-siddhi-bookings.csv"');
  res.send(lines.join('\n'));
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const customers = db.prepare('SELECT * FROM customers ORDER BY last_booking_at DESC').all();
  res.json({ customers });
});

app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
  const inquiries = db.prepare('SELECT * FROM contact_inquiries ORDER BY created_at DESC').all();
  res.json({ inquiries });
});

app.get('/api/admin/audit-logs', requireAdmin, (_req, res) => {
  const logs = db.prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 100').all();
  res.json({ logs });
});

// --- Media Upload (Cloudflare R2 or validated local disk) ---
app.post('/api/admin/upload', requireAdmin, (req: AdminRequest, res) => {
  upload.single('file')(req, res, async (err: unknown) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'File upload failed.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file provided.' });
      return;
    }
    try {
      const saved = await saveUploadedMedia(req.file.buffer, req.file.mimetype);
      logAudit(
        req.adminSession!.email,
        'UPLOAD_MEDIA',
        'media',
        saved.r2Key,
        `Uploaded ${saved.mediaType} to ${saved.storage}`
      );
      res.json(saved);
    } catch (uploadErr) {
      res.status(400).json({ error: uploadErr instanceof Error ? uploadErr.message : 'Media validation failed.' });
    }
  });
});

// --- Services CRUD ---
app.post('/api/admin/services', requireAdmin, (req: AdminRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const name = String(body.name || '').trim();
  const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const imageUrl = String(body.image_url || '').trim();
  if (!name || !slug || !isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Provide a valid service name, slug, and safe image URL.' });
    return;
  }
  const id = `svc-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO services (
      id, slug, category, name, subtitle, description, price, price_unit, duration, location,
      highlights_json, inclusions_json, image_url, available, featured, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    slug,
    String(body.category || 'adventure'),
    name,
    String(body.subtitle || ''),
    String(body.description || ''),
    Math.max(0, Number(body.price || 0)),
    String(body.price_unit || 'per person'),
    String(body.duration || ''),
    String(body.location || 'Rishikesh'),
    JSON.stringify(Array.isArray(body.highlights) ? body.highlights : []),
    JSON.stringify(Array.isArray(body.inclusions) ? body.inclusions : []),
    imageUrl || '/src/assets/images/hero_rishikesh_ganga_1797088235948.jpg',
    body.available === false ? 0 : 1,
    body.featured ? 1 : 0,
    Number(body.sort_order || 20)
  );
  logAudit(req.adminSession!.email, 'CREATE_SERVICE', 'service', id, `Created service ${name}`);
  const services = getAllServices();
  broadcastRealtime('catalog:updated', { entity: 'services' });
  res.status(201).json({ services });
});

app.put('/api/admin/services/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  const body = req.body as Record<string, unknown>;
  const imageUrl = String(body.image_url || '').trim();
  if (!isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }
  const result = db
    .prepare(
      `UPDATE services SET
        name = ?, subtitle = ?, description = ?, price = ?, price_unit = ?,
        duration = ?, location = ?, highlights_json = ?, inclusions_json = ?,
        image_url = ?, available = ?, featured = ?, category = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .run(
      String(body.name || ''),
      String(body.subtitle || ''),
      String(body.description || ''),
      Math.max(0, Number(body.price || 0)),
      String(body.price_unit || 'per person'),
      String(body.duration || ''),
      String(body.location || ''),
      JSON.stringify(Array.isArray(body.highlights) ? body.highlights : []),
      JSON.stringify(Array.isArray(body.inclusions) ? body.inclusions : []),
      imageUrl,
      body.available ? 1 : 0,
      body.featured ? 1 : 0,
      String(body.category || 'adventure'),
      id
    );
  if (result.changes === 0) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }
  logAudit(req.adminSession!.email, 'UPDATE_SERVICE', 'service', id, `Updated ${String(body.name)} (₹${body.price})`);
  broadcastRealtime('catalog:updated', { entity: 'services', id });
  res.json({ services: getAllServices() });
});

app.delete('/api/admin/services/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  logAudit(req.adminSession!.email, 'DELETE_SERVICE', 'service', id, 'Deleted service');
  broadcastRealtime('catalog:updated', { entity: 'services', id });
  res.json({ services: getAllServices() });
});

// --- Packages CRUD ---
app.post('/api/admin/packages', requireAdmin, (req: AdminRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const title = String(body.title || '').trim();
  const slug = String(body.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const imageUrl = String(body.image_url || '/src/assets/images/service_char_dham_yatra_1797088231312.jpg').trim();
  if (!title || !isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Package title and safe image URL are required.' });
    return;
  }
  const id = `pkg-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO packages (
      id, slug, title, duration, price, original_price, category, summary,
      inclusions_json, image_url, available, featured, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    slug,
    title,
    String(body.duration || '2 Days / 1 Night'),
    Math.max(0, Number(body.price || 0)),
    body.original_price ? Number(body.original_price) : null,
    String(body.category || 'Combo Package'),
    String(body.summary || ''),
    JSON.stringify(Array.isArray(body.inclusions) ? body.inclusions : []),
    imageUrl,
    body.available === false ? 0 : 1,
    body.featured === false ? 0 : 1,
    Number(body.sort_order || 10)
  );
  logAudit(req.adminSession!.email, 'CREATE_PACKAGE', 'package', id, `Created package ${title}`);
  broadcastRealtime('catalog:updated', { entity: 'packages' });
  res.status(201).json({ packages: getAllPackages() });
});

app.put('/api/admin/packages/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  const body = req.body as Record<string, unknown>;
  const imageUrl = String(body.image_url || '').trim();
  if (!isSafeUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }
  db.prepare(
    `UPDATE packages SET
      title = ?, duration = ?, price = ?, original_price = ?, category = ?,
      summary = ?, inclusions_json = ?, image_url = ?, available = ?, featured = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    String(body.title || ''),
    String(body.duration || ''),
    Math.max(0, Number(body.price || 0)),
    body.original_price ? Number(body.original_price) : null,
    String(body.category || 'Combo Package'),
    String(body.summary || ''),
    JSON.stringify(Array.isArray(body.inclusions) ? body.inclusions : []),
    imageUrl,
    body.available ? 1 : 0,
    body.featured ? 1 : 0,
    id
  );
  logAudit(req.adminSession!.email, 'UPDATE_PACKAGE', 'package', id, `Updated package ${String(body.title)}`);
  broadcastRealtime('catalog:updated', { entity: 'packages', id });
  res.json({ packages: getAllPackages() });
});

app.delete('/api/admin/packages/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM packages WHERE id = ?').run(id);
  logAudit(req.adminSession!.email, 'DELETE_PACKAGE', 'package', id, 'Deleted package');
  broadcastRealtime('catalog:updated', { entity: 'packages', id });
  res.json({ packages: getAllPackages() });
});

// --- Banners CRUD ---
app.get('/api/admin/banners', requireAdmin, (_req, res) => {
  res.json({ banners: getAllBanners(false) });
});

app.post('/api/admin/banners', requireAdmin, (req: AdminRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const title = String(body.title || '').trim();
  const mediaUrl = String(body.media_url || '').trim();
  if (!title || !mediaUrl || !isSafeUrl(mediaUrl)) {
    res.status(400).json({ error: 'Banner title and valid media URL are required.' });
    return;
  }
  const id = `banner-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO banners (id, title, subtitle, cta_text, cta_target, media_type, media_url, r2_key, active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    title,
    String(body.subtitle || ''),
    String(body.cta_text || 'Explore Now'),
    String(body.cta_target || '/travel-packages'),
    body.media_type === 'video' ? 'video' : 'image',
    mediaUrl,
    String(body.r2_key || ''),
    body.active === false ? 0 : 1,
    Number(body.sort_order || 1)
  );
  logAudit(req.adminSession!.email, 'CREATE_BANNER', 'banner', id, `Added banner ${title}`);
  broadcastRealtime('catalog:updated', { entity: 'banners' });
  res.status(201).json({ banners: getAllBanners(false) });
});

app.put('/api/admin/banners/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  const body = req.body as Record<string, unknown>;
  const mediaUrl = String(body.media_url || '').trim();
  if (!isSafeUrl(mediaUrl)) {
    res.status(400).json({ error: 'Invalid media URL.' });
    return;
  }
  db.prepare(
    `UPDATE banners SET title = ?, subtitle = ?, cta_text = ?, cta_target = ?, media_type = ?, media_url = ?, active = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    String(body.title || ''),
    String(body.subtitle || ''),
    String(body.cta_text || 'Book Now'),
    String(body.cta_target || '/river-rafting'),
    body.media_type === 'video' ? 'video' : 'image',
    mediaUrl,
    body.active ? 1 : 0,
    id
  );
  logAudit(req.adminSession!.email, 'UPDATE_BANNER', 'banner', id, `Updated banner ${String(body.title)}`);
  broadcastRealtime('catalog:updated', { entity: 'banners', id });
  res.json({ banners: getAllBanners(false) });
});

app.delete('/api/admin/banners/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM banners WHERE id = ?').run(id);
  logAudit(req.adminSession!.email, 'DELETE_BANNER', 'banner', id, 'Deleted banner');
  broadcastRealtime('catalog:updated', { entity: 'banners', id });
  res.json({ banners: getAllBanners(false) });
});

// --- Gallery CRUD ---
app.post('/api/admin/gallery', requireAdmin, (req: AdminRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const title = String(body.title || '').trim();
  const mediaUrl = String(body.media_url || '').trim();
  if (!title || !mediaUrl || !isSafeUrl(mediaUrl)) {
    res.status(400).json({ error: 'Title and valid media URL are required.' });
    return;
  }
  const id = `gal-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO gallery (id, title, category, media_type, media_url, r2_key, caption, featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    title,
    String(body.category || 'Adventure'),
    body.media_type === 'video' ? 'video' : 'image',
    mediaUrl,
    String(body.r2_key || ''),
    String(body.caption || ''),
    body.featured ? 1 : 0
  );
  logAudit(req.adminSession!.email, 'CREATE_GALLERY', 'gallery', id, `Uploaded ${String(body.media_type || 'image')}: ${title}`);
  broadcastRealtime('gallery:updated', { entity: 'gallery' });
  res.status(201).json({ gallery: getAllGallery() });
});

app.delete('/api/admin/gallery/:id', requireAdmin, async (req: AdminRequest, res) => {
  const { id } = req.params;
  const row = db.prepare('SELECT r2_key, media_url FROM gallery WHERE id = ?').get(id) as
    | { r2_key: string; media_url: string }
    | undefined;
  if (row) {
    await deleteUploadedMedia(row.r2_key, row.media_url);
  }
  db.prepare('DELETE FROM gallery WHERE id = ?').run(id);
  logAudit(req.adminSession!.email, 'DELETE_GALLERY', 'gallery', id, 'Removed gallery item');
  broadcastRealtime('gallery:updated', { entity: 'gallery', id });
  res.json({ gallery: getAllGallery() });
});

// --- Testimonials CRUD ---
app.get('/api/admin/testimonials', requireAdmin, (_req, res) => {
  res.json({ testimonials: getAllTestimonials(false) });
});

app.post('/api/admin/testimonials', requireAdmin, (req: AdminRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const authorName = String(body.author_name || '').trim();
  const quote = String(body.quote || '').trim();
  if (!authorName || !quote) {
    res.status(400).json({ error: 'Author name and testimonial quote are required.' });
    return;
  }
  const id = `test-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO testimonials (id, author_name, author_city, trip_taken, rating, quote, featured)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    authorName,
    String(body.author_city || ''),
    String(body.trip_taken || ''),
    Math.max(1, Math.min(5, Number(body.rating || 5))),
    quote,
    body.featured === false ? 0 : 1
  );
  logAudit(req.adminSession!.email, 'CREATE_TESTIMONIAL', 'testimonial', id, `Added testimonial by ${authorName}`);
  broadcastRealtime('catalog:updated', { entity: 'testimonials' });
  res.status(201).json({ testimonials: getAllTestimonials(false) });
});

app.delete('/api/admin/testimonials/:id', requireAdmin, (req: AdminRequest, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
  logAudit(req.adminSession!.email, 'DELETE_TESTIMONIAL', 'testimonial', id, 'Deleted testimonial');
  broadcastRealtime('catalog:updated', { entity: 'testimonials', id });
  res.json({ testimonials: getAllTestimonials(false) });
});

// --- Website Settings (Business Info, UPI ID, Payment QR, Social Links, Hero Video) ---
app.put('/api/admin/settings', requireAdmin, (req: AdminRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const allowedKeys = new Set(Object.keys(DEFAULT_SETTINGS));
  const upsert = db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  );
  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(body)) {
      if (!allowedKeys.has(k)) continue;
      if (k === 'admin_email') continue; // Lock authorized admin email server-side
      const strVal = String(v ?? '').trim();
      if ((k.endsWith('_url') || k === 'payment_qr_url' || k === 'hero_video_url') && !isSafeUrl(strVal)) {
        continue;
      }
      upsert.run(k, strVal);
    }
  });
  tx();
  logAudit(req.adminSession!.email, 'UPDATE_SETTINGS', 'settings', 'site', 'Updated website & payment settings');
  const settings = getSettings();
  broadcastRealtime('settings:updated', settings);
  res.json({ settings });
});

// Strict JSON 404 & Error Handlers for /api/* — NEVER fall through to HTML SPA fallback
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/')) {
    console.error('API Error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
    return;
  }
  next(err);
});

// ============================================================================
// 5. SERVER BOOTSTRAP (Express + WebSockets + Vite Dev / Prod Dist)
// ============================================================================
async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  const server = http.createServer(app);

  // Realtime WebSocket server attached on /ws
  const wss = new WebSocketServer({ noServer: true });
  const isProd = process.env['NODE_ENV'] === 'production';

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (isProd) {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    wsClients.add(ws);
    ws.send(JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() }));
    ws.on('close', () => wsClients.delete(ws));
    ws.on('error', () => wsClients.delete(ws));
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server,
          path: '/__vite_hmr',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Riddhi Siddhi Yatra Club server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

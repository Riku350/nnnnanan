/**
 * Riddhi Siddhi Yatra Club — Complete Production Cloudflare Worker + Durable Object
 * - Cloudflare D1 (SQLite) for bookings, customers, services, packages, gallery, banners, testimonials, settings, audit logs
 * - Cloudflare R2 for photos, videos, banners & UPI QR storage
 * - Cloudflare Durable Objects for real-time WebSocket booking notifications
 * - Google OAuth 2.0 strictly verified server-side for godrikuop@gmail.com
 * - Strict JSON responses on every /api/* endpoint (never returns HTML fallback on API routes)
 */

export interface Env {
  DB: {
    prepare(query: string): {
      bind(...values: unknown[]): {
        all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
        first<T = Record<string, unknown>>(): Promise<T | null>;
        run(): Promise<{ success: boolean }>;
      };
    };
  };
  MEDIA_BUCKET: {
    put(key: string, value: ArrayBuffer | ReadableStream, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
    get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
    delete(key: string): Promise<void>;
  };
  BOOKING_HUB?: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(input: Request | string, init?: RequestInit): Promise<Response> };
  };
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
  ADMIN_EMAIL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const AUTHORIZED_ADMIN_EMAIL = 'godrikuop@gmail.com';
const ALLOWED_UPLOAD_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
]);
const VALID_STATUSES = new Set(['Pending', 'Confirmed', 'Rejected', 'Completed']);

const DEFAULT_SETTINGS: Record<string, string> = {
  business_name: 'Riddhi Siddhi Yatra Club',
  owner_name: 'Prem Sagar Kushwaha',
  address: 'Anand Dham Ashram, Near Paid al Marg, Laxman Jhula, Rishikesh',
  phone: '9458105749',
  whatsapp: '9997393864',
  business_email: 'riddhisiddhiyatraclub@gmail.com',
  admin_email: 'godrikuop@gmail.com',
  upi_id: 'riddhisiddhiyatra@okaxis',
  upi_payee_name: 'Riddhi Siddhi Yatra Club',
  payment_qr_url: '',
  instagram_url: 'https://instagram.com/riddhisiddhiyatraclub',
  facebook_url: 'https://facebook.com/riddhisiddhiyatraclub',
  youtube_url: 'https://youtube.com/@riddhisiddhiyatraclub',
  announcement_text: 'Char Dham Yatra 2026 & Rishikesh Rafting bookings open.',
  hero_tagline: 'Sacred Himalayan Journeys & Rishikesh Adventures',
  hero_video_url: '',
};

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function parseJsonArray(raw: unknown): string[] {
  try {
    const parsed = JSON.parse(String(raw || '[]'));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function normalizeService(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    slug: String(r.slug),
    category: String(r.category || 'adventure'),
    name: String(r.name),
    subtitle: String(r.subtitle || ''),
    description: String(r.description || ''),
    price: Number(r.price || 0),
    price_unit: String(r.price_unit || 'per person'),
    duration: String(r.duration || ''),
    location: String(r.location || 'Laxman Jhula, Rishikesh'),
    highlights: parseJsonArray(r.highlights_json),
    inclusions: parseJsonArray(r.inclusions_json),
    image_url: String(r.image_url || ''),
    available: Boolean(r.available),
    featured: Boolean(r.featured),
    sort_order: Number(r.sort_order || 0),
    updated_at: String(r.updated_at || ''),
  };
}

function normalizePackage(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    duration: String(r.duration || ''),
    price: Number(r.price || 0),
    original_price: r.original_price != null ? Number(r.original_price) : null,
    category: String(r.category || 'Combo Package'),
    summary: String(r.summary || ''),
    inclusions: parseJsonArray(r.inclusions_json),
    image_url: String(r.image_url || ''),
    available: Boolean(r.available),
    featured: Boolean(r.featured),
    sort_order: Number(r.sort_order || 0),
    updated_at: String(r.updated_at || ''),
  };
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function getCookie(req: Request, name: string): string | null {
  const cookie = req.headers.get('Cookie') || '';
  const match = cookie
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

async function signToken(payload: Record<string, unknown>, secret: string): Promise<string> {
  const data = btoa(JSON.stringify(payload));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return `${data}.${sigB64}`;
}

async function verifyToken(token: string | null, secret: string): Promise<{ email: string; name: string } | null> {
  if (!token || !token.includes('.') || !secret) return null;
  try {
    const [data, sigB64] = token.split('.');
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = Uint8Array.from(atob(sigB64), (c) => c.charCodeAt(0));
    const ok = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(data));
    if (!ok) return null;
    const parsed = JSON.parse(atob(data)) as { email?: string; name?: string; exp?: number };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if ((parsed.email || '').toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) return null;
    return { email: parsed.email!, name: parsed.name || 'Admin' };
  } catch {
    return null;
  }
}

async function broadcastEvent(env: Env, type: string, payload: unknown): Promise<void> {
  if (!env.BOOKING_HUB) return;
  try {
    const hubId = env.BOOKING_HUB.idFromName('global-yatra-hub');
    const stub = env.BOOKING_HUB.get(hubId);
    await stub.fetch('https://hub/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload, timestamp: new Date().toISOString() }),
    });
  } catch {
    // Non-blocking broadcast
  }
}

async function verifyTurnstile(token: string | undefined, secret: string | undefined, ip: string | null): Promise<boolean> {
  if (!secret) return true;
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!doctype html><html><body><script>var m=${safeJson};if(window.opener){window.opener.postMessage(m,window.location.origin);window.close();}else{window.location.href='/admin';}</script><p>${success ? 'Admin login verified.' : 'Authentication failed.'}</p></body></html>`;
}

export class BookingRealtimeHub {
  private sockets = new Set<WebSocket>();

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/broadcast' && request.method === 'POST') {
      const msg = await request.text();
      for (const ws of this.sockets) {
        try {
          ws.send(msg);
        } catch {
          this.sockets.delete(ws);
        }
      }
      return json({ ok: true, clients: this.sockets.size });
    }

    if (request.headers.get('Upgrade') === 'websocket') {
      const pair = new (globalThis as unknown as { WebSocketPair: new () => { 0: WebSocket; 1: WebSocket } }).WebSocketPair();
      const client = pair[0];
      const server = pair[1] as WebSocket & { accept(): void };
      server.accept();
      this.sockets.add(server);
      server.addEventListener('close', () => this.sockets.delete(server));
      server.addEventListener('error', () => this.sockets.delete(server));
      server.send(JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() }));
      return new Response(null, { status: 101, webSocket: client } as ResponseInit & { webSocket: WebSocket });
    }

    return json({ ok: true, hub: 'BookingRealtimeHub' });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      // 1. Realtime WebSocket via Durable Objects
      if (pathname === '/ws' && env.BOOKING_HUB) {
        const hubId = env.BOOKING_HUB.idFromName('global-yatra-hub');
        return env.BOOKING_HUB.get(hubId).fetch(request);
      }

      // 2. Media Streaming from Cloudflare R2
      if (pathname.startsWith('/media/')) {
        const key = pathname.slice('/media/'.length);
        if (!key || key.includes('..')) return json({ error: 'Invalid media key' }, 400);
        const obj = await env.MEDIA_BUCKET.get(key);
        if (!obj) return json({ error: 'Media not found' }, 404);
        return new Response(obj.body, {
          headers: {
            'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }

      // 3. Health Check
      if (pathname === '/api/health') {
        return json({ ok: true, runtime: 'cloudflare-workers', database: 'd1', timestamp: new Date().toISOString() });
      }

      // 4. Public Bootstrap
      if (pathname === '/api/public/bootstrap' && request.method === 'GET') {
        const [services, packages, gallery, banners, testimonials, settingsRows] = await Promise.all([
          env.DB.prepare('SELECT * FROM services ORDER BY sort_order ASC, name ASC').bind().all(),
          env.DB.prepare('SELECT * FROM packages ORDER BY sort_order ASC').bind().all(),
          env.DB.prepare('SELECT * FROM gallery ORDER BY created_at DESC').bind().all(),
          env.DB.prepare('SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC').bind().all(),
          env.DB.prepare('SELECT * FROM testimonials WHERE featured = 1 ORDER BY created_at DESC').bind().all(),
          env.DB.prepare('SELECT key, value FROM settings').bind().all<{ key: string; value: string }>(),
        ]);

        const settings: Record<string, string> = { ...DEFAULT_SETTINGS };
        for (const row of settingsRows.results) settings[row.key] = row.value;

        return json({
          services: services.results.map(normalizeService),
          packages: packages.results.map(normalizePackage),
          gallery: gallery.results.map((r) => ({
            ...r,
            media_type: r.media_type === 'video' ? 'video' : 'image',
            featured: Boolean(r.featured),
          })),
          banners: banners.results.map((r) => ({
            ...r,
            media_type: r.media_type === 'video' ? 'video' : 'image',
            active: Boolean(r.active),
          })),
          testimonials: testimonials.results.map((r) => ({
            ...r,
            rating: Number(r.rating || 5),
            featured: Boolean(r.featured),
          })),
          settings,
        });
      }

      // 5. Public Booking Submission
      if (pathname === '/api/bookings' && request.method === 'POST') {
        const body = (await request.json()) as {
          serviceSlug?: string;
          travelDate?: string;
          customerName?: string;
          customerPhone?: string;
          peopleCount?: number;
          notes?: string;
          turnstileToken?: string;
        };
        const turnstileOk = await verifyTurnstile(
          body.turnstileToken,
          env.TURNSTILE_SECRET_KEY,
          request.headers.get('CF-Connecting-IP')
        );
        if (!turnstileOk) return json({ error: 'Verification failed. Please retry.' }, 400);

        const slug = String(body.serviceSlug || '').trim();
        const travelDate = String(body.travelDate || '').trim();
        const name = String(body.customerName || '').trim();
        const phone = String(body.customerPhone || '').replace(/\D/g, '');
        const people = Math.max(1, Math.min(50, Math.floor(Number(body.peopleCount || 1))));
        const notes = String(body.notes || '').trim().slice(0, 500);

        if (!slug || !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) || name.length < 2 || phone.length < 10) {
          return json({ error: 'Please enter service, valid travel date, name, and 10-digit mobile number.' }, 400);
        }

        const svc = await env.DB.prepare('SELECT id, name, price, available FROM services WHERE slug = ?')
          .bind(slug)
          .first<{ id: string; name: string; price: number; available: number }>();
        const pkg = svc
          ? null
          : await env.DB.prepare('SELECT id, title, price, available FROM packages WHERE slug = ?')
              .bind(slug)
              .first<{ id: string; title: string; price: number; available: number }>();

        if (!svc && !pkg) return json({ error: 'Selected service or package was not found.' }, 404);
        const itemName = svc?.name || pkg?.title || slug;
        const unitPrice = svc?.price ?? pkg?.price ?? 0;
        const totalAmount = unitPrice * people;
        const id = crypto.randomUUID();
        const bookingCode = `RSYC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        await env.DB.prepare(
          `INSERT INTO bookings (id, booking_code, service_id, service_slug, service_name, travel_date, customer_name, customer_phone, people_count, unit_price, total_amount, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`
        )
          .bind(id, bookingCode, svc?.id || pkg?.id || null, slug, itemName, travelDate, name, phone, people, unitPrice, totalAmount, notes)
          .run();

        await env.DB.prepare(
          `INSERT INTO customers (id, name, phone, total_bookings, last_booking_at)
           VALUES (?, ?, ?, 1, datetime('now'))
           ON CONFLICT(phone) DO UPDATE SET name = excluded.name, total_bookings = total_bookings + 1, last_booking_at = datetime('now')`
        )
          .bind(crypto.randomUUID(), name, phone)
          .run();

        const booking = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
        await broadcastEvent(env, 'booking:created', booking);
        return json({ booking }, 201);
      }

      // 6. Track Booking by Mobile / Booking ID
      if (pathname === '/api/bookings/track' && request.method === 'GET') {
        const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '');
        const code = (url.searchParams.get('bookingCode') || '').trim().toUpperCase();
        if (!phone && !code) return json({ error: 'Enter mobile number or Booking ID.' }, 400);

        const q =
          phone && code
            ? env.DB.prepare('SELECT * FROM bookings WHERE customer_phone = ? AND UPPER(booking_code) = ? ORDER BY created_at DESC').bind(phone, code)
            : code
            ? env.DB.prepare('SELECT * FROM bookings WHERE UPPER(booking_code) = ? ORDER BY created_at DESC').bind(code)
            : env.DB.prepare('SELECT * FROM bookings WHERE customer_phone = ? ORDER BY created_at DESC').bind(phone);

        const rows = await q.all();
        return json({ bookings: rows.results });
      }

      // 7. Contact Inquiry
      if (pathname === '/api/contact' && request.method === 'POST') {
        const body = (await request.json()) as { name?: string; phone?: string; subject?: string; message?: string };
        const name = String(body.name || '').trim();
        const phone = String(body.phone || '').replace(/\D/g, '');
        const message = String(body.message || '').trim().slice(0, 1000);
        if (name.length < 2 || phone.length < 10 || message.length < 5) {
          return json({ error: 'Please fill name, 10-digit phone, and message.' }, 400);
        }
        const id = crypto.randomUUID();
        await env.DB.prepare('INSERT INTO contact_inquiries (id, name, phone, subject, message) VALUES (?, ?, ?, ?, ?)')
          .bind(id, name, phone, String(body.subject || 'Inquiry').slice(0, 120), message)
          .run();
        return json({ ok: true, id }, 201);
      }

      // 8. Google OAuth for Admin (strictly godrikuop@gmail.com)
      const sessionSecret = env.SESSION_SECRET || env.GOOGLE_CLIENT_SECRET || '';
      const rawSessionToken =
        request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ||
        getCookie(request, 'rsyc_admin_session');

      if (pathname === '/api/auth/status' && request.method === 'GET') {
        const admin = await verifyToken(rawSessionToken, sessionSecret);
        return json({
          authenticated: Boolean(admin),
          email: admin?.email ?? null,
          name: admin?.name ?? null,
          googleOAuthConfigured: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
          fallbackPasscodeClaimed: true,
          fallbackEnvConfigured: false,
          authorizedEmail: env.ADMIN_EMAIL || AUTHORIZED_ADMIN_EMAIL,
          r2Configured: Boolean(env.MEDIA_BUCKET),
          turnstileConfigured: Boolean(env.TURNSTILE_SECRET_KEY),
        });
      }

      if (pathname === '/api/auth/url' && request.method === 'GET') {
        if (!env.GOOGLE_CLIENT_ID) return json({ error: 'GOOGLE_CLIENT_ID not configured.' }, 500);
        const state = crypto.randomUUID();
        const redirectUri = `${url.origin}/auth/callback`;
        const params = new URLSearchParams({
          client_id: env.GOOGLE_CLIENT_ID,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          prompt: 'select_account',
          login_hint: AUTHORIZED_ADMIN_EMAIL,
          state,
        });
        return json(
          { url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` },
          200,
          { 'Set-Cookie': `rsyc_oauth_state=${state}; HttpOnly; Secure; SameSite=None; Path=/auth/callback; Max-Age=600` }
        );
      }

      if ((pathname === '/auth/callback' || pathname === '/auth/callback/') && request.method === 'GET') {
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const cookieState = getCookie(request, 'rsyc_oauth_state');
        if (!code || !state || !cookieState || state !== cookieState) {
          return new Response(renderOAuthCallbackHtml(false, 'Invalid OAuth state.'), {
            status: 400,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: env.GOOGLE_CLIENT_ID || '',
            client_secret: env.GOOGLE_CLIENT_SECRET || '',
            code,
            redirect_uri: `${url.origin}/auth/callback`,
          }),
        });
        const tokenData = (await tokenResp.json()) as { access_token?: string };
        if (!tokenResp.ok || !tokenData.access_token) {
          return new Response(renderOAuthCallbackHtml(false, 'Google token exchange failed.'), {
            status: 500,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        const userResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userInfo = (await userResp.json()) as { email?: string; email_verified?: boolean; name?: string };
        const expectedAdmin = (env.ADMIN_EMAIL || AUTHORIZED_ADMIN_EMAIL).toLowerCase();
        if (!userInfo.email_verified || (userInfo.email || '').toLowerCase() !== expectedAdmin) {
          return new Response(renderOAuthCallbackHtml(false, `Only ${expectedAdmin} is authorized.`), {
            status: 403,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        const signed = await signToken(
          { email: expectedAdmin, name: userInfo.name || 'Admin', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
          sessionSecret
        );
        return new Response(renderOAuthCallbackHtml(true), {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Set-Cookie': `rsyc_admin_session=${encodeURIComponent(signed)}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=604800`,
          },
        });
      }

      if (pathname === '/api/auth/logout' && request.method === 'POST') {
        return json(
          { ok: true },
          200,
          { 'Set-Cookie': 'rsyc_admin_session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0' }
        );
      }

      // 9. Protected Admin Routes
      if (pathname.startsWith('/api/admin/')) {
        const admin = await verifyToken(rawSessionToken, sessionSecret);
        const expectedAdmin = (env.ADMIN_EMAIL || AUTHORIZED_ADMIN_EMAIL).toLowerCase();
        if (!admin || admin.email.toLowerCase() !== expectedAdmin) {
          return json({ error: `Unauthorized. Only ${expectedAdmin} has admin access.` }, 403);
        }

        if (pathname === '/api/admin/analytics' && request.method === 'GET') {
          const counts = await env.DB.prepare(
            `SELECT COUNT(*) as totalBookings,
              SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pendingBookings,
              SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmedBookings,
              SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completedBookings,
              SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejectedBookings,
              COALESCE(SUM(CASE WHEN status IN ('Confirmed','Completed') THEN total_amount ELSE 0 END), 0) as confirmedRevenue
             FROM bookings`
          ).bind().first<Record<string, number>>();
          const cust = await env.DB.prepare('SELECT COUNT(*) as c FROM customers').bind().first<{ c: number }>();
          const recent = await env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 8').bind().all();
          const popular = await env.DB.prepare(
            'SELECT service_name, COUNT(*) as count, COALESCE(SUM(total_amount),0) as revenue FROM bookings GROUP BY service_name ORDER BY count DESC LIMIT 6'
          ).bind().all();
          return json({
            totalBookings: Number(counts?.totalBookings || 0),
            pendingBookings: Number(counts?.pendingBookings || 0),
            confirmedBookings: Number(counts?.confirmedBookings || 0),
            completedBookings: Number(counts?.completedBookings || 0),
            rejectedBookings: Number(counts?.rejectedBookings || 0),
            totalCustomers: Number(cust?.c || 0),
            confirmedRevenue: Number(counts?.confirmedRevenue || 0),
            recentBookings: recent.results,
            statusBreakdown: [
              { status: 'Pending', count: Number(counts?.pendingBookings || 0) },
              { status: 'Confirmed', count: Number(counts?.confirmedBookings || 0) },
              { status: 'Completed', count: Number(counts?.completedBookings || 0) },
              { status: 'Rejected', count: Number(counts?.rejectedBookings || 0) },
            ],
            popularServices: popular.results,
          });
        }

        if (pathname === '/api/admin/bookings' && request.method === 'GET') {
          const q = (url.searchParams.get('q') || '').trim();
          const status = (url.searchParams.get('status') || '').trim();
          const filter = (url.searchParams.get('filter') || '').trim();
          const clauses: string[] = [];
          const params: unknown[] = [];
          if (status && VALID_STATUSES.has(status)) {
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
          const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
          const rows = await env.DB.prepare(`SELECT * FROM bookings ${where} ORDER BY created_at DESC`).bind(...params).all();
          return json({ bookings: rows.results });
        }

        if (pathname.startsWith('/api/admin/bookings/') && pathname !== '/api/admin/bookings/export.csv' && request.method === 'PATCH') {
          const id = decodeURIComponent(pathname.slice('/api/admin/bookings/'.length));
          const body = (await request.json()) as { status?: string; admin_notes?: string };
          const existing = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<Record<string, unknown>>();
          if (!existing) return json({ error: 'Booking not found.' }, 404);
          const nextStatus = body.status && VALID_STATUSES.has(body.status) ? body.status : String(existing.status);
          const nextNotes = body.admin_notes !== undefined ? String(body.admin_notes).slice(0, 500) : String(existing.admin_notes || '');
          await env.DB.prepare("UPDATE bookings SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(nextStatus, nextNotes, id)
            .run();
          const updated = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
          await broadcastEvent(env, 'booking:updated', updated);
          return json({ booking: updated });
        }

        if (pathname === '/api/admin/bookings/export.csv' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC').bind().all<Record<string, unknown>>();
          const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
          const csv = [
            'Booking ID,Service,Travel Date,Customer Name,Mobile Number,People,Total INR,Status,Created At',
            ...rows.results.map((b) =>
              [b.booking_code, b.service_name, b.travel_date, b.customer_name, b.customer_phone, b.people_count, b.total_amount, b.status, b.created_at]
                .map(esc)
                .join(',')
            ),
          ].join('\n');
          return new Response(csv, {
            headers: {
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="riddhi-siddhi-bookings.csv"',
            },
          });
        }

        if (pathname === '/api/admin/customers' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM customers ORDER BY last_booking_at DESC').bind().all();
          return json({ customers: rows.results });
        }

        if (pathname === '/api/admin/inquiries' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM contact_inquiries ORDER BY created_at DESC').bind().all();
          return json({ inquiries: rows.results });
        }

        if (pathname === '/api/admin/audit-logs' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 100').bind().all();
          return json({ logs: rows.results });
        }

        if (pathname === '/api/admin/upload' && request.method === 'POST') {
          const formData = await request.formData();
          const file = formData.get('file') as File | null;
          if (!file || !ALLOWED_UPLOAD_MIME.has(file.type)) {
            return json({ error: 'Only JPG, PNG, WebP, MP4, and WebM files are allowed.' }, 400);
          }
          const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
          const key = `${mediaType === 'video' ? 'videos' : 'images'}/${Date.now()}-${crypto.randomUUID()}`;
          await env.MEDIA_BUCKET.put(key, await file.arrayBuffer(), {
            httpMetadata: { contentType: file.type },
          });
          return json({ mediaUrl: `/media/${key}`, r2Key: key, mediaType, storage: 'r2' });
        }

        if (pathname === '/api/admin/gallery' && request.method === 'POST') {
          const b = (await request.json()) as Record<string, unknown>;
          const id = `gal-${crypto.randomUUID().slice(0, 8)}`;
          await env.DB.prepare(
            'INSERT INTO gallery (id, title, category, media_type, media_url, r2_key, caption, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(id, String(b.title || ''), String(b.category || 'Adventure'), b.media_type === 'video' ? 'video' : 'image', String(b.media_url || ''), String(b.r2_key || ''), String(b.caption || ''), b.featured ? 1 : 0)
            .run();
          await broadcastEvent(env, 'gallery:updated', { id });
          const all = await env.DB.prepare('SELECT * FROM gallery ORDER BY created_at DESC').bind().all();
          return json({ gallery: all.results }, 201);
        }

        if (pathname.startsWith('/api/admin/gallery/') && request.method === 'DELETE') {
          const id = decodeURIComponent(pathname.slice('/api/admin/gallery/'.length));
          const row = await env.DB.prepare('SELECT r2_key FROM gallery WHERE id = ?').bind(id).first<{ r2_key?: string }>();
          if (row?.r2_key) await env.MEDIA_BUCKET.delete(row.r2_key);
          await env.DB.prepare('DELETE FROM gallery WHERE id = ?').bind(id).run();
          await broadcastEvent(env, 'gallery:updated', { id });
          const all = await env.DB.prepare('SELECT * FROM gallery ORDER BY created_at DESC').bind().all();
          return json({ gallery: all.results });
        }

        if (pathname === '/api/admin/settings' && request.method === 'PUT') {
          const body = (await request.json()) as Record<string, unknown>;
          for (const [k, v] of Object.entries(body)) {
            if (!(k in DEFAULT_SETTINGS) || k === 'admin_email') continue;
            const val = String(v ?? '').trim();
            if (k.endsWith('_url') && !isSafeUrl(val)) continue;
            await env.DB.prepare(
              "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
            )
              .bind(k, val)
              .run();
          }
          const rows = await env.DB.prepare('SELECT key, value FROM settings').bind().all<{ key: string; value: string }>();
          const merged = { ...DEFAULT_SETTINGS };
          for (const r of rows.results) merged[r.key] = r.value;
          await broadcastEvent(env, 'settings:updated', merged);
          return json({ settings: merged });
        }

        if (pathname === '/api/admin/banners' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM banners ORDER BY sort_order ASC').bind().all();
          return json({ banners: rows.results });
        }

        if (pathname === '/api/admin/testimonials' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM testimonials ORDER BY created_at DESC').bind().all();
          return json({ testimonials: rows.results });
        }

        return json({ error: 'Admin endpoint not found.' }, 404);
      }

      // 10. NEVER return HTML for any unmatched /api/* route
      if (pathname.startsWith('/api/')) {
        return json({ error: `API route not found: ${pathname}` }, 404);
      }

      // 11. Serve static frontend assets (SPA)
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }

      return json({ error: 'Route not found.' }, 404);
    } catch (err) {
      console.error('Worker error:', err);
      return json({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
    }
  },
};

/**
 * Riddhi Siddhi Yatra Club — Production Cloudflare Worker + Durable Object
 * Uses Cloudflare D1 (SQLite), Cloudflare R2 (Media), Durable Objects (WebSockets),
 * Cloudflare Turnstile, and server-verified Google OAuth strictly restricted to godrikuop@gmail.com.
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
  BOOKING_HUB: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(input: Request | string, init?: RequestInit): Promise<Response> };
  };
  ADMIN_EMAIL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  SESSION_SECRET: string;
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

async function signSession(payload: Record<string, unknown>, secret: string): Promise<string> {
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

async function verifySession(token: string | null, secret: string): Promise<{ email: string; name: string } | null> {
  if (!token || !token.includes('.')) return null;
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
}

function getCookie(req: Request, name: string): string | null {
  const cookie = req.headers.get('Cookie') || '';
  const match = cookie.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

async function broadcastEvent(env: Env, type: string, payload: unknown): Promise<void> {
  const hubId = env.BOOKING_HUB.idFromName('global-yatra-hub');
  const stub = env.BOOKING_HUB.get(hubId);
  await stub.fetch('https://hub/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, payload, timestamp: new Date().toISOString() }),
  });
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

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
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

    return new Response('BookingRealtimeHub active', { status: 200 });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Realtime WebSocket upgrade via Durable Object
    if (pathname === '/ws') {
      const hubId = env.BOOKING_HUB.idFromName('global-yatra-hub');
      return env.BOOKING_HUB.get(hubId).fetch(request);
    }

    // 2. Serve media objects directly from Cloudflare R2
    if (pathname.startsWith('/media/')) {
      const key = pathname.slice('/media/'.length);
      if (!key || key.includes('..')) return new Response('Invalid key', { status: 400 });
      const obj = await env.MEDIA_BUCKET.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      return new Response(obj.body, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // 3. Public catalog bootstrap from D1
    if (pathname === '/api/public/bootstrap' && request.method === 'GET') {
      const [services, packages, gallery, banners, testimonials, settings] = await Promise.all([
        env.DB.prepare('SELECT * FROM services ORDER BY sort_order ASC, name ASC').bind().all(),
        env.DB.prepare('SELECT * FROM packages ORDER BY sort_order ASC').bind().all(),
        env.DB.prepare('SELECT * FROM gallery ORDER BY created_at DESC').bind().all(),
        env.DB.prepare('SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC').bind().all(),
        env.DB.prepare('SELECT * FROM testimonials WHERE featured = 1 ORDER BY created_at DESC').bind().all(),
        env.DB.prepare('SELECT key, value FROM settings').bind().all<{ key: string; value: string }>(),
      ]);
      const settingsMap: Record<string, string> = {};
      for (const row of settings.results) settingsMap[row.key] = row.value;
      return json({
        services: services.results,
        packages: packages.results,
        gallery: gallery.results,
        banners: banners.results,
        testimonials: testimonials.results,
        settings: settingsMap,
      });
    }

    // 4. Customer Booking Creation (with Turnstile + D1 persistence + Durable Object broadcast)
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
      if (!turnstileOk) return json({ error: 'Spam verification failed. Please retry.' }, 400);

      const phone = (body.customerPhone || '').replace(/\D/g, '');
      if (!body.serviceSlug || !body.travelDate || !body.customerName?.trim() || phone.length < 10) {
        return json({ error: 'Please provide service, travel date, full name, and a valid 10-digit mobile number.' }, 400);
      }
      const people = Math.max(1, Math.min(50, Number(body.peopleCount || 1)));
      const svc = await env.DB.prepare('SELECT * FROM services WHERE slug = ?').bind(body.serviceSlug).first<{
        id: string;
        name: string;
        price: number;
      }>();
      const pkg = svc
        ? null
        : await env.DB.prepare('SELECT * FROM packages WHERE slug = ?').bind(body.serviceSlug).first<{
            id: string;
            title: string;
            price: number;
          }>();
      const itemName = svc?.name || pkg?.title || body.serviceSlug;
      const unitPrice = svc?.price ?? pkg?.price ?? 0;
      const totalAmount = unitPrice * people;
      const id = crypto.randomUUID();
      const bookingCode = `RSYC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      await env.DB.prepare(
        `INSERT INTO bookings (id, booking_code, service_id, service_slug, service_name, travel_date, customer_name, customer_phone, people_count, unit_price, total_amount, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`
      )
        .bind(id, bookingCode, svc?.id || pkg?.id || null, body.serviceSlug, itemName, body.travelDate, body.customerName.trim(), phone, people, unitPrice, totalAmount, (body.notes || '').slice(0, 500))
        .run();

      await env.DB.prepare(
        `INSERT INTO customers (id, name, phone, total_bookings, last_booking_at)
         VALUES (?, ?, ?, 1, datetime('now'))
         ON CONFLICT(phone) DO UPDATE SET name = excluded.name, total_bookings = total_bookings + 1, last_booking_at = datetime('now')`
      )
        .bind(crypto.randomUUID(), body.customerName.trim(), phone)
        .run();

      const created = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
      await broadcastEvent(env, 'booking:created', created);
      return json({ booking: created }, 201);
    }

    // 5. Customer Booking Lookup by Phone / Booking Code
    if (pathname === '/api/bookings/track' && request.method === 'GET') {
      const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '');
      const code = (url.searchParams.get('bookingCode') || '').trim().toUpperCase();
      if (!phone && !code) return json({ error: 'Provide mobile number or Booking ID.' }, 400);

      const query = phone && code
        ? env.DB.prepare('SELECT * FROM bookings WHERE customer_phone = ? AND UPPER(booking_code) = ? ORDER BY created_at DESC').bind(phone, code)
        : code
        ? env.DB.prepare('SELECT * FROM bookings WHERE UPPER(booking_code) = ? ORDER BY created_at DESC').bind(code)
        : env.DB.prepare('SELECT * FROM bookings WHERE customer_phone = ? ORDER BY created_at DESC').bind(phone);

      const results = await query.all();
      return json({ bookings: results.results });
    }

    // 6. Admin Authorization Guard (strictly godrikuop@gmail.com)
    if (pathname.startsWith('/api/admin/')) {
      const token =
        request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ||
        getCookie(request, 'rsyc_admin_session');
      const admin = await verifySession(token, env.SESSION_SECRET);
      if (!admin || admin.email.toLowerCase() !== (env.ADMIN_EMAIL || AUTHORIZED_ADMIN_EMAIL).toLowerCase()) {
        return json({ error: 'Unauthorized: Administrative access is restricted to godrikuop@gmail.com.' }, 403);
      }

      if (pathname === '/api/admin/upload' && request.method === 'POST') {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        if (!file || !ALLOWED_UPLOAD_MIME.has(file.type)) {
          return json({ error: 'Unsupported file type. Allowed: JPG, PNG, WebP, MP4, WebM.' }, 400);
        }
        const key = `${file.type.startsWith('video/') ? 'videos' : 'images'}/${Date.now()}-${crypto.randomUUID()}`;
        await env.MEDIA_BUCKET.put(key, await file.arrayBuffer(), {
          httpMetadata: { contentType: file.type },
        });
        return json({ mediaUrl: `/media/${key}`, r2Key: key, mediaType: file.type.startsWith('video/') ? 'video' : 'image' });
      }

      if (pathname === '/api/admin/bookings' && request.method === 'GET') {
        const rows = await env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC').bind().all();
        return json({ bookings: rows.results });
      }
    }

    return json({ error: 'Not found' }, 404);
  },
};

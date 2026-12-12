import type {
  AdminAnalytics,
  AdminAuthStatus,
  AuditLogItem,
  BannerItem,
  BookingRecord,
  BookingStatus,
  BootstrapData,
  CustomerSummary,
  GalleryItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
  TravelPackage,
} from '../types/domain';

// Kept strictly in JS memory (never persisted to localStorage/sessionStorage)
let adminBearerToken: string | null = null;

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function setAdminToken(token: string | null): void {
  adminBearerToken = token;
}

export function getAdminToken(): string | null {
  return adminBearerToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (adminBearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${adminBearerToken}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let resp: Response;
  try {
    resp = await fetch(apiUrl(url), {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new Error('Network error: unable to reach the server. Please check your internet connection and retry.');
  }

  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  const isJson = contentType.includes('application/json');

  if (!resp.ok) {
    let message = `Server error (${resp.status})`;
    if (isJson) {
      try {
        const errBody = (await resp.json()) as { error?: string };
        if (errBody.error) message = errBody.error;
      } catch {
        // fallback to status message
      }
    } else {
      message =
        resp.status === 404
          ? 'Backend API endpoint was not found. Please check your Cloudflare Worker/server routing.'
          : `Backend returned an unexpected non-JSON response (HTTP ${resp.status}).`;
    }
    throw new Error(message);
  }

  if (!isJson) {
    throw new Error(
      'Backend API returned HTML instead of JSON. Please verify the API route and Cloudflare Worker configuration.'
    );
  }

  try {
    return (await resp.json()) as T;
  } catch {
    throw new Error('Received malformed JSON from the server. Please retry.');
  }
}

// --- Public Customer API ---
export function fetchBootstrap(): Promise<BootstrapData> {
  return apiFetch<BootstrapData>('/api/public/bootstrap');
}

export function createBooking(payload: {
  serviceSlug: string;
  travelDate: string;
  customerName: string;
  customerPhone: string;
  peopleCount: number;
  notes?: string;
  turnstileToken?: string;
}): Promise<{ booking: BookingRecord }> {
  return apiFetch<{ booking: BookingRecord }>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function trackBookings(params: {
  phone?: string;
  bookingCode?: string;
}): Promise<{ bookings: BookingRecord[] }> {
  const qs = new URLSearchParams();
  if (params.phone) qs.set('phone', params.phone);
  if (params.bookingCode) qs.set('bookingCode', params.bookingCode);
  return apiFetch<{ bookings: BookingRecord[] }>(`/api/bookings/track?${qs.toString()}`);
}

export function submitContactInquiry(payload: {
  name: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string }> {
  return apiFetch<{ ok: boolean; id: string }>('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- Auth API ---
export function fetchAuthStatus(): Promise<AdminAuthStatus> {
  return apiFetch<AdminAuthStatus>('/api/auth/status');
}

export function fetchGoogleAuthUrl(): Promise<{ url: string }> {
  return apiFetch<{ url: string }>('/api/auth/url');
}

export async function setupFallbackAdmin(email: string, passcode: string): Promise<{ ok: boolean; token: string }> {
  const res = await apiFetch<{ ok: boolean; token: string }>('/api/auth/setup-fallback', {
    method: 'POST',
    body: JSON.stringify({ email, passcode }),
  });
  setAdminToken(res.token);
  return res;
}

export async function loginFallbackAdmin(email: string, passcode: string): Promise<{ ok: boolean; token: string }> {
  const res = await apiFetch<{ ok: boolean; token: string }>('/api/auth/fallback-login', {
    method: 'POST',
    body: JSON.stringify({ email, passcode }),
  });
  setAdminToken(res.token);
  return res;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setAdminToken(null);
  }
}

// --- Admin API ---
export function fetchAdminAnalytics(): Promise<AdminAnalytics> {
  return apiFetch<AdminAnalytics>('/api/admin/analytics');
}

export function fetchAdminBookings(
  params: { q?: string; status?: string; filter?: 'today' } = {}
): Promise<{ bookings: BookingRecord[] }> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.status && params.status !== 'All') qs.set('status', params.status);
  if (params.filter) qs.set('filter', params.filter);
  return apiFetch<{ bookings: BookingRecord[] }>(`/api/admin/bookings?${qs.toString()}`);
}

export function updateAdminBooking(
  id: string,
  payload: { status?: BookingStatus; admin_notes?: string }
): Promise<{ booking: BookingRecord }> {
  return apiFetch<{ booking: BookingRecord }>(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAdminBooking(id: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function downloadBookingsCsv(): Promise<void> {
  const headers = new Headers();
  if (adminBearerToken) headers.set('Authorization', `Bearer ${adminBearerToken}`);
  const resp = await fetch(apiUrl('/api/admin/bookings/export.csv'), {
    headers,
    credentials: 'include',
  });
  if (!resp.ok) {
    throw new Error('Unable to export booking records.');
  }
  const ct = (resp.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('text/html')) {
    throw new Error('Export failed: received unexpected HTML response.');
  }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `riddhi-siddhi-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function fetchAdminCustomers(): Promise<{ customers: CustomerSummary[] }> {
  return apiFetch<{ customers: CustomerSummary[] }>('/api/admin/customers');
}

export function fetchAdminInquiries(): Promise<{
  inquiries: Array<{
    id: string;
    name: string;
    phone: string;
    subject: string;
    message: string;
    status: string;
    created_at: string;
  }>;
}> {
  return apiFetch('/api/admin/inquiries');
}

export function fetchAdminAuditLogs(): Promise<{ logs: AuditLogItem[] }> {
  return apiFetch<{ logs: AuditLogItem[] }>('/api/admin/audit-logs');
}

export function uploadAdminMedia(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{
  mediaUrl: string;
  r2Key: string;
  mediaType: 'image' | 'video';
  storage: 'r2' | 'local';
}> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl('/api/admin/upload'));
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    if (adminBearerToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${adminBearerToken}`);
    }
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      const ct = (xhr.getResponseHeader('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        reject(new Error(`Upload failed: server returned non-JSON response (HTTP ${xhr.status}).`));
        return;
      }
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          mediaUrl?: string;
          r2Key?: string;
          mediaType?: 'image' | 'video';
          storage?: 'r2' | 'local';
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.mediaUrl) {
          resolve({
            mediaUrl: parsed.mediaUrl,
            r2Key: parsed.r2Key || '',
            mediaType: parsed.mediaType === 'video' ? 'video' : 'image',
            storage: parsed.storage === 'r2' ? 'r2' : 'local',
          });
        } else {
          reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Upload failed: invalid server response.'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading media.'));
    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}

export function saveService(
  service: Partial<ServiceItem> & { id?: string }
): Promise<{ services: ServiceItem[] }> {
  if (service.id) {
    return apiFetch<{ services: ServiceItem[] }>(`/api/admin/services/${encodeURIComponent(service.id)}`, {
      method: 'PUT',
      body: JSON.stringify(service),
    });
  }
  return apiFetch<{ services: ServiceItem[] }>('/api/admin/services', {
    method: 'POST',
    body: JSON.stringify(service),
  });
}

export function deleteService(id: string): Promise<{ services: ServiceItem[] }> {
  return apiFetch<{ services: ServiceItem[] }>(`/api/admin/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function savePackage(
  pkg: Partial<TravelPackage> & { id?: string }
): Promise<{ packages: TravelPackage[] }> {
  if (pkg.id) {
    return apiFetch<{ packages: TravelPackage[] }>(`/api/admin/packages/${encodeURIComponent(pkg.id)}`, {
      method: 'PUT',
      body: JSON.stringify(pkg),
    });
  }
  return apiFetch<{ packages: TravelPackage[] }>('/api/admin/packages', {
    method: 'POST',
    body: JSON.stringify(pkg),
  });
}

export function deletePackage(id: string): Promise<{ packages: TravelPackage[] }> {
  return apiFetch<{ packages: TravelPackage[] }>(`/api/admin/packages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminBanners(): Promise<{ banners: BannerItem[] }> {
  return apiFetch<{ banners: BannerItem[] }>('/api/admin/banners');
}

export function saveBanner(
  banner: Partial<BannerItem> & { id?: string }
): Promise<{ banners: BannerItem[] }> {
  if (banner.id) {
    return apiFetch<{ banners: BannerItem[] }>(`/api/admin/banners/${encodeURIComponent(banner.id)}`, {
      method: 'PUT',
      body: JSON.stringify(banner),
    });
  }
  return apiFetch<{ banners: BannerItem[] }>('/api/admin/banners', {
    method: 'POST',
    body: JSON.stringify(banner),
  });
}

export function deleteBanner(id: string): Promise<{ banners: BannerItem[] }> {
  return apiFetch<{ banners: BannerItem[] }>(`/api/admin/banners/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function addGalleryItem(payload: {
  title: string;
  category: string;
  media_type: 'image' | 'video';
  media_url: string;
  r2_key?: string;
  caption?: string;
  featured?: boolean;
}): Promise<{ gallery: GalleryItem[] }> {
  return apiFetch<{ gallery: GalleryItem[] }>('/api/admin/gallery', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteGalleryItem(id: string): Promise<{ gallery: GalleryItem[] }> {
  return apiFetch<{ gallery: GalleryItem[] }>(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminTestimonials(): Promise<{ testimonials: TestimonialItem[] }> {
  return apiFetch<{ testimonials: TestimonialItem[] }>('/api/admin/testimonials');
}

export function addTestimonial(payload: {
  author_name: string;
  author_city: string;
  trip_taken: string;
  rating: number;
  quote: string;
  featured?: boolean;
}): Promise<{ testimonials: TestimonialItem[] }> {
  return apiFetch<{ testimonials: TestimonialItem[] }>('/api/admin/testimonials', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteTestimonial(id: string): Promise<{ testimonials: TestimonialItem[] }> {
  return apiFetch<{ testimonials: TestimonialItem[] }>(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function updateSiteSettings(settings: Partial<SiteSettings>): Promise<{ settings: SiteSettings }> {
  return apiFetch<{ settings: SiteSettings }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

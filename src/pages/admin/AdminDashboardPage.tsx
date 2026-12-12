import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  Check,
  Compass,
  Download,
  FileSpreadsheet,
  Images,
  LogOut,
  Package,
  Search,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  downloadBookingsCsv,
  fetchAdminAnalytics,
  fetchAdminAuditLogs,
  fetchAdminBanners,
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchAdminInquiries,
  fetchAdminTestimonials,
  fetchAuthStatus,
  logoutAdmin,
  updateAdminBooking,
} from '../../lib/api';
import { downloadBookingPdf } from '../../lib/pdf';
import { AdminAuthGate } from './AdminAuthGate';
import {
  AdminMediaAndContentPanel,
  AdminPackagesPanel,
  AdminServicesPanel,
  AdminSettingsPanel,
} from './AdminCatalogPanels';
import type {
  AdminAnalytics,
  AdminAuthStatus,
  AuditLogItem,
  BannerItem,
  BookingRecord,
  BookingStatus,
  CustomerSummary,
  GalleryItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
  TravelPackage,
} from '../../types/domain';

interface AdminDashboardPageProps {
  services: ServiceItem[];
  packages: TravelPackage[];
  gallery: GalleryItem[];
  settings: SiteSettings;
  wsConnected: boolean;
  lastBookingEvent: BookingRecord | null;
  onRefreshPublic: () => void;
  onBackToSite: () => void;
}

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'services'
  | 'packages'
  | 'media'
  | 'customers'
  | 'settings'
  | 'audit';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  services,
  packages,
  gallery,
  settings,
  wsConnected,
  lastBookingEvent,
  onRefreshPublic,
  onBackToSite,
}) => {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);

  // Admin data states
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [inquiries, setInquiries] = useState<
    Array<{ id: string; name: string; phone: string; subject: string; message: string; created_at: string }>
  >([]);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4500);
  }, []);

  const checkAuth = useCallback(async () => {
    setAuthLoading(true);
    try {
      const st = await fetchAuthStatus();
      setAuthStatus(st);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    try {
      const [an, bk, cu, inq, ban, test, logs] = await Promise.all([
        fetchAdminAnalytics(),
        fetchAdminBookings({ q: searchQ, status: statusFilter }),
        fetchAdminCustomers(),
        fetchAdminInquiries(),
        fetchAdminBanners(),
        fetchAdminTestimonials(),
        fetchAdminAuditLogs(),
      ]);
      setAnalytics(an);
      setBookings(bk.bookings);
      setCustomers(cu.customers);
      setInquiries(inq.inquiries);
      setBanners(ban.banners);
      setTestimonials(test.testimonials);
      setAuditLogs(logs.logs);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to refresh admin data.');
    }
  }, [searchQ, statusFilter, notify]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authStatus?.authenticated) {
      loadAdminData();
    }
  }, [authStatus?.authenticated, loadAdminData]);

  // Realtime WebSocket refresh when a new booking arrives or updates
  useEffect(() => {
    if (!authStatus?.authenticated || !lastBookingEvent) return;
    loadAdminData();
    notify(`Live update: ${lastBookingEvent.booking_code} (${lastBookingEvent.service_name}) — ${lastBookingEvent.status}`);
  }, [lastBookingEvent, authStatus?.authenticated, loadAdminData, notify]);

  const handleStatusChange = async (booking: BookingRecord, nextStatus: BookingStatus) => {
    try {
      await updateAdminBooking(booking.id, { status: nextStatus });
      notify(`Updated ${booking.booking_code} to ${nextStatus}.`);
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update booking.');
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedBooking) return;
    await updateAdminBooking(selectedBooking.id, { admin_notes: noteDraft });
    notify(`Saved desk note for ${selectedBooking.booking_code}.`);
    setSelectedBooking(null);
    loadAdminData();
  };

  const handleLogout = async () => {
    await logoutAdmin();
    await checkAuth();
  };

  if (authLoading || !authStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0D241B] text-[#DFC07F]">
        <p className="font-display text-2xl">Verifying Admin Session...</p>
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <AdminAuthGate
        authStatus={authStatus}
        onAuthenticated={() => checkAuth()}
        onBackToSite={onBackToSite}
      />
    );
  }

  const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
    { id: 'services', label: 'Services & Prices', icon: Compass },
    { id: 'packages', label: 'Packages', icon: Package },
    { id: 'media', label: 'Banners & Gallery', icon: Images },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'settings', label: 'UPI & Settings', icon: Settings },
    { id: 'audit', label: 'Audit Logs', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#10241C] flex flex-col lg:flex-row">
      {/* Forest Green Admin Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#0D241B] text-[#FAF9F6] flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-white/10">
            <p className="font-display text-xl font-semibold text-[#DFC07F]">
              Riddhi Siddhi Admin
            </p>
            <p className="mt-1 text-xs text-[#FAF9F6]/70 truncate">{authStatus.email}</p>
            <div className="mt-2.5 flex items-center gap-2 text-[11px] text-[#FAF9F6]/75">
              <span
                className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}
                aria-hidden="true"
              />
              <span>{wsConnected ? 'Realtime Live Sync Active' : 'Reconnecting Live Sync...'}</span>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[42px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C8A45D] text-[#0D241B] font-semibold'
                      : 'text-[#FAF9F6]/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-white/15 px-3.5 text-xs font-medium text-[#FAF9F6] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>View Customer Website</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3.5 text-xs font-medium text-red-200 hover:bg-red-950/50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#0D241B]/10 bg-white px-4 sm:px-8">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold text-[#0D241B] truncate">
              {NAV_ITEMS.find((i) => i.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadBookingsCsv().catch((e) => notify(e.message))}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#0D241B] hover:bg-[#ECEAE3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#9E7C3B]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="lg:hidden min-h-[38px] rounded-xl bg-[#0D241B] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Site
            </button>
          </div>
        </header>

        {toast && (
          <div
            role="status"
            className="mx-4 mt-4 sm:mx-8 flex items-center justify-between rounded-xl border border-[#C8A45D]/40 bg-[#0D241B] px-4 py-3 text-xs font-medium text-[#DFC07F]"
          >
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} className="text-white/70 hover:text-white cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 space-y-6">
          {/* 1. ANALYTICS OVERVIEW */}
          {tab === 'overview' && analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                {[
                  { label: 'Total Bookings', value: analytics.totalBookings },
                  { label: 'Pending', value: analytics.pendingBookings },
                  { label: 'Confirmed', value: analytics.confirmedBookings },
                  { label: 'Completed', value: analytics.completedBookings },
                  { label: 'Total Customers', value: analytics.totalCustomers },
                  { label: 'Confirmed Value', value: `₹${analytics.confirmedRevenue.toLocaleString('en-IN')}` },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-2xl border border-[#0D241B]/10 bg-white p-4">
                    <p className="text-xs text-[#4C6158]">{metric.label}</p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-[#0D241B] tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-2xl border border-[#0D241B]/10 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold text-[#0D241B]">
                      Recent Bookings
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('bookings')}
                      className="text-xs font-semibold text-[#9E7C3B] hover:underline cursor-pointer"
                    >
                      Manage All
                    </button>
                  </div>
                  {analytics.recentBookings.length === 0 ? (
                    <p className="mt-6 text-sm text-[#4C6158]">
                      No bookings received yet. Submissions from the customer site appear here in real time.
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-[#0D241B]/8">
                      {analytics.recentBookings.map((b) => (
                        <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                          <div>
                            <p className="font-semibold text-[#0D241B]">
                              <span className="font-mono text-xs text-[#9E7C3B] mr-2">{b.booking_code}</span>
                              {b.customer_name}
                            </p>
                            <p className="text-xs text-[#4C6158]">
                              {b.service_name} · {b.travel_date} · {b.people_count} pax · {b.customer_phone}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold tabular-nums">
                              ₹{b.total_amount.toLocaleString('en-IN')}
                            </span>
                            <span className="text-xs font-semibold text-[#0D241B]">{b.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-[#0D241B]/10 bg-white p-6 space-y-5">
                  <h2 className="font-display text-xl font-semibold text-[#0D241B]">
                    Popular Services
                  </h2>
                  {analytics.popularServices.length === 0 ? (
                    <p className="text-sm text-[#4C6158]">Service booking breakdown will populate automatically.</p>
                  ) : (
                    <div className="space-y-3">
                      {analytics.popularServices.map((s) => (
                        <div key={s.service_name} className="flex items-center justify-between text-sm">
                          <span className="text-[#10241C] truncate pr-3">{s.service_name}</span>
                          <span className="font-mono text-xs font-semibold text-[#0D241B] tabular-nums shrink-0">
                            {s.count} bookings · ₹{s.revenue.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-[#0D241B]/10 pt-4 text-xs text-[#4C6158] space-y-1">
                    <p>
                      Cloudflare R2 Storage:{' '}
                      <strong className="text-[#0D241B]">
                        {authStatus.r2Configured ? 'Connected' : 'Local Disk Fallback (Set R2 Secrets for Cloud R2)'}
                      </strong>
                    </p>
                    <p>
                      Cloudflare Turnstile:{' '}
                      <strong className="text-[#0D241B]">
                        {authStatus.turnstileConfigured ? 'Active' : 'Standard Verification'}
                      </strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. BOOKINGS MANAGEMENT */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4C6158]" />
                  <input
                    type="text"
                    placeholder="Search by phone, Booking ID, name, or service..."
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 bg-white pl-10 pr-4 text-sm focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {(['All', 'Pending', 'Confirmed', 'Completed', 'Rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === st
                          ? 'bg-[#0D241B] text-white'
                          : 'border border-[#0D241B]/12 bg-white text-[#4C6158]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#0D241B]/10 bg-white">
                {bookings.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#4C6158]">
                    No bookings match your current filter.
                  </div>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#0D241B]/10 bg-[#FAF9F6] text-xs font-semibold text-[#4C6158]">
                      <tr>
                        <th className="px-4 py-3">Booking ID</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Service & Date</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0D241B]/8">
                      {bookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FAF9F6]/70">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0D241B] whitespace-nowrap">
                            {b.booking_code}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#0D241B]">{b.customer_name}</div>
                            <div className="font-mono text-xs text-[#4C6158] tabular-nums">{b.customer_phone}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-[#0D241B]">{b.service_name}</div>
                            <div className="font-mono text-xs text-[#4C6158] tabular-nums">
                              {b.travel_date} · {b.people_count} pax
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-[#0D241B] tabular-nums">
                            ₹{b.total_amount.toLocaleString('en-IN')}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Change status for ${b.booking_code}`}
                              value={b.status}
                              onChange={(e) => handleStatusChange(b, e.target.value as BookingStatus)}
                              className="rounded-lg border border-[#0D241B]/15 bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#0D241B]"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Rejected">Rejected</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                            {b.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(b, 'Confirmed')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                                >
                                  <Check className="h-3 w-3" /> Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(b, 'Rejected')}
                                  className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBooking(b);
                                setNoteDraft(b.admin_notes || '');
                              }}
                              className="rounded-lg border border-[#0D241B]/15 px-2.5 py-1.5 text-xs font-medium text-[#0D241B] hover:bg-[#F2F0EA] cursor-pointer"
                            >
                              Notes
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadBookingPdf(b, settings)}
                              aria-label={`Download PDF for ${b.booking_code}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0D241B] px-2.5 py-1.5 text-xs font-semibold text-[#DFC07F] hover:bg-[#143327] cursor-pointer"
                            >
                              <Download className="h-3 w-3" /> PDF
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {selectedBooking && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
                  <div className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-xl font-semibold text-[#0D241B]">
                        Booking Details · {selectedBooking.booking_code}
                      </h3>
                      <button type="button" onClick={() => setSelectedBooking(null)} className="cursor-pointer">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="text-xs space-y-1 text-[#4C6158]">
                      <p><strong>Customer:</strong> {selectedBooking.customer_name} ({selectedBooking.customer_phone})</p>
                      <p><strong>Service:</strong> {selectedBooking.service_name} on {selectedBooking.travel_date}</p>
                      {selectedBooking.notes && <p><strong>Guest Preference:</strong> {selectedBooking.notes}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0D241B]">
                        Desk Remarks (Visible on Customer Tracker & PDF)
                      </label>
                      <textarea
                        rows={3}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="e.g. Report at 8:30 AM near Anand Dham Ashram."
                        className="mt-1.5 w-full rounded-xl border border-[#0D241B]/15 p-3 text-sm"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(null)}
                        className="rounded-xl border border-[#0D241B]/15 px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveNotes}
                        className="rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. SERVICES & PRICES */}
          {tab === 'services' && (
            <AdminServicesPanel
              services={services}
              onRefresh={() => {
                onRefreshPublic();
                loadAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 4. PACKAGES */}
          {tab === 'packages' && (
            <AdminPackagesPanel
              packages={packages}
              onRefresh={() => {
                onRefreshPublic();
                loadAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 5. MEDIA, BANNERS & TESTIMONIALS */}
          {tab === 'media' && (
            <AdminMediaAndContentPanel
              gallery={gallery}
              banners={banners}
              testimonials={testimonials}
              onRefresh={() => {
                onRefreshPublic();
                loadAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 6. CUSTOMERS & CONTACT INQUIRIES */}
          {tab === 'customers' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-6">
                <h2 className="font-display text-xl font-semibold text-[#0D241B]">
                  Customers ({customers.length})
                </h2>
                <div className="mt-4 divide-y divide-[#0D241B]/8">
                  {customers.length === 0 ? (
                    <p className="text-sm text-[#4C6158]">No customer records yet.</p>
                  ) : (
                    customers.map((c) => (
                      <div key={c.id} className="py-3 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium text-[#0D241B]">{c.name}</p>
                          <p className="font-mono text-xs text-[#4C6158]">{c.phone}</p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#9E7C3B] tabular-nums">
                          {c.total_bookings} booking{c.total_bookings === 1 ? '' : 's'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-6">
                <h2 className="font-display text-xl font-semibold text-[#0D241B]">
                  Contact Inquiries ({inquiries.length})
                </h2>
                <div className="mt-4 divide-y divide-[#0D241B]/8">
                  {inquiries.length === 0 ? (
                    <p className="text-sm text-[#4C6158]">No inquiries received yet.</p>
                  ) : (
                    inquiries.map((inq) => (
                      <div key={inq.id} className="py-3 space-y-1">
                        <div className="flex justify-between text-xs">
                          <strong className="text-[#0D241B]">{inq.name} · {inq.phone}</strong>
                          <span className="text-[#4C6158]">{inq.subject}</span>
                        </div>
                        <p className="text-xs text-[#4C6158]">{inq.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. UPI & WEBSITE SETTINGS */}
          {tab === 'settings' && (
            <AdminSettingsPanel
              settings={settings}
              onRefresh={() => {
                onRefreshPublic();
                loadAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 8. AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-[#0D241B]">
                Admin Audit Trail
              </h2>
              <div className="mt-4 divide-y divide-[#0D241B]/8 text-xs">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-[#0D241B] mr-2">{log.action}</span>
                      <span className="text-[#4C6158]">{log.details}</span>
                    </div>
                    <span className="font-mono text-[#4C6158] tabular-nums">
                      {log.admin_email} · {log.created_at}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

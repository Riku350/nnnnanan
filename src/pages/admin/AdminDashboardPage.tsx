import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Images,
  ListChecks,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Search,
  Settings,
  Users,
  X,
  XCircle,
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
  AdminContactSettingsPanel,
  AdminPackagesAndPricesPanel,
  AdminPhotoVideoPanel,
  AdminWebsiteSettingsPanel,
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

type SimpleAdminSection =
  | 'today'
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'all'
  | 'customers'
  | 'packages'
  | 'media'
  | 'settings'
  | 'contact'
  | 'downloads';

const BOOKING_SECTIONS: SimpleAdminSection[] = ['today', 'pending', 'confirmed', 'cancelled', 'all'];

function statusHindiLabel(status: BookingStatus): string {
  switch (status) {
    case 'Pending':
      return 'नई बुकिंग (Pending)';
    case 'Confirmed':
      return 'कन्फर्म (Confirmed)';
    case 'Completed':
      return 'पूर्ण (Completed)';
    case 'Rejected':
      return 'रद्द (Cancelled)';
  }
}

function statusColorClass(status: BookingStatus): string {
  switch (status) {
    case 'Confirmed':
      return 'text-emerald-700';
    case 'Completed':
      return 'text-[#0F2B20]';
    case 'Rejected':
      return 'text-red-700';
    default:
      return 'text-amber-800';
  }
}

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
  const [section, setSection] = useState<SimpleAdminSection>('today');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Feedback & Error banner (never fake success)
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Admin data states
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [todayCount, setTodayCount] = useState<number>(0);
  const [searchQ, setSearchQ] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [inquiries, setInquiries] = useState<
    Array<{ id: string; name: string; phone: string; subject: string; message: string; created_at: string }>
  >([]);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  // Desk note modal
  const [noteBooking, setNoteBooking] = useState<BookingRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    window.setTimeout(() => {
      setToast((cur) => (cur?.msg === msg ? null : cur));
    }, 5000);
  }, []);

  const checkAuth = useCallback(async () => {
    setAuthLoading(true);
    try {
      const st = await fetchAuthStatus();
      setAuthStatus(st);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to verify admin session.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loadBookingsForSection = useCallback(async () => {
    const params: { q?: string; status?: string; filter?: 'today' } = {};
    if (searchQ.trim()) params.q = searchQ.trim();
    if (section === 'today') params.filter = 'today';
    else if (section === 'pending') params.status = 'Pending';
    else if (section === 'confirmed') params.status = 'Confirmed';
    else if (section === 'cancelled') params.status = 'Rejected';

    const res = await fetchAdminBookings(params);
    setBookings(res.bookings);
  }, [section, searchQ]);

  const loadAllAdminData = useCallback(async () => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [an, todayBk, cu, inq, ban, test, logs] = await Promise.all([
        fetchAdminAnalytics(),
        fetchAdminBookings({ filter: 'today' }),
        fetchAdminCustomers(),
        fetchAdminInquiries(),
        fetchAdminBanners(),
        fetchAdminTestimonials(),
        fetchAdminAuditLogs(),
      ]);
      setAnalytics(an);
      setTodayCount(todayBk.bookings.length);
      setCustomers(cu.customers);
      setInquiries(inq.inquiries);
      setBanners(ban.banners);
      setTestimonials(test.testimonials);
      setAuditLogs(logs.logs);
      await loadBookingsForSection();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'डेटा लोड करने में समस्या हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setDataLoading(false);
    }
  }, [loadBookingsForSection]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authStatus?.authenticated) {
      loadAllAdminData();
    }
  }, [authStatus?.authenticated, loadAllAdminData]);

  // Refetch bookings when switching booking section or searching
  useEffect(() => {
    if (!authStatus?.authenticated) return;
    if (BOOKING_SECTIONS.includes(section) || section === 'downloads') {
      loadBookingsForSection().catch((err) =>
        notify(err instanceof Error ? err.message : 'बुकिंग लोड नहीं हो सकी।', true)
      );
    }
  }, [authStatus?.authenticated, section, searchQ, loadBookingsForSection, notify]);

  // Realtime WebSocket refresh
  useEffect(() => {
    if (!authStatus?.authenticated || !lastBookingEvent) return;
    loadAllAdminData();
    notify(
      `नई अपडेट: ${lastBookingEvent.booking_code} (${lastBookingEvent.customer_name}) — ${lastBookingEvent.status}`
    );
  }, [lastBookingEvent, authStatus?.authenticated, loadAllAdminData, notify]);

  const handleStatusChange = async (booking: BookingRecord, nextStatus: BookingStatus) => {
    setUpdatingId(booking.id);
    try {
      await updateAdminBooking(booking.id, { status: nextStatus });
      const label =
        nextStatus === 'Confirmed'
          ? 'कन्फर्म (Confirmed)'
          : nextStatus === 'Rejected'
          ? 'रद्द (Rejected)'
          : nextStatus;
      notify(`बुकिंग ${booking.booking_code} अब ${label} हो गई है।`);
      await loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'बुकिंग अपडेट नहीं हो सकी।', true);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveNote = async () => {
    if (!noteBooking) return;
    setSavingNote(true);
    try {
      await updateAdminBooking(noteBooking.id, { admin_notes: noteDraft });
      notify(`बुकिंग ${noteBooking.booking_code} में नोट सेव हो गया।`);
      setNoteBooking(null);
      await loadAllAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'नोट सेव नहीं हो सका।', true);
    } finally {
      setSavingNote(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    await checkAuth();
  };

  if (authLoading || !authStatus) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0F2B20] text-[#DFC07F] p-6 text-center">
        <p className="font-display text-2xl">एडमिन लॉगिन जांच हो रही है...</p>
        <p className="mt-1 text-xs text-[#FAF8F2]/70">Verifying Admin Session</p>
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

  // Exact 11 Content Sections + 12th Logout Button
  const NAV_ITEMS: Array<{
    id: SimpleAdminSection;
    label: string;
    sub: string;
    badge?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'today', label: 'आज की बुकिंग', sub: "Today's Bookings", badge: todayCount, icon: Calendar },
    {
      id: 'pending',
      label: 'नई बुकिंग',
      sub: 'Pending Requests',
      badge: analytics?.pendingBookings,
      icon: Clock,
    },
    {
      id: 'confirmed',
      label: 'Confirm Booking',
      sub: 'कन्फर्म बुकिंग',
      badge: analytics?.confirmedBookings,
      icon: CheckCircle2,
    },
    { id: 'cancelled', label: 'Cancel Booking', sub: 'रद्द बुकिंग', icon: XCircle },
    {
      id: 'all',
      label: 'सभी बुकिंग',
      sub: 'All Bookings',
      badge: analytics?.totalBookings,
      icon: ListChecks,
    },
    {
      id: 'customers',
      label: 'ग्राहक की जानकारी',
      sub: 'Customers & Inquiries',
      badge: analytics?.totalCustomers,
      icon: Users,
    },
    { id: 'packages', label: 'पैकेज और कीमत', sub: 'Packages & Prices', icon: Package },
    { id: 'media', label: 'फोटो और वीडियो', sub: 'Photos & Videos', icon: Images },
    { id: 'settings', label: 'वेबसाइट सेटिंग', sub: 'UPI, QR & Banners', icon: Settings },
    { id: 'contact', label: 'WhatsApp और Contact', sub: 'Phone & Address', icon: Phone },
    { id: 'downloads', label: 'Booking Download', sub: 'PDF & Excel CSV', icon: Download },
  ];

  const currentNav = NAV_ITEMS.find((i) => i.id === section);
  const cleanWa = (phone: string) => phone.replace(/\D/g, '');

  const renderBookingCards = (list: BookingRecord[]) => {
    if (list.length === 0) {
      return (
        <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-10 text-center space-y-2">
          <CalendarCheck className="h-10 w-10 text-[#C8A45D] mx-auto" />
          <p className="text-base font-semibold text-[#0F2B20]">
            यहाँ अभी कोई बुकिंग नहीं है / No bookings found
          </p>
          <p className="text-sm text-[#4C6158]">
            जैसे ही कोई ग्राहक वेबसाइट से बुकिंग करेगा, वह तुरंत यहाँ दिखाई देगी।
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {list.map((b) => {
          const busy = updatingId === b.id;
          const waPhone = cleanWa(b.customer_phone);
          const waHref = `https://wa.me/91${waPhone.slice(-10)}?text=${encodeURIComponent(
            `Namaste ${b.customer_name} ji, Riddhi Siddhi Yatra Club (Laxman Jhula) se aapki booking ${b.booking_code} (${b.service_name}, ${b.travel_date}) ka status: ${b.status}.`
          )}`;

          return (
            <article
              key={b.id}
              className="rounded-2xl border border-[#0F2B20]/12 bg-white p-5 space-y-4 shadow-xs"
            >
              {/* Header row: Booking ID + Status */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F2B20]/10 pb-3">
                <div>
                  <span className="text-xs text-[#4C6158]">Booking ID</span>
                  <p className="font-mono text-base font-bold text-[#0F2B20]">{b.booking_code}</p>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${statusColorClass(b.status)}`}>
                    {statusHindiLabel(b.status)}
                  </span>
                  <p className="font-mono text-base font-bold text-[#0F2B20] tabular-nums">
                    ₹{b.total_amount.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Clean Customer & Trip Details Grid */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-sm">
                <div>
                  <span className="text-xs text-[#4C6158]">ग्राहक का नाम / Customer</span>
                  <p className="font-semibold text-[#0F2B20]">{b.customer_name}</p>
                </div>
                <div>
                  <span className="text-xs text-[#4C6158]">मोबाइल नंबर / Mobile</span>
                  <p className="font-mono font-semibold text-[#0F2B20] tabular-nums">
                    {b.customer_phone}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#4C6158]">सेवा / Service</span>
                  <p className="font-semibold text-[#0F2B20]">{b.service_name}</p>
                </div>
                <div>
                  <span className="text-xs text-[#4C6158]">यात्रा तारीख और लोग / Date & People</span>
                  <p className="font-mono font-semibold text-[#0F2B20] tabular-nums">
                    {b.travel_date} · {b.people_count} लोग
                  </p>
                </div>
              </div>

              {(b.notes || b.admin_notes) && (
                <div className="rounded-xl bg-[#FAF8F2] p-3 text-xs space-y-1 text-[#4C6158]">
                  {b.notes && (
                    <p>
                      <strong className="text-[#0F2B20]">ग्राहक संदेश:</strong> {b.notes}
                    </p>
                  )}
                  {b.admin_notes && (
                    <p>
                      <strong className="text-[#0F2B20]">एडमिन नोट:</strong> {b.admin_notes}
                    </p>
                  )}
                </div>
              )}

              {/* Two Prominent Action Buttons: Confirm Booking / Reject Booking */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
                <button
                  type="button"
                  disabled={busy || b.status === 'Confirmed'}
                  onClick={() => handleStatusChange(b, 'Confirmed')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-45 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>{busy ? 'अपडेट...' : 'Confirm Booking'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy || b.status === 'Rejected'}
                  onClick={() => handleStatusChange(b, 'Rejected')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-45 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                  <span>Reject Booking</span>
                </button>
              </div>

              {/* Secondary Practical Buttons: Call, WhatsApp, Note, PDF */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[#0F2B20]/10 pt-3">
                <a
                  href={`tel:${waPhone}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0F2B20]/15 bg-[#FAF8F2] px-3 text-xs font-semibold text-[#0F2B20] hover:bg-[#EFECE3]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#9E7C3B]" /> Call
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
                {b.status === 'Confirmed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange(b, 'Completed')}
                    className="min-h-[40px] rounded-xl border border-[#0F2B20]/20 bg-white px-3 text-xs font-semibold text-[#0F2B20] hover:bg-[#FAF8F2] cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNoteBooking(b);
                    setNoteDraft(b.admin_notes || '');
                  }}
                  className="min-h-[40px] rounded-xl border border-[#0F2B20]/15 bg-white px-3 text-xs font-semibold text-[#0F2B20] hover:bg-[#FAF8F2] cursor-pointer"
                >
                  नोट लिखें (Note)
                </button>
                <button
                  type="button"
                  onClick={() => downloadBookingPdf(b, settings)}
                  className="ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F2B20] px-3.5 text-xs font-semibold text-[#DFC07F] hover:bg-[#173c2d] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> रसीद PDF
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF8F2] text-[#0F2B20] flex flex-col lg:flex-row">
      {/* Desktop Forest Green Sidebar — Exact 12 Simple Hindi/English Items */}
      <aside className="hidden lg:flex w-72 shrink-0 bg-[#0F2B20] text-[#FAF8F2] flex-col justify-between sticky top-0 h-screen overflow-y-auto">
        <div>
          <div className="p-5 border-b border-white/10">
            <p className="font-display text-2xl font-semibold text-[#DFC07F]">
              Riddhi Siddhi Admin
            </p>
            <p className="mt-1 text-xs text-[#FAF8F2]/75 truncate">{authStatus.email}</p>
            <div className="mt-2.5 flex items-center gap-2 text-xs text-[#FAF8F2]/80">
              <span
                className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}
                aria-hidden="true"
              />
              <span>{wsConnected ? 'लाइव सिंक चालू है' : 'कनेक्ट हो रहा है...'}</span>
            </div>
          </div>

          <nav className="p-3 space-y-1.5" aria-label="Admin navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C8A45D] text-[#0F2B20] font-bold'
                      : 'text-[#FAF8F2]/90 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="truncate">
                      <span className="block text-sm leading-tight">{item.label}</span>
                      <span
                        className={`block text-[11px] leading-tight ${
                          active ? 'text-[#0F2B20]/80' : 'text-[#FAF8F2]/60'
                        }`}
                      >
                        {item.sub}
                      </span>
                    </span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
                        active ? 'bg-[#0F2B20] text-[#DFC07F]' : 'bg-white/10 text-[#DFC07F]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* 12th Item: Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-red-200 hover:bg-red-950/60 cursor-pointer mt-2 border-t border-white/10 pt-3"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span>
                <span className="block text-sm font-semibold leading-tight">Logout</span>
                <span className="block text-[11px] text-red-200/75">लॉगआउट करें</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-3.5 text-xs font-semibold text-[#FAF8F2] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>वेबसाइट देखें / View Website</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar + Full-Screen Easy Menu Drawer */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#0F2B20] text-[#FAF8F2] px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileNavOpen((o) => !o)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/10 px-3.5 text-sm font-semibold text-[#DFC07F] cursor-pointer"
        >
          {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          <span>मेनू (Menu)</span>
        </button>
        <div className="min-w-0 text-center">
          <p className="font-display text-lg font-semibold text-[#DFC07F] truncate">
            {currentNav?.label}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToSite}
          className="min-h-[44px] rounded-xl border border-white/20 px-3 text-xs font-semibold text-white cursor-pointer"
        >
          Site
        </button>
      </div>

      {mobileNavOpen && (
        <div className="lg:hidden bg-[#0F2B20] text-[#FAF8F2] px-4 pb-5 pt-2 border-b border-white/15 grid grid-cols-2 gap-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex min-h-[54px] items-center gap-2.5 rounded-xl px-3 py-2 text-left cursor-pointer ${
                  active ? 'bg-[#C8A45D] text-[#0F2B20] font-bold' : 'bg-white/10 text-[#FAF8F2]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-bold truncate">{item.label}</span>
                  {typeof item.badge === 'number' && (
                    <span className="block font-mono text-[11px] opacity-80">({item.badge})</span>
                  )}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[54px] items-center gap-2.5 rounded-xl bg-red-900/50 px-3 py-2 text-left text-red-100 font-semibold text-xs cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout / लॉगआउट</span>
          </button>
        </div>
      )}

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Header */}
        <header className="hidden lg:flex sticky top-0 z-30 h-16 items-center justify-between gap-4 border-b border-[#0F2B20]/10 bg-white px-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#0F2B20]">
              {currentNav?.label}{' '}
              <span className="text-sm font-sans font-normal text-[#4C6158]">· {currentNav?.sub}</span>
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadAllAdminData()}
              disabled={dataLoading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0F2B20]/15 bg-[#FAF8F2] px-3.5 text-xs font-semibold text-[#0F2B20] hover:bg-[#EFECE3] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
              <span>ताज़ा करें (Refresh)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadBookingsCsv().catch((e) =>
                  notify(e instanceof Error ? e.message : 'Export failed', true)
                )
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F2B20] px-4 text-xs font-semibold text-[#DFC07F] hover:bg-[#173c2d] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </header>

        {/* Real Feedback / Error Banner */}
        {toast && (
          <div
            role="status"
            className={`mx-4 mt-4 lg:mx-8 flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
              toast.isError
                ? 'border border-red-300 bg-red-50 text-red-800'
                : 'border border-[#C8A45D]/50 bg-[#0F2B20] text-[#DFC07F]'
            }`}
          >
            <span>{toast.msg}</span>
            <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {dataError && (
          <div className="mx-4 mt-4 lg:mx-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => loadAllAdminData()}
              className="min-h-[38px] rounded-lg bg-red-700 px-3.5 text-xs font-semibold text-white cursor-pointer"
            >
              पुनः प्रयास करें (Retry)
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 space-y-6">
          {/* Quick Large Stat Cards on Booking Views */}
          {BOOKING_SECTIONS.includes(section) && analytics && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { id: 'today' as const, label: 'आज की बुकिंग', val: todayCount },
                { id: 'pending' as const, label: 'नई बुकिंग (Pending)', val: analytics.pendingBookings },
                { id: 'confirmed' as const, label: 'Confirm Booking', val: analytics.confirmedBookings },
                { id: 'all' as const, label: 'कुल बुकिंग (Total)', val: analytics.totalBookings },
              ].map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSection(card.id)}
                  className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                    section === card.id
                      ? 'border-[#C8A45D] bg-[#0F2B20] text-[#FAF8F2]'
                      : 'border-[#0F2B20]/10 bg-white text-[#0F2B20] hover:bg-[#FAF8F2]'
                  }`}
                >
                  <p className={`text-xs font-medium ${section === card.id ? 'text-[#DFC07F]' : 'text-[#4C6158]'}`}>
                    {card.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold tabular-nums">{card.val}</p>
                </button>
              ))}
            </div>
          )}

          {/* 1–5: BOOKINGS SECTIONS (आज की बुकिंग / नई बुकिंग / Confirm / Cancel / सभी बुकिंग) */}
          {BOOKING_SECTIONS.includes(section) && (
            <div className="space-y-4">
              {/* Simple Search by Mobile Number or Booking ID */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4C6158]" />
                  <input
                    type="text"
                    placeholder="मोबाइल नंबर या Booking ID से खोजें (Search phone or Booking ID)..."
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white pl-11 pr-4 text-sm focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
                {searchQ && (
                  <button
                    type="button"
                    onClick={() => setSearchQ('')}
                    className="min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white px-4 text-sm font-semibold text-[#0F2B20] cursor-pointer"
                  >
                    साफ़ करें (Clear)
                  </button>
                )}
              </div>

              {dataLoading && bookings.length === 0 ? (
                <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-10 text-center text-sm text-[#4C6158]">
                  बुकिंग लोड हो रही हैं...
                </div>
              ) : (
                renderBookingCards(bookings)
              )}
            </div>
          )}

          {/* 6. ग्राहक की जानकारी (CUSTOMERS & INQUIRIES) */}
          {section === 'customers' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6">
                <h2 className="font-display text-2xl font-semibold text-[#0F2B20]">
                  ग्राहक सूची / Customers ({customers.length})
                </h2>
                <div className="mt-4 divide-y divide-[#0F2B20]/10">
                  {customers.length === 0 ? (
                    <p className="text-sm text-[#4C6158]">अभी कोई ग्राहक रिकॉर्ड नहीं है।</p>
                  ) : (
                    customers.map((c) => {
                      const waNum = cleanWa(c.phone);
                      return (
                        <div key={c.id} className="py-3.5 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#0F2B20]">{c.name}</p>
                            <p className="font-mono text-xs text-[#4C6158] tabular-nums">{c.phone}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#9E7C3B] tabular-nums">
                              {c.total_bookings} बुकिंग
                            </span>
                            <a
                              href={`tel:${waNum}`}
                              className="inline-flex min-h-[36px] items-center rounded-lg border border-[#0F2B20]/15 px-2.5 text-xs font-semibold text-[#0F2B20]"
                            >
                              Call
                            </a>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6">
                <h2 className="font-display text-2xl font-semibold text-[#0F2B20]">
                  ग्राहक पूछताछ / Inquiries ({inquiries.length})
                </h2>
                <div className="mt-4 divide-y divide-[#0F2B20]/10">
                  {inquiries.length === 0 ? (
                    <p className="text-sm text-[#4C6158]">अभी कोई नया संदेश नहीं आया है।</p>
                  ) : (
                    inquiries.map((inq) => (
                      <div key={inq.id} className="py-3.5 space-y-1">
                        <div className="flex flex-wrap justify-between gap-2 text-xs">
                          <strong className="text-[#0F2B20]">
                            {inq.name} · {inq.phone}
                          </strong>
                          <span className="text-[#9E7C3B] font-semibold">{inq.subject}</span>
                        </div>
                        <p className="text-sm text-[#4C6158]">{inq.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 7. पैकेज और कीमत (PACKAGES & PRICES) */}
          {section === 'packages' && (
            <AdminPackagesAndPricesPanel
              services={services}
              packages={packages}
              onRefresh={() => {
                onRefreshPublic();
                loadAllAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 8. फोटो और वीडियो (PHOTOS & VIDEOS) */}
          {section === 'media' && (
            <AdminPhotoVideoPanel
              gallery={gallery}
              testimonials={testimonials}
              onRefresh={() => {
                onRefreshPublic();
                loadAllAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 9. वेबसाइट सेटिंग (WEBSITE SETTINGS, UPI & BANNERS) */}
          {section === 'settings' && (
            <AdminWebsiteSettingsPanel
              settings={settings}
              banners={banners}
              auditLogs={auditLogs}
              onRefresh={() => {
                onRefreshPublic();
                loadAllAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 10. WhatsApp और Contact */}
          {section === 'contact' && (
            <AdminContactSettingsPanel
              settings={settings}
              onRefresh={() => {
                onRefreshPublic();
                loadAllAdminData();
              }}
              onNotify={notify}
            />
          )}

          {/* 11. Booking Download (PDF & CSV Export) */}
          {section === 'downloads' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#C8A45D]/40 bg-[#0F2B20] p-6 text-[#FAF8F2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#DFC07F]">
                    सभी बुकिंग Excel / CSV में डाउनलोड करें
                  </h2>
                  <p className="mt-1 text-sm text-[#FAF8F2]/80">
                    Download complete booking records spreadsheet for accounting & offline records.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadBookingsCsv().catch((e) =>
                      notify(e instanceof Error ? e.message : 'Export failed.', true)
                    )
                  }
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C8A45D] px-6 text-sm font-bold text-[#0F2B20] hover:bg-[#b8934b] cursor-pointer shrink-0"
                >
                  <FileSpreadsheet className="h-5 w-5" />
                  <span>Excel / CSV डाउनलोड करें</span>
                </button>
              </div>

              <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-[#0F2B20]">
                  अलग-अलग बुकिंग रसीद डाउनलोड करें / Individual Booking PDFs
                </h3>
                {bookings.length === 0 ? (
                  <p className="text-sm text-[#4C6158]">अभी कोई बुकिंग उपलब्ध नहीं है।</p>
                ) : (
                  <div className="divide-y divide-[#0F2B20]/10">
                    {bookings.map((b) => (
                      <div
                        key={b.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#0F2B20]">
                            <span className="font-mono text-xs text-[#9E7C3B] mr-2">
                              {b.booking_code}
                            </span>
                            {b.customer_name} ({b.customer_phone})
                          </p>
                          <p className="text-xs text-[#4C6158]">
                            {b.service_name} · {b.travel_date} · {b.people_count} लोग ·{' '}
                            {statusHindiLabel(b.status)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadBookingPdf(b, settings)}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F2B20] px-4 text-xs font-semibold text-[#DFC07F] hover:bg-[#173c2d] cursor-pointer"
                        >
                          <Download className="h-4 w-4" />
                          <span>रसीद PDF डाउनलोड</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Simple Desk Note Modal */}
      {noteBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#0F2B20]">
                एडमिन नोट · {noteBooking.booking_code}
              </h3>
              <button type="button" onClick={() => setNoteBooking(null)} className="cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[#4C6158]">
              {noteBooking.customer_name} ({noteBooking.customer_phone}) · {noteBooking.service_name}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#0F2B20]">
                ग्राहक के लिए निर्देश / Remarks (रसीद और ट्रैकर पर दिखेगा)
              </label>
              <textarea
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="जैसे: सुबह 8:30 बजे Anand Dham Ashram के पास रिपोर्ट करें।"
                className="mt-1.5 w-full rounded-xl border border-[#0F2B20]/20 p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteBooking(null)}
                className="min-h-[42px] rounded-xl border border-[#0F2B20]/15 px-4 text-xs font-semibold cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                disabled={savingNote}
                onClick={handleSaveNote}
                className="min-h-[42px] rounded-xl bg-[#0F2B20] px-5 text-xs font-semibold text-[#DFC07F] cursor-pointer"
              >
                {savingNote ? 'सेव...' : 'नोट सेव करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Download, QrCode, Search, XCircle } from 'lucide-react';
import { trackBookings } from '../lib/api';
import { downloadBookingPdf } from '../lib/pdf';
import type { BookingRecord, BookingStatus, SiteSettings } from '../types/domain';

interface MyBookingPageProps {
  initialCode?: string;
  initialPhone?: string;
  settings: SiteSettings;
  liveUpdatedBooking?: BookingRecord | null;
  onOpenBooking: () => void;
}

const STATUS_LABELS: Record<BookingStatus, { label: string; textClass: string; icon: React.ReactNode }> = {
  Pending: {
    label: 'Pending (प्रतीक्षा में)',
    textClass: 'text-amber-700',
    icon: <Clock className="h-4 w-4 text-amber-600" />,
  },
  Confirmed: {
    label: 'Confirmed (कन्फर्म)',
    textClass: 'text-emerald-700',
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  },
  Completed: {
    label: 'Completed (पूर्ण)',
    textClass: 'text-sky-700',
    icon: <CheckCircle2 className="h-4 w-4 text-sky-600" />,
  },
  Rejected: {
    label: 'Cancelled / Rejected (रद्द)',
    textClass: 'text-red-700',
    icon: <XCircle className="h-4 w-4 text-red-600" />,
  },
};

export const MyBookingPage: React.FC<MyBookingPageProps> = ({
  initialCode = '',
  initialPhone = '',
  settings,
  liveUpdatedBooking,
  onOpenBooking,
}) => {
  const [phone, setPhone] = useState(initialPhone);
  const [bookingCode, setBookingCode] = useState(initialCode);
  const [results, setResults] = useState<BookingRecord[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (searchPhone: string, searchCode: string) => {
    setError(null);
    if (!searchPhone.trim() && !searchCode.trim()) {
      setError('कृपया अपना मोबाइल नंबर या Booking ID दर्ज करें (Enter mobile number or Booking ID).');
      return;
    }
    setLoading(true);
    try {
      const { bookings } = await trackBookings({
        phone: searchPhone.trim(),
        bookingCode: searchCode.trim(),
      });
      setResults(bookings);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch booking records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode || initialPhone) {
      setBookingCode(initialCode);
      setPhone(initialPhone);
      runSearch(initialPhone, initialCode);
    }
  }, [initialCode, initialPhone]);

  useEffect(() => {
    if (!liveUpdatedBooking) return;
    setResults((prev) => prev.map((b) => (b.id === liveUpdatedBooking.id ? liveUpdatedBooking : b)));
  }, [liveUpdatedBooking]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-16">
      <p className="text-xs font-semibold text-[#9A7835]">मेरी बुकिंग · Track My Booking</p>
      <h1 className="mt-1 font-display text-4xl font-semibold text-[#0F2B20]">
        अपनी बुकिंग चेक करें (Check Booking Status)
      </h1>
      <p className="mt-2 text-sm text-[#52675E]">
        मोबाइल नंबर या Booking ID डालकर अपनी बुकिंग का स्टेटस देखें और रसीद (PDF) डाउनलोड करें।
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(phone, bookingCode);
        }}
        className="mt-6 rounded-2xl border border-[#0F2B20]/10 bg-white p-6 space-y-4"
      >
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="track-phone" className="block text-xs font-semibold text-[#0F2B20]">
              मोबाइल नंबर (Mobile Number)
            </label>
            <input
              id="track-phone"
              type="tel"
              inputMode="numeric"
              placeholder="10-digit mobile"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-[#FAF8F2] px-3.5 text-sm font-mono tabular-nums focus:border-[#C8A45D] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="track-code" className="block text-xs font-semibold text-[#0F2B20]">
              Booking ID (Optional)
            </label>
            <input
              id="track-code"
              type="text"
              placeholder="RSYC-2026-1234"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-[#FAF8F2] px-3.5 text-sm font-mono uppercase focus:border-[#C8A45D] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F2B20] px-4 text-sm font-semibold text-white hover:bg-[#163C2D] disabled:opacity-60 cursor-pointer"
            >
              <Search className="h-4 w-4 text-[#DFC07F]" />
              <span>{loading ? 'खोज रहे हैं...' : 'Search'}</span>
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 space-y-4">
        {loading && <div className="skeleton-shimmer h-36 rounded-2xl" />}

        {!loading && searched && results.length === 0 && (
          <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-8 text-center">
            <p className="font-display text-2xl font-semibold text-[#0F2B20]">कोई बुकिंग नहीं मिली</p>
            <p className="mt-1 text-sm text-[#52675E]">
              कृपया मोबाइल नंबर या Booking ID दोबारा जांचें, या नई बुकिंग करें।
            </p>
            <button
              type="button"
              onClick={onOpenBooking}
              className="mt-4 min-h-[46px] rounded-xl bg-[#0F2B20] px-5 text-sm font-semibold text-white cursor-pointer"
            >
              नई बुकिंग करें · New Booking
            </button>
          </div>
        )}

        {!loading &&
          results.map((b) => {
            const meta = STATUS_LABELS[b.status] || STATUS_LABELS.Pending;
            return (
              <div key={b.id} className="rounded-2xl border border-[#0F2B20]/12 bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0F2B20]/8 pb-3">
                  <div>
                    <span className="text-xs text-[#52675E]">Booking ID</span>
                    <p className="font-mono text-xl font-bold text-[#0F2B20] tabular-nums">{b.booking_code}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {meta.icon}
                    <span className={`text-sm font-semibold ${meta.textClass}`}>{meta.label}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
                  <div>
                    <span className="block text-xs text-[#52675E]">Service</span>
                    <span className="font-semibold text-[#0F2B20]">{b.service_name}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#52675E]">Travel Date</span>
                    <span className="font-mono font-medium tabular-nums">{b.travel_date}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#52675E]">Customer</span>
                    <span className="font-medium">{b.customer_name} ({b.people_count} pax)</span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#52675E]">Total Amount</span>
                    <span className="font-mono font-bold text-[#9A7835] tabular-nums">
                      ₹{b.total_amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {b.admin_notes && (
                  <p className="rounded-xl bg-[#FAF8F2] px-4 py-2.5 text-xs text-[#0F2B20]">
                    <strong>Desk Note:</strong> {b.admin_notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F2B20]/8 pt-4">
                  <span className="text-xs text-[#52675E]">
                    UPI: <strong className="font-mono text-[#0F2B20]">{settings.upi_id}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadBookingPdf(b, settings)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2B20] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163C2D] cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#DFC07F]" />
                    <span>रसीद डाउनलोड करें · Download PDF</span>
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* UPI Card */}
      <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl bg-[#0F2B20] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs text-[#DFC07F]">Official UPI Payment</p>
          <p className="mt-1 font-mono text-lg font-semibold">{settings.upi_id}</p>
          <p className="text-xs text-white/75">{settings.upi_payee_name} · WhatsApp: +91 {settings.whatsapp}</p>
        </div>
        {settings.payment_qr_url ? (
          <img
            src={settings.payment_qr_url}
            alt="UPI Payment QR"
            referrerPolicy="no-referrer"
            className="h-24 w-24 rounded-xl bg-white p-1.5 object-contain shrink-0"
          />
        ) : (
          <QrCode className="h-10 w-10 text-[#DFC07F] shrink-0" />
        )}
      </div>
    </div>
  );
};

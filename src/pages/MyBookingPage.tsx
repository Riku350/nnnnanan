import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  QrCode,
  Search,
  XCircle,
} from 'lucide-react';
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

const STATUS_META: Record<BookingStatus, { textClass: string; icon: React.ReactNode; help: string }> = {
  Pending: {
    textClass: 'text-amber-700',
    icon: <Clock className="h-4 w-4 text-amber-600" />,
    help: 'Received at our Laxman Jhula desk — confirmation shortly.',
  },
  Confirmed: {
    textClass: 'text-emerald-700',
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    help: 'Slot locked and confirmed! Carry your Booking ID PDF when reporting.',
  },
  Completed: {
    textClass: 'text-sky-700',
    icon: <CheckCircle2 className="h-4 w-4 text-sky-600" />,
    help: 'Journey completed — thank you for travelling with Riddhi Siddhi Yatra Club.',
  },
  Rejected: {
    textClass: 'text-red-700',
    icon: <XCircle className="h-4 w-4 text-red-600" />,
    help: 'Slot unavailable on requested date. Please contact our desk for an alternate time.',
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
      setError('Enter your 10-digit mobile number or your Booking ID (e.g. RSYC-2026-1234).');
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

  // Apply real-time WebSocket status updates immediately to displayed bookings
  useEffect(() => {
    if (!liveUpdatedBooking) return;
    setResults((prev) =>
      prev.map((b) => (b.id === liveUpdatedBooking.id ? liveUpdatedBooking : b))
    );
  }, [liveUpdatedBooking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(phone, bookingCode);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
          Live Reservation Tracker
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#0D241B] sm:text-5xl">
          Track My Booking
        </h1>
        <p className="mt-3 text-base text-[#4C6158]">
          Enter your mobile number and/or unique Booking ID to check real-time confirmation status and download your official PDF pass.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-2xl border border-[#0D241B]/10 bg-white p-6"
      >
        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="track-phone" className="block text-xs font-semibold text-[#0D241B]">
              Mobile Number
            </label>
            <input
              id="track-phone"
              type="tel"
              inputMode="numeric"
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 text-sm font-mono text-[#10241C] focus:border-[#C8A45D] focus:outline-none tabular-nums"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="track-code" className="block text-xs font-semibold text-[#0D241B]">
              Booking ID (Optional if mobile entered)
            </label>
            <input
              id="track-code"
              type="text"
              placeholder="e.g. RSYC-2026-4821"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 text-sm font-mono uppercase text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D241B] px-4 py-2.5 text-sm font-semibold text-[#FAF9F6] hover:bg-[#143327] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4 text-[#DFC07F]" />
              <span>{loading ? 'Searching...' : 'Find Booking'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Results */}
      <div className="mt-8 space-y-5">
        {loading && (
          <div className="space-y-4">
            <div className="skeleton-shimmer h-40 rounded-2xl" />
          </div>
        )}

        {!loading && searched && results.length === 0 && (
          <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-10 text-center">
            <p className="font-display text-2xl font-semibold text-[#0D241B]">
              No matching booking found
            </p>
            <p className="mt-2 text-sm text-[#4C6158]">
              Double-check your 10-digit mobile number or Booking ID, or create a fresh booking now.
            </p>
            <button
              type="button"
              onClick={onOpenBooking}
              className="mt-5 min-h-[44px] rounded-xl bg-[#0D241B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143327] cursor-pointer"
            >
              Create New Booking
            </button>
          </div>
        )}

        {!loading &&
          results.map((booking) => {
            const meta = STATUS_META[booking.status] || STATUS_META.Pending;
            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-[#0D241B]/12 bg-white p-6"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-[#0D241B]/8 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs text-[#4C6158]">Booking Reference</p>
                    <p className="mt-0.5 font-mono text-xl font-bold text-[#0D241B] tabular-nums">
                      {booking.booking_code}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {meta.icon}
                    <span className={`text-sm font-semibold ${meta.textClass}`}>
                      {booking.status}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
                  <div>
                    <span className="block text-xs text-[#4C6158]">Service</span>
                    <span className="mt-0.5 block font-semibold text-[#0D241B]">{booking.service_name}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#4C6158]">Travel Date</span>
                    <span className="mt-0.5 block font-mono font-medium text-[#0D241B] tabular-nums">
                      {booking.travel_date}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#4C6158]">Traveller</span>
                    <span className="mt-0.5 block font-medium text-[#0D241B]">
                      {booking.customer_name} ({booking.people_count} pax)
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#4C6158]">Estimated Total</span>
                    <span className="mt-0.5 block font-mono font-bold text-[#9E7C3B] tabular-nums">
                      ₹{booking.total_amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[#4C6158]">{meta.help}</p>
                {booking.admin_notes && (
                  <p className="mt-2 rounded-xl bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#0D241B]">
                    <strong>Desk Note:</strong> {booking.admin_notes}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#0D241B]/8 pt-4">
                  <span className="text-xs text-[#4C6158]">
                    UPI Desk: <strong className="font-mono text-[#0D241B]">{settings.upi_id}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadBookingPdf(booking, settings)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-[#FAF9F6] hover:bg-[#143327] transition-colors cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#DFC07F]" />
                    <span>Download Confirmation PDF</span>
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* UPI Payment Reference Card */}
      <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#C8A45D]/35 bg-[#0D241B] p-6 text-[#FAF9F6] sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#DFC07F]">Official Advance / Desk Payment</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
            Pay Safely via Verified UPI
          </h2>
          <p className="mt-1.5 text-sm text-[#FAF9F6]/80">
            UPI ID: <span className="font-mono font-semibold text-[#DFC07F]">{settings.upi_id}</span>
          </p>
          <p className="mt-1 text-xs text-[#FAF9F6]/65">
            Payee: {settings.upi_payee_name} · Share screenshot on WhatsApp (+91 {settings.whatsapp}) with your Booking ID.
          </p>
        </div>
        {settings.payment_qr_url ? (
          <img
            src={settings.payment_qr_url}
            alt="Riddhi Siddhi Yatra Club UPI QR Code"
            referrerPolicy="no-referrer"
            className="h-28 w-28 rounded-xl bg-white p-2 object-contain shrink-0"
          />
        ) : (
          <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-[#C8A45D]/40 bg-[#143327] text-center text-[#DFC07F]">
            <QrCode className="h-8 w-8" />
            <span className="mt-1 text-[10px]">UPI Verified</span>
          </div>
        )}
      </div>
    </div>
  );
};

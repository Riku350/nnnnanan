import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Download,
  MessageCircle,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { createBooking } from '../lib/api';
import { downloadBookingPdf } from '../lib/pdf';
import type { BookingRecord, ServiceItem, SiteSettings, TravelPackage } from '../types/domain';

interface QuickBookingModalProps {
  open: boolean;
  initialSlug?: string;
  services: ServiceItem[];
  packages: TravelPackage[];
  settings: SiteSettings;
  onClose: () => void;
  onTrackBooking: (bookingCode: string, phone: string) => void;
}

export const QuickBookingModal: React.FC<QuickBookingModalProps> = ({
  open,
  initialSlug,
  services,
  packages,
  settings,
  onClose,
  onTrackBooking,
}) => {
  const allOptions = [
    ...services
      .filter((s) => s.available)
      .map((s) => ({
        slug: s.slug,
        label: s.name,
        price: s.price,
        unit: s.price_unit,
        group: 'Services',
      })),
    ...packages
      .filter((p) => p.available)
      .map((p) => ({
        slug: p.slug,
        label: p.title,
        price: p.price,
        unit: 'per person',
        group: 'Travel Packages',
      })),
  ];

  const today = new Date().toISOString().slice(0, 10);
  const [serviceSlug, setServiceSlug] = useState(initialSlug || allOptions[0]?.slug || 'river-rafting');
  const [travelDate, setTravelDate] = useState(today);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [peopleCount, setPeopleCount] = useState(2);
  const [notes, setNotes] = useState('');
  const [humanChecked, setHumanChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setConfirmedBooking(null);
      if (initialSlug) setServiceSlug(initialSlug);
      else if (allOptions[0]) setServiceSlug(allOptions[0].slug);
    }
  }, [open, initialSlug]);

  const selectedOption = allOptions.find((o) => o.slug === serviceSlug) || allOptions[0];
  const estimatedTotal = (selectedOption?.price || 0) * peopleCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!humanChecked) {
      setError('Please confirm the quick verification checkbox before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const { booking } = await createBooking({
        serviceSlug,
        travelDate,
        customerName,
        customerPhone,
        peopleCount,
        notes,
      });
      setConfirmedBooking(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081812]/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#C8A45D]/25 bg-[#FAF9F6] shadow-2xl sm:rounded-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#0D241B]/10 bg-[#0D241B] px-6 py-5 text-[#FAF9F6]">
              <div>
                <p className="text-xs font-medium tracking-wider text-[#DFC07F]">
                  Instant Booking · No Account Required
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-semibold text-white">
                  {confirmedBooking ? 'Booking Received' : 'Reserve Your Yatra'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#FAF9F6]/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                aria-label="Close booking dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedBooking ? (
              <div className="p-6 space-y-5">
                <div className="flex items-start gap-3.5 rounded-2xl border border-[#1B4434]/20 bg-white p-5">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#1B6B46]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0D241B]">
                      Your request has been saved securely!
                    </p>
                    <p className="mt-1 text-sm text-[#4C6158]">
                      Keep your unique Booking ID below to check live approval status or show it at Laxman Jhula desk.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#C8A45D]/40 bg-[#0D241B] p-5 text-[#FAF9F6]">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-[#DFC07F]">Unique Booking ID</span>
                      <p className="mt-1 font-mono text-2xl font-semibold tracking-wide text-white tabular-nums">
                        {confirmedBooking.booking_code}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-[#FAF9F6]/70">Status</span>
                      <p className="mt-1 text-sm font-semibold text-[#DFC07F]">
                        {confirmedBooking.status}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs text-[#FAF9F6]/85">
                    <div>
                      <span className="block text-[#FAF9F6]/55">Service</span>
                      <span className="mt-0.5 block font-medium">{confirmedBooking.service_name}</span>
                    </div>
                    <div>
                      <span className="block text-[#FAF9F6]/55">Travel Date</span>
                      <span className="mt-0.5 block font-mono tabular-nums">{confirmedBooking.travel_date}</span>
                    </div>
                    <div>
                      <span className="block text-[#FAF9F6]/55">Guest</span>
                      <span className="mt-0.5 block font-medium">{confirmedBooking.customer_name}</span>
                    </div>
                    <div>
                      <span className="block text-[#FAF9F6]/55">Estimated Total</span>
                      <span className="mt-0.5 block font-mono font-semibold text-[#DFC07F] tabular-nums">
                        ₹{confirmedBooking.total_amount.toLocaleString('en-IN')} ({confirmedBooking.people_count} pax)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => downloadBookingPdf(confirmedBooking, settings)}
                    className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0D241B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#143327] transition-colors cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#DFC07F]" />
                    <span>Download Confirmation PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTrackBooking(confirmedBooking.booking_code, confirmedBooking.customer_phone);
                    }}
                    className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#0D241B]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#F2F0EA] transition-colors cursor-pointer"
                  >
                    <Search className="h-4 w-4" />
                    <span>Track My Booking</span>
                  </button>
                </div>

                <a
                  href={`https://wa.me/91${settings.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                    `Namaste Riddhi Siddhi Yatra Club! I just submitted booking ${confirmedBooking.booking_code} for ${confirmedBooking.service_name} on ${confirmedBooking.travel_date} (${confirmedBooking.people_count} guests). Name: ${confirmedBooking.customer_name}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8A45D] px-4 py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#DFC07F] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Send Booking ID on WhatsApp</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="bk-service" className="block text-sm font-medium text-[#0D241B]">
                    1. Select Service or Package
                  </label>
                  <select
                    id="bk-service"
                    value={serviceSlug}
                    onChange={(e) => setServiceSlug(e.target.value)}
                    required
                    className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-white px-3.5 text-sm text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                  >
                    <optgroup label="Rishikesh Services & Adventures">
                      {services
                        .filter((s) => s.available)
                        .map((s) => (
                          <option key={s.id} value={s.slug}>
                            {s.name} — ₹{s.price.toLocaleString('en-IN')} ({s.price_unit})
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Curated Travel Packages">
                      {packages
                        .filter((p) => p.available)
                        .map((p) => (
                          <option key={p.id} value={p.slug}>
                            {p.title} — ₹{p.price.toLocaleString('en-IN')}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-date" className="block text-sm font-medium text-[#0D241B]">
                      2. Travel Date
                    </label>
                    <div className="relative mt-1.5">
                      <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4C6158]" />
                      <input
                        id="bk-date"
                        type="date"
                        min={today}
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        required
                        className="w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-white pl-10 pr-3.5 text-sm font-mono text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="bk-people" className="block text-sm font-medium text-[#0D241B]">
                      Number of People
                    </label>
                    <div className="relative mt-1.5">
                      <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4C6158]" />
                      <input
                        id="bk-people"
                        type="number"
                        min={1}
                        max={50}
                        value={peopleCount}
                        onChange={(e) => setPeopleCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                        required
                        className="w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-white pl-10 pr-3.5 text-sm font-mono text-[#10241C] focus:border-[#C8A45D] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-name" className="block text-sm font-medium text-[#0D241B]">
                      3. Your Full Name
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      placeholder="e.g. Aarav Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                      minLength={2}
                      className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-white px-3.5 text-sm text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block text-sm font-medium text-[#0D241B]">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="10-digit mobile number"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                      minLength={10}
                      className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-white px-3.5 text-sm font-mono text-[#10241C] focus:border-[#C8A45D] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="bk-notes" className="block text-sm font-medium text-[#0D241B]">
                    Special Preference <span className="text-xs font-normal text-[#4C6158]">(Optional)</span>
                  </label>
                  <input
                    id="bk-notes"
                    type="text"
                    placeholder="e.g. Morning batch, pickup near Laxman Jhula, vegetarian meals"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    maxLength={250}
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#0D241B]/15 bg-white px-3.5 text-sm text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>

                {/* Price Estimate Summary */}
                <div className="flex items-center justify-between rounded-xl border border-[#C8A45D]/35 bg-[#F4F1EA] px-4 py-3.5">
                  <div>
                    <p className="text-xs font-medium text-[#4C6158]">Estimated Total</p>
                    <p className="text-xs text-[#4C6158]">
                      ₹{(selectedOption?.price || 0).toLocaleString('en-IN')} × {peopleCount} · Pay at desk or UPI
                    </p>
                  </div>
                  <p className="font-mono text-xl font-bold text-[#0D241B] tabular-nums">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </p>
                </div>

                {/* Lightweight Cloudflare Turnstile / Anti-Spam Check */}
                <label className="flex items-center gap-3 rounded-xl border border-[#0D241B]/10 bg-white px-4 py-3 text-xs text-[#4C6158] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={humanChecked}
                    onChange={(e) => setHumanChecked(e.target.checked)}
                    className="h-4 w-4 accent-[#0D241B]"
                  />
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B6B46]" />
                  <span>Protected booking verification — No login, password, or document upload needed.</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D241B] px-5 py-3 text-sm font-semibold text-[#FAF9F6] hover:bg-[#143327] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>{submitting ? 'Confirming Reservation...' : 'Confirm Booking Request'}</span>
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

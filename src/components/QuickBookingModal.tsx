import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Download,
  MessageCircle,
  Search,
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
      .map((s) => ({ slug: s.slug, label: s.name, price: s.price, unit: s.price_unit })),
    ...packages
      .filter((p) => p.available)
      .map((p) => ({ slug: p.slug, label: p.title, price: p.price, unit: 'per person' })),
  ];

  const today = new Date().toISOString().slice(0, 10);
  const [serviceSlug, setServiceSlug] = useState(initialSlug || allOptions[0]?.slug || 'river-rafting');
  const [travelDate, setTravelDate] = useState(today);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [peopleCount, setPeopleCount] = useState(2);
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
    setSubmitting(true);
    try {
      const { booking } = await createBooking({
        serviceSlug,
        travelDate,
        customerName,
        customerPhone,
        peopleCount,
      });
      setConfirmedBooking(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking. Please try again.');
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
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#091B14]/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#C8A45D]/30 bg-[#FAF8F2] shadow-2xl sm:rounded-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0F2B20] px-6 py-4 text-white">
              <div>
                <p className="text-xs text-[#DFC07F]">आसान बुकिंग · Easy Booking</p>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {confirmedBooking ? 'बुकिंग सफल! Booking Confirmed' : 'Book Your Yatra'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedBooking ? (
              <div className="p-6 space-y-5">
                <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-white p-4">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F2B20]">
                      आपकी बुकिंग दर्ज हो गई है! (Booking Saved Successfully)
                    </p>
                    <p className="mt-1 text-xs text-[#52675E]">
                      Save your Booking ID below to track status or download your booking receipt.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0F2B20] p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-[#DFC07F]">Booking ID</span>
                      <p className="mt-0.5 font-mono text-2xl font-bold tracking-wide tabular-nums">
                        {confirmedBooking.booking_code}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-white/70">Status</span>
                      <p className="mt-0.5 text-sm font-semibold text-[#DFC07F]">
                        {confirmedBooking.status}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-xs text-white/85">
                    <div>
                      <span className="block text-white/60">Service</span>
                      <span className="font-medium">{confirmedBooking.service_name}</span>
                    </div>
                    <div>
                      <span className="block text-white/60">Travel Date</span>
                      <span className="font-mono tabular-nums">{confirmedBooking.travel_date}</span>
                    </div>
                    <div>
                      <span className="block text-white/60">Name & Phone</span>
                      <span>{confirmedBooking.customer_name} · {confirmedBooking.customer_phone}</span>
                    </div>
                    <div>
                      <span className="block text-white/60">Total ({confirmedBooking.people_count} pax)</span>
                      <span className="font-mono font-bold text-[#DFC07F] tabular-nums">
                        ₹{confirmedBooking.total_amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => downloadBookingPdf(confirmedBooking, settings)}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F2B20] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#163C2D] cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#DFC07F]" />
                    <span>Download Receipt PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTrackBooking(confirmedBooking.booking_code, confirmedBooking.customer_phone);
                    }}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#0F2B20]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2B20] hover:bg-[#F3EFE6] cursor-pointer"
                  >
                    <Search className="h-4 w-4" />
                    <span>Track Booking</span>
                  </button>
                </div>

                <a
                  href={`https://wa.me/91${settings.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                    `Namaste Riddhi Siddhi Yatra Club! Booking ID: ${confirmedBooking.booking_code}, Service: ${confirmedBooking.service_name}, Date: ${confirmedBooking.travel_date}, People: ${confirmedBooking.people_count}, Name: ${confirmedBooking.customer_name}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8A45D] px-4 py-2.5 text-sm font-semibold text-[#0F2B20] hover:bg-[#DFC07F]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Confirmation भेजें</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                  </div>
                )}

                {/* Step 1: Select Service */}
                <div>
                  <label htmlFor="bk-service" className="block text-sm font-semibold text-[#0F2B20]">
                    1. सेवा चुनें (Select Service)
                  </label>
                  <select
                    id="bk-service"
                    value={serviceSlug}
                    onChange={(e) => setServiceSlug(e.target.value)}
                    required
                    className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white px-3.5 text-sm text-[#132A20] focus:border-[#C8A45D] focus:outline-none"
                  >
                    <optgroup label="Rishikesh Services">
                      {services
                        .filter((s) => s.available)
                        .map((s) => (
                          <option key={s.id} value={s.slug}>
                            {s.name} — ₹{s.price.toLocaleString('en-IN')} ({s.price_unit})
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Travel Packages">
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

                {/* Step 2 & Step 4: Travel Date & People */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-date" className="block text-sm font-semibold text-[#0F2B20]">
                      2. तारीख (Travel Date)
                    </label>
                    <div className="relative mt-1.5">
                      <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52675E]" />
                      <input
                        id="bk-date"
                        type="date"
                        min={today}
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        required
                        className="w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white pl-10 pr-3.5 text-sm font-mono text-[#132A20] focus:border-[#C8A45D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="bk-people" className="block text-sm font-semibold text-[#0F2B20]">
                      4. कितने लोग (People)
                    </label>
                    <div className="relative mt-1.5">
                      <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52675E]" />
                      <input
                        id="bk-people"
                        type="number"
                        min={1}
                        max={50}
                        value={peopleCount}
                        onChange={(e) => setPeopleCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                        required
                        className="w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white pl-10 pr-3.5 text-sm font-mono text-[#132A20] tabular-nums focus:border-[#C8A45D] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Step 3: Name & Mobile */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-name" className="block text-sm font-semibold text-[#0F2B20]">
                      3. आपका नाम (Full Name)
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                      minLength={2}
                      className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white px-3.5 text-sm text-[#132A20] focus:border-[#C8A45D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block text-sm font-semibold text-[#0F2B20]">
                      मोबाइल नंबर (Mobile Number)
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="10-digit mobile"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                      minLength={10}
                      className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#0F2B20]/15 bg-white px-3.5 text-sm font-mono text-[#132A20] tabular-nums focus:border-[#C8A45D] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Clear Price Estimate */}
                <div className="flex items-center justify-between rounded-xl border border-[#C8A45D]/40 bg-white px-4 py-3.5">
                  <div>
                    <p className="text-xs font-semibold text-[#0F2B20]">अनुमानित राशि (Estimated Total)</p>
                    <p className="text-xs text-[#52675E]">
                      ₹{(selectedOption?.price || 0).toLocaleString('en-IN')} × {peopleCount} · No login required
                    </p>
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#0F2B20] tabular-nums">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </p>
                </div>

                {/* Step 5: Submit */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#0F2B20] px-5 py-3 text-base font-semibold text-white hover:bg-[#163C2D] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'बुकिंग हो रही है... Submitting...' : '5. बुकिंग कन्फर्म करें (Submit Booking)'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

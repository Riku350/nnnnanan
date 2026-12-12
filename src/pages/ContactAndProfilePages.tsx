import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Shield,
  User,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { submitContactInquiry } from '../lib/api';
import type { ServiceItem, SiteSettings } from '../types/domain';

interface ContactPageProps {
  settings: SiteSettings;
}

export const ContactPage: React.FC<ContactPageProps> = ({ settings }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Char Dham / Rishikesh Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanPhone = (settings.phone || '9458105749').replace(/\D/g, '');
  const cleanWhatsapp = (settings.whatsapp || '9997393864').replace(/\D/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await submitContactInquiry({ name, phone, subject, message });
      setSent(true);
      setName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
          Laxman Jhula Headquarters
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#0D241B] sm:text-5xl">
          Contact Riddhi Siddhi Yatra Club
        </h1>
        <p className="mt-3 text-base text-[#4C6158]">
          Speak directly with Prem Sagar Kushwaha&apos;s Rishikesh desk for group rafting discounts, custom Char Dham vehicles, or hotel recommendations.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Direct Contact Information */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#0D241B]/10 bg-[#0D241B] p-6 sm:p-8 text-[#FAF9F6]">
            <h2 className="font-display text-2xl font-semibold text-[#DFC07F]">
              Rishikesh Travel Desk
            </h2>
            <p className="mt-1 text-xs text-[#FAF9F6]/65">
              Founder & Owner: {settings.owner_name}
            </p>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A45D]" />
                <div>
                  <p className="text-xs text-[#DFC07F]">Office Address</p>
                  <p className="mt-0.5 leading-relaxed text-[#FAF9F6]/90">{settings.address}</p>
                </div>
              </div>

              <a href={`tel:+91${cleanPhone}`} className="flex items-start gap-3 hover:text-[#DFC07F]">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A45D]" />
                <div>
                  <p className="text-xs text-[#DFC07F]">Direct Phone</p>
                  <p className="mt-0.5 font-mono tabular-nums">+91 {settings.phone}</p>
                </div>
              </a>

              <a
                href={`https://wa.me/91${cleanWhatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 hover:text-[#DFC07F]"
              >
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A45D]" />
                <div>
                  <p className="text-xs text-[#DFC07F]">WhatsApp Instant Booking</p>
                  <p className="mt-0.5 font-mono tabular-nums">+91 {settings.whatsapp}</p>
                </div>
              </a>

              <a href={`mailto:${settings.business_email}`} className="flex items-start gap-3 hover:text-[#DFC07F]">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A45D]" />
                <div>
                  <p className="text-xs text-[#DFC07F]">Business Email</p>
                  <p className="mt-0.5 break-all">{settings.business_email}</p>
                </div>
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#9E7C3B]">UPI Payment Details</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#0D241B]">{settings.upi_id}</p>
              <p className="mt-0.5 text-xs text-[#4C6158]">{settings.upi_payee_name}</p>
            </div>
            {settings.payment_qr_url ? (
              <img
                src={settings.payment_qr_url}
                alt="UPI Payment QR"
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-xl border border-[#0D241B]/10 object-contain p-1"
              />
            ) : (
              <QrCode className="h-10 w-10 text-[#0D241B]/40" />
            )}
          </div>
        </div>

        {/* Working Inquiry Form */}
        <div className="lg:col-span-7 rounded-2xl border border-[#0D241B]/10 bg-white p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#0D241B]">
            Send a Callback Request
          </h2>
          <p className="mt-1 text-sm text-[#4C6158]">
            Have custom group dates or special Char Dham requests? Drop a note and our team will call back promptly.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                <p className="font-semibold">Inquiry received by our Rishikesh desk!</p>
              </div>
              <p className="mt-2 text-sm">
                We will call or WhatsApp you shortly. You can also reach us directly at +91 {settings.phone}.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-4 min-h-[40px] rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold text-[#0D241B]">
                    Your Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 text-sm text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-semibold text-[#0D241B]">
                    Mobile Number
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 text-sm font-mono text-[#10241C] focus:border-[#C8A45D] focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-subject" className="block text-xs font-semibold text-[#0D241B]">
                  Topic
                </label>
                <input
                  id="c-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 text-sm text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="c-message" className="block text-xs font-semibold text-[#0D241B]">
                  Message & Preferred Dates
                </label>
                <textarea
                  id="c-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share group size, preferred dates, or services needed..."
                  className="mt-1.5 w-full rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] p-3.5 text-sm text-[#10241C] focus:border-[#C8A45D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] w-full rounded-xl bg-[#0D241B] px-5 py-3 text-sm font-semibold text-[#FAF9F6] hover:bg-[#143327] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Sending Request...' : 'Send Message to Rishikesh Desk'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface ProfilePageProps {
  services: ServiceItem[];
  settings: SiteSettings;
  onNavigate: (path: string) => void;
  onOpenBooking: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  services,
  settings,
  onNavigate,
  onOpenBooking,
}) => {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12 space-y-6">
      {/* Guest Header Card */}
      <div className="rounded-2xl bg-[#0D241B] p-6 text-[#FAF9F6]">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#143327] border border-[#C8A45D]/40 text-[#DFC07F]">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">Traveller Hub</h1>
            <p className="text-xs text-[#FAF9F6]/75">
              No login required — track bookings, explore all 16 pages, or install our mobile app.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenBooking}
            className="min-h-[44px] flex-1 rounded-xl bg-[#C8A45D] px-4 py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#DFC07F] cursor-pointer"
          >
            New Booking
          </button>
          <PWAInstallButton variant="outline" className="flex-1" />
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="overflow-hidden rounded-2xl border border-[#0D241B]/10 bg-white divide-y divide-[#0D241B]/8">
        {[
          { label: 'Track My Booking & Download PDF', path: '/my-booking' },
          { label: 'Curated Travel Packages', path: '/travel-packages' },
          { label: 'Photo & Video Gallery', path: '/gallery' },
          { label: 'Contact Laxman Jhula Desk', path: '/contact' },
        ].map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            className="flex min-h-[56px] w-full items-center justify-between px-5 text-left text-sm font-medium text-[#0D241B] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <span>{item.label}</span>
            <ArrowRight className="h-4 w-4 text-[#9E7C3B]" />
          </button>
        ))}
      </div>

      {/* All 11 Service Pages Directory */}
      <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-5">
        <h2 className="font-display text-xl font-semibold text-[#0D241B]">
          All Rishikesh Services
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {services.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onNavigate(`/${s.slug}`)}
              className="flex min-h-[46px] items-center justify-between rounded-xl border border-[#0D241B]/8 px-3.5 text-left text-sm text-[#10241C] hover:border-[#C8A45D]/60 transition-colors cursor-pointer"
            >
              <span className="truncate">{s.name}</span>
              <span className="font-mono text-xs font-semibold text-[#9E7C3B] tabular-nums shrink-0 ml-2">
                ₹{s.price.toLocaleString('en-IN')}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Admin Access */}
      <div className="flex items-center justify-between rounded-2xl border border-[#0D241B]/10 bg-white p-5">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-[#9E7C3B]" />
          <div>
            <p className="text-sm font-semibold text-[#0D241B]">Admin Dashboard</p>
            <p className="text-xs text-[#4C6158]">Authorized access for {settings.admin_email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/admin')}
          className="min-h-[42px] rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143327] cursor-pointer"
        >
          Open Admin
        </button>
      </div>
    </div>
  );
};

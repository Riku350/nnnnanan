import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import type { ServiceItem, SiteSettings } from '../types/domain';

interface ServiceDetailPageProps {
  service: ServiceItem;
  allServices: ServiceItem[];
  settings: SiteSettings;
  onNavigate: (path: string) => void;
  onOpenBooking: (slug: string) => void;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({
  service,
  allServices,
  settings,
  onNavigate,
  onOpenBooking,
}) => {
  const related = allServices.filter((s) => s.id !== service.id).slice(0, 4);
  const cleanWhatsapp = (settings.whatsapp || '9997393864').replace(/\D/g, '');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12"
    >
      {/* Breadcrumb Back */}
      <button
        type="button"
        onClick={() => onNavigate('/services')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4C6158] hover:text-[#0D241B] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All Rishikesh Services</span>
      </button>

      {/* Main Split Header */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-[#0D241B]/10">
          <MediaImage
            src={service.image_url}
            alt={service.name}
            priority
            className="h-72 w-full sm:h-96 lg:h-full min-h-[340px]"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#0D241B]/10 bg-white p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4C6158]">
              <span className="capitalize font-medium text-[#9E7C3B]">{service.category}</span>
              <span aria-hidden="true">·</span>
              <span>{service.available ? 'Available for Booking' : 'Temporarily Unavailable'}</span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-semibold text-[#0D241B] sm:text-4xl">
              {service.name}
            </h1>
            <p className="mt-2 text-sm font-medium text-[#4C6158]">{service.subtitle}</p>

            <div className="mt-5 flex items-baseline gap-2 border-y border-[#0D241B]/10 py-4">
              <span className="font-mono text-3xl font-bold text-[#0D241B] tabular-nums">
                ₹{service.price.toLocaleString('en-IN')}
              </span>
              <span className="text-sm text-[#4C6158]">{service.price_unit}</span>
            </div>

            <div className="mt-5 space-y-3 text-sm text-[#4C6158]">
              {service.duration && (
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-[#9E7C3B]" />
                  <span>Duration: <strong className="font-medium text-[#0D241B]">{service.duration}</strong></span>
                </p>
              )}
              {service.location && (
                <p className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-[#9E7C3B]" />
                  <span>Reporting Point: <strong className="font-medium text-[#0D241B]">{service.location}</strong></span>
                </p>
              )}
              <p className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B6B46]" />
                <span>Direct confirmation with unique Booking ID</span>
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              disabled={!service.available}
              onClick={() => onOpenBooking(service.slug)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D241B] px-5 py-3 text-sm font-semibold text-[#FAF9F6] hover:bg-[#143327] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span>{service.available ? `Book ${service.name}` : 'Currently Unavailable'}</span>
              <ArrowRight className="h-4 w-4 text-[#DFC07F]" />
            </button>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={`https://wa.me/91${cleanWhatsapp}?text=${encodeURIComponent(
                  `Namaste! I want to book ${service.name} (₹${service.price}) with Riddhi Siddhi Yatra Club.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#0D241B] hover:bg-[#F2F0EA] transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-[#1B6B46]" />
                <span>WhatsApp Desk</span>
              </a>
              <a
                href={`tel:+91${settings.phone.replace(/\D/g, '')}`}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#0D241B] hover:bg-[#F2F0EA] transition-colors"
              >
                <Phone className="h-4 w-4 text-[#9E7C3B]" />
                <span>Call Desk</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Description, Highlights & Inclusions */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#0D241B]">
              Experience Overview
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4C6158]">
              {service.description}
            </p>
          </div>

          {service.highlights.length > 0 && (
            <div className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[#0D241B]">
                Key Highlights
              </h2>
              <ul className="mt-4 space-y-3">
                {service.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[#10241C]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9E7C3B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {service.inclusions.length > 0 && (
            <div className="rounded-2xl border border-[#0D241B]/10 bg-[#0D241B] p-6 sm:p-8 text-[#FAF9F6]">
              <h2 className="font-display text-2xl font-semibold text-[#DFC07F]">
                What&apos;s Included
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-[#FAF9F6]/85">
                {service.inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 border-t border-white/10 pt-4 text-xs text-[#FAF9F6]/65">
                Managed locally by {settings.business_name} · {settings.address}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Other Services */}
      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold text-[#0D241B]">
          Explore More in Rishikesh
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(`/${item.slug}`)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#0D241B]/10 bg-white text-left hover:border-[#C8A45D]/60 transition-colors cursor-pointer"
            >
              <MediaImage
                src={item.image_url}
                alt={item.name}
                className="h-40 w-full transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="p-4">
                <h3 className="font-display text-xl font-semibold text-[#0D241B]">{item.name}</h3>
                <p className="mt-1 font-mono text-sm font-semibold text-[#9E7C3B] tabular-nums">
                  ₹{item.price.toLocaleString('en-IN')}{' '}
                  <span className="font-sans text-xs font-normal text-[#4C6158]">{item.price_unit}</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </motion.div>
  );
};

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import type { BannerItem, ServiceItem, SiteSettings, TestimonialItem, TravelPackage } from '../types/domain';

interface HomePageProps {
  services: ServiceItem[];
  packages: TravelPackage[];
  banners: BannerItem[];
  testimonials: TestimonialItem[];
  settings: SiteSettings;
  onNavigate: (path: string) => void;
  onOpenBooking: (slug?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  services,
  packages,
  banners,
  testimonials,
  settings,
  onNavigate,
  onOpenBooking,
}) => {
  const activeBanner = banners[0];
  const heroVideo = settings.hero_video_url || (activeBanner?.media_type === 'video' ? activeBanner.media_url : '');
  const heroImage =
    activeBanner?.media_type === 'image' && activeBanner.media_url
      ? activeBanner.media_url
      : '/src/assets/images/hero_rishikesh_ganga_1797088235948.jpg';

  const [quickSlug, setQuickSlug] = useState(services[0]?.slug || 'river-rafting');
  const [quickDate, setQuickDate] = useState(new Date().toISOString().slice(0, 10));
  const [quickPeople, setQuickPeople] = useState(2);

  const marqueeServices = services.slice(0, 6);
  const secondaryServices = services.slice(6);
  const featuredPackages = packages.filter((p) => p.available).slice(0, 4);

  return (
    <div>
      {/* 1. Full-Screen Cinematic Himalayan Hero */}
      <section className="relative min-h-[82vh] lg:min-h-[86vh] flex items-end overflow-hidden bg-[#081812]">
        {/* Background Video or Ken-Burns Himalayan Aerial Photograph */}
        <div className="absolute inset-0 overflow-hidden">
          {heroVideo ? (
            <video
              src={heroVideo}
              autoPlay
              loop
              muted
              playsInline
              poster={heroImage}
              className="h-full w-full object-cover opacity-80"
            />
          ) : (
            <img
              src={heroImage}
              alt="Emerald Ganga river winding through the Himalayan mountains in Rishikesh"
              referrerPolicy="no-referrer"
              className="animate-ken-burns h-full w-full object-cover opacity-85"
            />
          )}
          {/* Subtle animated valley mist layer (compositor-only transform/opacity) */}
          <div
            aria-hidden="true"
            className="animate-river-mist pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#C8A45D]/15 via-[#143327]/20 to-transparent"
          />
          {/* Measured editorial contrast scrim (>= 4.5:1 text legibility across all frames) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#081812] via-[#0D241B]/65 to-[#0D241B]/35"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 pt-24 sm:px-6 lg:px-8 lg:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-xs sm:text-sm font-medium tracking-wider text-[#DFC07F]">
              Laxman Jhula, Rishikesh · Hosted by {settings.owner_name}
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              {activeBanner?.title || 'Where the Sacred Ganga Meets Himalayan Adventure'}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#FAF9F6]/85 sm:text-lg">
              {activeBanner?.subtitle ||
                'Direct bookings for Shivpuri river rafting, 83m bungee jumping, riverside Swiss camps, Royal Enfield rentals, and complete Char Dham Yatra—with zero middleman markups.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C8A45D] px-6 py-3 text-sm font-semibold text-[#0D241B] hover:bg-[#DFC07F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{activeBanner?.cta_text || 'Book Your Experience'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/travel-packages')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Yatra Packages</span>
              </button>
            </div>
          </motion.div>

          {/* Full-width Quick Booking Bar below hero narrative */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="mt-12 rounded-2xl border border-[#C8A45D]/25 bg-[#0D241B]/90 p-4 backdrop-blur-md sm:p-5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="hero-svc" className="block text-xs text-[#DFC07F]">
                  Choose Experience
                </label>
                <select
                  id="hero-svc"
                  value={quickSlug}
                  onChange={(e) => setQuickSlug(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-white/15 bg-[#143327] px-3 text-sm text-white focus:border-[#C8A45D] focus:outline-none"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name} — ₹{s.price.toLocaleString('en-IN')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hero-date" className="block text-xs text-[#DFC07F]">
                  Travel Date
                </label>
                <div className="relative mt-1.5">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#DFC07F]/80" />
                  <input
                    id="hero-date"
                    type="date"
                    value={quickDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setQuickDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#143327] pl-9 pr-3 text-sm font-mono text-white focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hero-guests" className="block text-xs text-[#DFC07F]">
                  Guests
                </label>
                <div className="relative mt-1.5">
                  <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#DFC07F]/80" />
                  <input
                    id="hero-guests"
                    type="number"
                    min={1}
                    max={50}
                    value={quickPeople}
                    onChange={(e) => setQuickPeople(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#143327] pl-9 pr-3 text-sm font-mono text-white tabular-nums focus:border-[#C8A45D] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => onOpenBooking(quickSlug)}
                  className="min-h-[44px] w-full rounded-xl bg-[#C8A45D] px-5 py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#DFC07F] transition-colors cursor-pointer"
                >
                  Check Slot & Book
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Marquee Adventures & Stays — Asymmetric Editorial Bento Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
              01. Curated Rishikesh Experiences
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#0D241B] sm:text-4xl">
              Adventures, Stays & Sacred Journeys
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/services')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D241B] hover:text-[#9E7C3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All {services.length} Services</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {marqueeServices.map((service, idx) => (
            <motion.article
              key={service.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2) }}
              className={`group flex flex-col overflow-hidden rounded-2xl border border-[#0D241B]/10 bg-white transition-colors hover:border-[#C8A45D]/60 ${
                idx === 0 ? 'lg:col-span-2' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onNavigate(`/${service.slug}`)}
                className={`relative block w-full overflow-hidden text-left cursor-pointer ${
                  idx === 0 ? 'h-64 sm:h-72' : 'h-56'
                }`}
              >
                <MediaImage
                  src={service.image_url}
                  alt={service.name}
                  className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081812]/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                  <span className="text-xs font-medium text-[#DFC07F]">
                    {service.duration || 'Flexible'} · {service.location.split(',')[0]}
                  </span>
                  <span className="font-mono text-lg font-semibold tabular-nums">
                    ₹{service.price.toLocaleString('en-IN')}
                  </span>
                </div>
              </button>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2 text-xs text-[#4C6158]">
                  <span>{service.price_unit}</span>
                  <span>{service.available ? 'Available Daily' : 'Currently Closed'}</span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-semibold text-[#0D241B]">
                  {service.name}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#4C6158]">
                  {service.subtitle || service.description}
                </p>

                <div className="mt-auto flex items-center justify-between gap-3 pt-5 border-t border-[#0D241B]/8">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/${service.slug}`)}
                    className="text-sm font-medium text-[#4C6158] hover:text-[#0D241B] transition-colors cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    disabled={!service.available}
                    onClick={() => onOpenBooking(service.slug)}
                    className="min-h-[40px] rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-[#FAF9F6] hover:bg-[#143327] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Complete Service Directory Row for Remaining Services (Bikes, Char Dham, Ganga Aarti, Taxi, Guide) */}
        {secondaryServices.length > 0 && (
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {secondaryServices.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between rounded-2xl border border-[#0D241B]/10 bg-white p-5 hover:border-[#C8A45D]/60 transition-colors"
              >
                <div>
                  <p className="text-xs text-[#9E7C3B] font-medium capitalize">{svc.category}</p>
                  <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0D241B]">
                    {svc.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#4C6158]">
                    {svc.subtitle}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#0D241B]/8 pt-3.5">
                  <span className="font-mono text-sm font-semibold text-[#0D241B] tabular-nums">
                    ₹{svc.price.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/${svc.slug}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D241B] hover:text-[#9E7C3B] cursor-pointer"
                  >
                    <span>Explore</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Curated Travel Packages Section */}
      <section className="bg-[#0D241B] py-16 text-[#FAF9F6] lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wider text-[#DFC07F]">
                02. All-Inclusive Itineraries
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">
                Signature Rishikesh & Char Dham Packages
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/travel-packages')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#DFC07F] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All Travel Packages</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {featuredPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="grid grid-cols-1 overflow-hidden rounded-2xl border border-white/12 bg-[#143327] sm:grid-cols-12 items-stretch"
              >
                <div className="sm:col-span-5">
                  <MediaImage src={pkg.image_url} alt={pkg.title} className="h-56 w-full sm:h-full" />
                </div>
                <div className="flex flex-col justify-between p-6 sm:col-span-7">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#DFC07F]">
                      <span>{pkg.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{pkg.duration}</span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                      {pkg.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#FAF9F6]/75">
                      {pkg.summary}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-[#FAF9F6]/85">
                      {pkg.inclusions.slice(0, 3).map((inc) => (
                        <li key={inc} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8A45D]" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <div>
                      {pkg.original_price && pkg.original_price > pkg.price && (
                        <span className="block font-mono text-xs text-[#FAF9F6]/45 line-through tabular-nums">
                          ₹{pkg.original_price.toLocaleString('en-IN')}
                        </span>
                      )}
                      <span className="font-mono text-xl font-bold text-[#DFC07F] tabular-nums">
                        ₹{pkg.price.toLocaleString('en-IN')}
                      </span>
                      <span className="ml-1 text-xs text-[#FAF9F6]/60">/ person</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenBooking(pkg.slug)}
                      className="min-h-[42px] rounded-xl bg-[#C8A45D] px-4 py-2 text-xs font-semibold text-[#0D241B] hover:bg-[#DFC07F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Book Package
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Local Rishikesh Desk Trust + Verified Traveller Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#0D241B]/10 bg-white p-8">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
                03. Direct From Laxman Jhula
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#0D241B]">
                Why Travellers Choose Riddhi Siddhi Yatra Club
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#4C6158]">
                Operating directly near Anand Dham Ashram in Laxman Jhula, we coordinate every raft,
                camp, vehicle, and temple pilgrimage personally—with clear local pricing and live booking tracking.
              </p>

              <div className="mt-6 space-y-4 border-t border-[#0D241B]/10 pt-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9E7C3B]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0D241B]">IRF-Certified Guides & Inspected Stays</p>
                    <p className="text-xs text-[#4C6158]">Safety-briefed rapids, sanitized helmets, and clean family hotels.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#9E7C3B]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0D241B]">30-Second Booking with Instant ID</p>
                    <p className="text-xs text-[#4C6158]">No registration passwords or uploads—track status anytime by mobile number.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#9E7C3B]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0D241B]">Physical Support Desk in Rishikesh</p>
                    <p className="text-xs text-[#4C6158]">{settings.address}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="min-h-[44px] rounded-xl bg-[#0D241B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143327] transition-colors cursor-pointer"
              >
                Visit Contact Desk
              </button>
              <a
                href={`tel:+91${settings.phone.replace(/\D/g, '')}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0D241B]/15 px-4 py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#F2F0EA] transition-colors"
              >
                <Phone className="h-4 w-4 text-[#9E7C3B]" />
                <span className="font-mono tabular-nums">{settings.phone}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            {testimonials.map((t) => (
              <blockquote
                key={t.id}
                className="rounded-2xl border border-[#0D241B]/10 bg-white p-6"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1 text-[#C8A45D]" aria-label={`${t.rating} out of 5 stars`}>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-[#4C6158]">{t.trip_taken}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#10241C]">
                  “{t.quote}”
                </p>
                <footer className="mt-4 text-xs font-semibold text-[#0D241B]">
                  {t.author_name}
                  {t.author_city && (
                    <span className="font-normal text-[#4C6158]"> · {t.author_city}</span>
                  )}
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  MapPin,
  MessageCircle,
  Phone,
  Star,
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

  const adventureServices = services.filter((s) => s.category === 'adventure');
  const stayAndRentalServices = services.filter((s) => s.category === 'stay' || s.category === 'rental');
  const yatraAndSupportServices = services.filter(
    (s) => s.category === 'pilgrimage' || s.category === 'transport' || s.category === 'guide'
  );
  const popularPackages = packages.filter((p) => p.available);

  const cleanPhone = (settings.phone || '9458105749').replace(/\D/g, '');
  const cleanWhatsapp = (settings.whatsapp || '9997393864').replace(/\D/g, '');

  return (
    <div>
      {/* 1. Clean Himalayan Mountain & River Hero */}
      <section className="relative min-h-[76vh] lg:min-h-[82vh] flex items-end overflow-hidden bg-[#091B14]">
        <div className="absolute inset-0 overflow-hidden">
          {heroVideo ? (
            <video
              src={heroVideo}
              autoPlay
              loop
              muted
              playsInline
              poster={heroImage}
              className="h-full w-full object-cover opacity-85"
            />
          ) : (
            <img
              src={heroImage}
              alt="Himalayan mountains and Ganga river in Rishikesh"
              referrerPolicy="no-referrer"
              className="animate-ken-burns h-full w-full object-cover opacity-85"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#091B14] via-[#0F2B20]/55 to-[#0F2B20]/25"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 pt-24 sm:px-6 lg:px-8 lg:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl"
          >
            <p className="text-xs sm:text-sm font-medium text-[#DFC07F]">
              Laxman Jhula, Rishikesh · {settings.owner_name}
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
              {activeBanner?.title || 'Rishikesh Adventure & Sacred Char Dham Yatra'}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/85 sm:text-lg">
              {activeBanner?.subtitle ||
                'River Rafting, Bungee Jumping, Riverside Camping, Bike Rental और Char Dham Yatra की सीधी और आसान बुकिंग।'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenBooking()}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#C8A45D] px-7 py-3 text-base font-semibold text-[#0F2B20] hover:bg-[#DFC07F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>अभी बुक करें · Book Now</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href={`https://wa.me/91${cleanWhatsapp}?text=${encodeURIComponent(
                  'Namaste Riddhi Siddhi Yatra Club! Mujhe booking karni hai.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="h-4 w-4 text-[#DFC07F]" />
                <span>WhatsApp पर बात करें</span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Popular Travel Packages (लोकप्रिय यात्रा पैकेज) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#9A7835]">लोकप्रिय यात्रा पैकेज · Popular Packages</p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#0F2B20] sm:text-4xl">
              Best Rishikesh & Char Dham Deals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/travel-packages')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2B20] hover:text-[#9A7835] cursor-pointer whitespace-nowrap"
          >
            <span>सभी पैकेज देखें</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {popularPackages.slice(0, 4).map((pkg) => (
            <article
              key={pkg.id}
              className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#0F2B20]/10 bg-white sm:grid-cols-12 items-stretch"
            >
              <div className="sm:col-span-5">
                <MediaImage src={pkg.image_url} alt={pkg.title} className="h-52 w-full sm:h-full" />
              </div>
              <div className="flex flex-col justify-between p-5 sm:col-span-7">
                <div>
                  <p className="text-xs font-medium text-[#9A7835]">
                    {pkg.category} · {pkg.duration}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#0F2B20]">
                    {pkg.title}
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#52675E]">
                    {pkg.inclusions.slice(0, 3).map((inc) => (
                      <li key={inc} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A7835]" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#0F2B20]/8 pt-4">
                  <div>
                    {pkg.original_price && pkg.original_price > pkg.price && (
                      <span className="block font-mono text-xs text-[#52675E] line-through tabular-nums">
                        ₹{pkg.original_price.toLocaleString('en-IN')}
                      </span>
                    )}
                    <span className="font-mono text-xl font-bold text-[#0F2B20] tabular-nums">
                      ₹{pkg.price.toLocaleString('en-IN')}
                    </span>
                    <span className="ml-1 text-xs text-[#52675E]">/ person</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBooking(pkg.slug)}
                    className="min-h-[44px] rounded-xl bg-[#0F2B20] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163C2D] cursor-pointer whitespace-nowrap"
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Adventure Activities (एडवेंचर गतिविधियां) */}
      <section className="bg-white py-14 border-y border-[#0F2B20]/8 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#9A7835]">एडवेंचर · Adventure Activities</p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#0F2B20] sm:text-4xl">
                Rafting, Bungee & Valley Thrills
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2B20] hover:text-[#9A7835] cursor-pointer whitespace-nowrap"
            >
              <span>All Services</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {adventureServices.map((svc) => (
              <article
                key={svc.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#0F2B20]/10 bg-[#FAF8F2]"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(`/${svc.slug}`)}
                  className="block h-48 w-full overflow-hidden text-left cursor-pointer"
                >
                  <MediaImage src={svc.image_url} alt={svc.name} className="h-full w-full" />
                </button>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">{svc.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#52675E]">{svc.subtitle}</p>
                  <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-lg font-bold text-[#0F2B20] tabular-nums">
                        ₹{svc.price.toLocaleString('en-IN')}
                      </span>
                      <span className="block text-[11px] text-[#52675E]">{svc.price_unit}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!svc.available}
                      onClick={() => onOpenBooking(svc.slug)}
                      className="min-h-[42px] rounded-xl bg-[#0F2B20] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163C2D] disabled:opacity-50 cursor-pointer"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Camping, Hotels, Bike & Scooty Rental + Char Dham & Ganga Aarti */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20 space-y-14">
        <div>
          <p className="text-xs font-semibold text-[#9A7835]">ठहरना और किराए की गाड़ी · Stays & Rentals</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-[#0F2B20] sm:text-4xl">
            Camping, Hotels & Bike / Scooty Rental
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {stayAndRentalServices.map((svc) => (
              <article
                key={svc.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#0F2B20]/10 bg-white"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(`/${svc.slug}`)}
                  className="block h-52 w-full overflow-hidden text-left cursor-pointer"
                >
                  <MediaImage src={svc.image_url} alt={svc.name} className="h-full w-full" />
                </button>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">{svc.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-[#52675E]">{svc.subtitle}</p>
                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-[#0F2B20]/8 mt-4">
                    <span className="font-mono text-lg font-bold text-[#0F2B20] tabular-nums">
                      ₹{svc.price.toLocaleString('en-IN')}{' '}
                      <span className="font-sans text-xs font-normal text-[#52675E]">{svc.price_unit}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenBooking(svc.slug)}
                      className="min-h-[42px] rounded-xl bg-[#0F2B20] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163C2D] cursor-pointer"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Pilgrimage, Taxi & Tour Guide */}
        <div>
          <p className="text-xs font-semibold text-[#9A7835]">तीर्थ यात्रा और टैक्सी · Pilgrimage & Local Travel</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-[#0F2B20] sm:text-4xl">
            Char Dham Yatra, Ganga Aarti, Taxi & Guide
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {yatraAndSupportServices.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between rounded-2xl border border-[#0F2B20]/10 bg-white p-5"
              >
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">{svc.name}</h3>
                  <p className="mt-1.5 text-xs text-[#52675E] leading-relaxed">{svc.subtitle}</p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#0F2B20]/8 pt-3.5">
                  <span className="font-mono text-base font-bold text-[#0F2B20] tabular-nums">
                    ₹{svc.price.toLocaleString('en-IN')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/${svc.slug}`)}
                      className="text-xs font-medium text-[#52675E] hover:text-[#0F2B20] cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBooking(svc.slug)}
                      className="min-h-[38px] rounded-xl bg-[#0F2B20] px-3.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Customer Reviews + Direct Contact & WhatsApp CTA */}
      <section className="bg-white border-t border-[#0F2B20]/8 py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <p className="text-xs font-semibold text-[#9A7835]">यात्रियों के अनुभव · Customer Reviews</p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#0F2B20] sm:text-4xl">
              Trusted by Travellers Across India
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <blockquote key={t.id} className="rounded-2xl border border-[#0F2B20]/10 bg-[#FAF8F2] p-6">
                  <div className="flex items-center gap-1 text-[#C8A45D]">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#132A20]">“{t.quote}”</p>
                  <footer className="mt-4 text-xs font-semibold text-[#0F2B20]">
                    {t.author_name}
                    {t.author_city && <span className="font-normal text-[#52675E]"> · {t.author_city}</span>}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>

          {/* Direct Rishikesh Desk Contact Banner */}
          <div className="rounded-2xl bg-[#0F2B20] p-7 sm:p-10 text-white flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[#DFC07F]">सीधा संपर्क · Rishikesh Travel Desk</p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-white">
                Need Help Planning Your Trip?
              </h2>
              <p className="mt-2 flex items-start gap-2 text-sm text-white/80">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" />
                <span>{settings.address}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`tel:+91${cleanPhone}`}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0F2B20] hover:bg-[#FAF8F2]"
              >
                <Phone className="h-4 w-4 text-[#9A7835]" />
                <span className="font-mono tabular-nums">Call {settings.phone}</span>
              </a>
              <a
                href={`https://wa.me/91${cleanWhatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#C8A45D] px-5 py-3 text-sm font-semibold text-[#0F2B20] hover:bg-[#DFC07F]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp {settings.whatsapp}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

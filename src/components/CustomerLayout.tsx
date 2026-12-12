import React from 'react';
import {
  CalendarCheck,
  Compass,
  Home,
  Images,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { SiteSettings } from '../types/domain';

interface CustomerLayoutProps {
  currentPath: string;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
  onOpenBooking: (slug?: string) => void;
  children: React.ReactNode;
}

const DESKTOP_NAV = [
  { label: 'Home', path: '/' },
  { label: 'Services', path: '/services' },
  { label: 'Packages', path: '/travel-packages' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'My Booking', path: '/my-booking' },
];

const MOBILE_TABS = [
  { label: 'Home', path: '/', icon: Home },
  { label: 'Services', path: '/services', icon: Compass },
  { label: 'Bookings', path: '/my-booking', icon: CalendarCheck },
  { label: 'Gallery', path: '/gallery', icon: Images },
  { label: 'Profile', path: '/profile', icon: User },
];

const FOOTER_SERVICES_COL_1 = [
  { label: 'River Rafting', path: '/river-rafting' },
  { label: 'Bungee Jumping', path: '/bungee-jumping' },
  { label: 'Flying Fox', path: '/flying-fox' },
  { label: 'Valley Rope Jump', path: '/valley-rope-jump' },
  { label: 'Camping', path: '/camping' },
  { label: 'Hotels & Rooms', path: '/hotels-rooms' },
];

const FOOTER_SERVICES_COL_2 = [
  { label: 'Bike & Scooty Rental', path: '/bike-scooty-rental' },
  { label: 'Char Dham Yatra', path: '/char-dham-yatra' },
  { label: 'Ganga Aarti', path: '/ganga-aarti' },
  { label: 'Taxi & Transportation', path: '/taxi-transportation' },
  { label: 'Tour Guide', path: '/tour-guide' },
  { label: 'Travel Packages', path: '/travel-packages' },
];

export const CustomerLayout: React.FC<CustomerLayoutProps> = ({
  currentPath,
  settings,
  onNavigate,
  onOpenBooking,
  children,
}) => {
  const isHome = currentPath === '/';
  const cleanWhatsapp = (settings.whatsapp || '9997393864').replace(/\D/g, '');
  const cleanPhone = (settings.phone || '9458105749').replace(/\D/g, '');

  const isServiceRoute = (p: string) =>
    p === '/services' ||
    FOOTER_SERVICES_COL_1.some((s) => s.path === p) ||
    FOOTER_SERVICES_COL_2.some((s) => s.path === p && s.path !== '/travel-packages');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#10241C]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header
        className={`sticky top-0 z-40 h-16 transition-colors duration-200 ${
          isHome
            ? 'bg-[#0D241B]/95 text-[#FAF9F6] border-b border-[#C8A45D]/20 backdrop-blur-md'
            : 'bg-[#FAF9F6]/95 text-[#0D241B] border-b border-[#0D241B]/10 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className={`font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer ${
              isHome ? 'text-[#DFC07F]' : 'text-[#0D241B]'
            }`}
          >
            {settings.business_name || 'Riddhi Siddhi Yatra Club'}
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {DESKTOP_NAV.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : item.path === '/services'
                  ? isServiceRoute(currentPath)
                  : currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isHome
                      ? active
                        ? 'text-[#DFC07F]'
                        : 'text-[#FAF9F6]/80 hover:text-white'
                      : active
                      ? 'text-[#0D241B] font-semibold'
                      : 'text-[#4C6158] hover:text-[#0D241B]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className={`absolute inset-x-0 -bottom-0.5 h-0.5 ${
                        isHome ? 'bg-[#C8A45D]' : 'bg-[#0D241B]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isHome
                  ? 'bg-[#C8A45D] text-[#0D241B] hover:bg-[#DFC07F]'
                  : 'bg-[#0D241B] text-[#FAF9F6] hover:bg-[#143327]'
              }`}
            >
              Book Now
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Footer */}
      <footer className="bg-[#0D241B] text-[#FAF9F6] border-t border-[#C8A45D]/20 pb-24 md:pb-12 pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            {/* Brand & Address */}
            <div className="space-y-4">
              <h3 className="font-display text-2xl font-semibold text-[#DFC07F]">
                {settings.business_name}
              </h3>
              <p className="text-sm leading-relaxed text-[#FAF9F6]/75">
                Hosted by <span className="text-white font-medium">{settings.owner_name}</span>.
                Authentic Rishikesh adventure experiences, serene riverside stays, and devoted Char Dham pilgrimages.
              </p>
              <div className="space-y-2.5 pt-2 text-sm text-[#FAF9F6]/80">
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" />
                  <span>{settings.address}</span>
                </p>
                <a
                  href={`tel:+91${cleanPhone}`}
                  className="flex items-center gap-2.5 hover:text-[#DFC07F] transition-colors"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                  <span className="font-mono tabular-nums">+91 {settings.phone}</span>
                </a>
                <a
                  href={`mailto:${settings.business_email}`}
                  className="flex items-center gap-2.5 hover:text-[#DFC07F] transition-colors break-all"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                  <span>{settings.business_email}</span>
                </a>
              </div>
            </div>

            {/* Adventures & Stays */}
            <div>
              <h4 className="text-sm font-semibold tracking-wide text-[#DFC07F]">
                Adventures & Stays
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FAF9F6]/75">
                {FOOTER_SERVICES_COL_1.map((item) => (
                  <li key={item.path}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.path)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Yatra, Rentals & Guides */}
            <div>
              <h4 className="text-sm font-semibold tracking-wide text-[#DFC07F]">
                Yatra & Mobility
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm text-[#FAF9F6]/75">
                {FOOTER_SERVICES_COL_2.map((item) => (
                  <li key={item.path}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.path)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Actions & Install App */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold tracking-wide text-[#DFC07F]">
                Traveller Desk
              </h4>
              <ul className="space-y-2.5 text-sm text-[#FAF9F6]/75">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/my-booking')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Track My Booking
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/gallery')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Photo & Video Gallery
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/contact')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Contact & Payment Desk
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin')}
                    className="inline-flex items-center gap-1.5 text-[#DFC07F]/90 hover:text-[#DFC07F] transition-colors cursor-pointer"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>Admin Portal</span>
                  </button>
                </li>
              </ul>

              <div className="pt-2">
                <PWAInstallButton variant="outline" className="w-full" />
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#FAF9F6]/60 sm:flex-row">
            <p>
              © {new Date().getFullYear()} {settings.business_name}. All rights reserved. Laxman Jhula, Rishikesh.
            </p>
            <div className="flex items-center gap-5">
              {settings.instagram_url && (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Instagram
                </a>
              )}
              {settings.facebook_url && (
                <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Facebook
                </a>
              )}
              {settings.youtube_url && (
                <a href={settings.youtube_url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  YouTube
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button (Positioned cleanly above mobile bottom bar) */}
      <a
        href={`https://wa.me/91${cleanWhatsapp}?text=${encodeURIComponent(
          'Namaste Riddhi Siddhi Yatra Club! I would like to inquire about Rishikesh bookings.'
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed right-4 bottom-20 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#1B6B46] text-white shadow-xl ring-2 ring-[#C8A45D]/60 transition-transform duration-200 hover:scale-105 hover:bg-[#145537] md:right-6 md:bottom-6"
      >
        <MessageCircle className="h-6 w-6" />
      </a>

      {/* Mobile App-Like Bottom Tab Bar (<= 15% aggregate sticky cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#0D241B]/10 bg-white/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-15 grid-cols-5 items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.path === '/'
                ? currentPath === '/'
                : tab.path === '/services'
                ? isServiceRoute(currentPath) || currentPath === '/travel-packages'
                : currentPath === tab.path;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => onNavigate(tab.path)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#0D241B]' : 'text-[#5C7067]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#9E7C3B] stroke-[2.25]' : ''}`} />
                <span className={`text-[10px] tracking-tight ${active ? 'font-semibold text-[#0D241B]' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

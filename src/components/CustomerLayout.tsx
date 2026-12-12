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
  { label: 'My Booking', path: '/my-booking', icon: CalendarCheck },
  { label: 'Gallery', path: '/gallery', icon: Images },
  { label: 'Menu', path: '/profile', icon: User },
];

const FOOTER_COL_1 = [
  { label: 'River Rafting', path: '/river-rafting' },
  { label: 'Bungee Jumping', path: '/bungee-jumping' },
  { label: 'Flying Fox', path: '/flying-fox' },
  { label: 'Valley Rope Jump', path: '/valley-rope-jump' },
  { label: 'Camping', path: '/camping' },
  { label: 'Hotels & Rooms', path: '/hotels-rooms' },
];

const FOOTER_COL_2 = [
  { label: 'Bike & Scooty Rental', path: '/bike-scooty-rental' },
  { label: 'Char Dham Yatra', path: '/char-dham-yatra' },
  { label: 'Ganga Aarti', path: '/ganga-aarti' },
  { label: 'Taxi & Transport', path: '/taxi-transportation' },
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
    FOOTER_COL_1.some((s) => s.path === p) ||
    FOOTER_COL_2.some((s) => s.path === p && s.path !== '/travel-packages');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F2] text-[#132A20]">
      {/* Clean 3-Zone Top Header */}
      <header
        className={`sticky top-0 z-40 h-16 transition-colors duration-200 ${
          isHome
            ? 'bg-[#0F2B20]/95 text-white border-b border-[#C8A45D]/20 backdrop-blur-md'
            : 'bg-white/95 text-[#0F2B20] border-b border-[#0F2B20]/10 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className={`font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer ${
              isHome ? 'text-[#DFC07F]' : 'text-[#0F2B20]'
            }`}
          >
            {settings.business_name || 'Riddhi Siddhi Yatra Club'}
          </button>

          <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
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
                        : 'text-white/80 hover:text-white'
                      : active
                      ? 'text-[#0F2B20] font-semibold'
                      : 'text-[#52675E] hover:text-[#0F2B20]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className={`absolute inset-x-0 -bottom-0.5 h-0.5 ${
                        isHome ? 'bg-[#C8A45D]' : 'bg-[#0F2B20]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className={`min-h-[42px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isHome
                  ? 'bg-[#C8A45D] text-[#0F2B20] hover:bg-[#DFC07F]'
                  : 'bg-[#0F2B20] text-white hover:bg-[#163C2D]'
              }`}
            >
              Book Now
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Clean Forest Green Footer */}
      <footer className="bg-[#0F2B20] text-[#FAF8F2] border-t border-[#C8A45D]/20 pb-24 md:pb-12 pt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3.5">
              <h3 className="font-display text-2xl font-semibold text-[#DFC07F]">
                {settings.business_name}
              </h3>
              <p className="text-sm text-white/75 leading-relaxed">
                Owner: <span className="text-white font-medium">{settings.owner_name}</span>
              </p>
              <div className="space-y-2.5 text-sm text-white/80">
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]" />
                  <span>{settings.address}</span>
                </p>
                <a href={`tel:+91${cleanPhone}`} className="flex items-center gap-2.5 hover:text-[#DFC07F]">
                  <Phone className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                  <span className="font-mono tabular-nums">+91 {settings.phone}</span>
                </a>
                <a href={`mailto:${settings.business_email}`} className="flex items-center gap-2.5 hover:text-[#DFC07F] break-all">
                  <Mail className="h-4 w-4 shrink-0 text-[#C8A45D]" />
                  <span>{settings.business_email}</span>
                </a>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#DFC07F]">Adventure & Stay</h4>
              <ul className="mt-3.5 space-y-2 text-sm text-white/75">
                {FOOTER_COL_1.map((item) => (
                  <li key={item.path}>
                    <button type="button" onClick={() => onNavigate(item.path)} className="hover:text-white cursor-pointer">
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#DFC07F]">Yatra & Transport</h4>
              <ul className="mt-3.5 space-y-2 text-sm text-white/75">
                {FOOTER_COL_2.map((item) => (
                  <li key={item.path}>
                    <button type="button" onClick={() => onNavigate(item.path)} className="hover:text-white cursor-pointer">
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3.5">
              <h4 className="text-sm font-semibold text-[#DFC07F]">Quick Links</h4>
              <ul className="space-y-2 text-sm text-white/75">
                <li>
                  <button type="button" onClick={() => onNavigate('/my-booking')} className="hover:text-white cursor-pointer">
                    My Booking / मेरी बुकिंग
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-white cursor-pointer">
                    Contact Us / संपर्क करें
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin')}
                    className="inline-flex items-center gap-1.5 text-[#DFC07F] hover:text-white cursor-pointer"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    <span>Admin Panel</span>
                  </button>
                </li>
              </ul>
              <div className="pt-2">
                <PWAInstallButton variant="outline" className="w-full" />
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row">
            <p>© {new Date().getFullYear()} {settings.business_name} · Laxman Jhula, Rishikesh</p>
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

      {/* Floating WhatsApp Button */}
      <a
        href={`https://wa.me/91${cleanWhatsapp}?text=${encodeURIComponent(
          'Namaste Riddhi Siddhi Yatra Club! Mujhe Rishikesh booking ke baare me jankari chahiye.'
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Riddhi Siddhi Yatra Club"
        className="fixed right-4 bottom-20 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#1C7C4D] text-white shadow-xl ring-2 ring-[#C8A45D]/70 hover:bg-[#15623C] transition-transform hover:scale-105 md:right-6 md:bottom-6"
      >
        <MessageCircle className="h-6 w-6" />
      </a>

      {/* Simple Large-Tap Mobile Bottom Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#0F2B20]/10 bg-white/95 backdrop-blur-md md:hidden pb-safe"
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
                className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  active ? 'text-[#0F2B20]' : 'text-[#52675E]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#9A7835] stroke-[2.25]' : ''}`} />
                <span className={`text-[10px] ${active ? 'font-semibold text-[#0F2B20]' : 'font-medium'}`}>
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

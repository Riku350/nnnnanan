import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mountain } from 'lucide-react';
import { CustomerLayout } from './components/CustomerLayout';
import { OfflineIndicator } from './components/PWAInstallButton';
import { QuickBookingModal } from './components/QuickBookingModal';
import { useRealtime } from './hooks/useRealtime';
import { fetchBootstrap } from './lib/api';
import { ContactPage, ProfilePage } from './pages/ContactAndProfilePages';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { MyBookingPage } from './pages/MyBookingPage';
import { PackagesPage } from './pages/PackagesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { ServicesHubPage } from './pages/ServicesHubPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import type { BookingRecord, BootstrapData, SiteSettings } from './types/domain';

const FALLBACK_SETTINGS: SiteSettings = {
  business_name: 'Riddhi Siddhi Yatra Club',
  owner_name: 'Prem Sagar Kushwaha',
  address: 'Anand Dham Ashram, Near Paid al Marg, Laxman Jhula, Rishikesh',
  phone: '9458105749',
  whatsapp: '9997393864',
  business_email: 'riddhisiddhiyatraclub@gmail.com',
  admin_email: 'godrikuop@gmail.com',
  upi_id: 'riddhisiddhiyatra@okaxis',
  upi_payee_name: 'Riddhi Siddhi Yatra Club',
  payment_qr_url: '',
  instagram_url: '',
  facebook_url: '',
  youtube_url: '',
  announcement_text: '',
  hero_tagline: '',
  hero_video_url: '',
};

function normalizePath(p: string): string {
  const clean = p.replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Booking modal state
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingInitialSlug, setBookingInitialSlug] = useState<string | undefined>(undefined);

  // Pre-filled tracker state after booking
  const [trackInitCode, setTrackInitCode] = useState('');
  const [trackInitPhone, setTrackInitPhone] = useState('');

  // Realtime event states
  const [lastBookingEvent, setLastBookingEvent] = useState<BookingRecord | null>(null);

  const loadData = useCallback(async () => {
    try {
      const boot = await fetchBootstrap();
      setData(boot);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load travel catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Realtime WebSocket listener syncing admin updates & booking status live
  const { connected: wsConnected } = useRealtime((evt) => {
    if (evt.type === 'catalog:updated' || evt.type === 'gallery:updated' || evt.type === 'settings:updated') {
      loadData();
    } else if (evt.type === 'booking:created' || evt.type === 'booking:updated') {
      if (evt.payload && typeof evt.payload === 'object') {
        setLastBookingEvent(evt.payload as BookingRecord);
      }
    }
  });

  const navigate = useCallback((path: string) => {
    const next = normalizePath(path);
    if (next !== window.location.pathname) {
      window.history.pushState({}, '', next);
    }
    setCurrentPath(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openBooking = useCallback((slug?: string) => {
    setBookingInitialSlug(slug);
    setBookingModalOpen(true);
  }, []);

  const handleTrackFromModal = useCallback(
    (code: string, phone: string) => {
      setTrackInitCode(code);
      setTrackInitPhone(phone);
      navigate('/my-booking');
    },
    [navigate]
  );

  // Brief Himalayan Loading Screen
  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0F2B20] text-[#FAF8F2] px-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col items-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C8A45D]/45 bg-[#173C2D] text-[#DFC07F]">
            <Mountain className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-semibold text-[#DFC07F]">
            Riddhi Siddhi Yatra Club
          </h1>
          <p className="mt-2 text-xs tracking-wider text-[#FAF8F2]/75">
            Laxman Jhula · Rishikesh
          </p>
          <div className="mt-6 h-1 w-40 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="h-full w-1/2 bg-[#C8A45D]"
            />
          </div>
        </motion.div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F2] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#0F2B20]/10 bg-white p-8 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F2B20] text-[#DFC07F]">
            <Mountain className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold text-[#0F2B20]">
            Riddhi Siddhi Yatra Club
          </h1>
          <p className="mt-2 text-sm font-medium text-[#0F2B20]">
            वेबसाइट लोड करने में समस्या हुई / Unable to load data
          </p>
          <p className="mt-2 text-xs text-[#4C6158] leading-relaxed">
            {loadError || 'Please check your internet connection and try again.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              loadData();
            }}
            className="mt-6 min-h-[46px] w-full rounded-xl bg-[#0F2B20] px-5 py-2.5 text-sm font-semibold text-[#DFC07F] hover:bg-[#173C2D] cursor-pointer"
          >
            पुनः प्रयास करें / Retry
          </button>
        </div>
      </div>
    );
  }

  const settings = { ...FALLBACK_SETTINGS, ...data.settings };

  // Separate Secure Admin Dashboard Route
  if (currentPath === '/admin') {
    return (
      <>
        <OfflineIndicator />
        <AdminDashboardPage
          services={data.services}
          packages={data.packages}
          gallery={data.gallery}
          settings={settings}
          wsConnected={wsConnected}
          lastBookingEvent={lastBookingEvent}
          onRefreshPublic={loadData}
          onBackToSite={() => navigate('/')}
        />
      </>
    );
  }

  // Match any of the 11 individual service routes (e.g. /river-rafting, /bungee-jumping, ...)
  const slugCandidate = currentPath.slice(1);
  const matchedService = data.services.find((s) => s.slug === slugCandidate);

  const renderCustomerPage = () => {
    if (currentPath === '/') {
      return (
        <HomePage
          services={data.services}
          packages={data.packages}
          banners={data.banners}
          testimonials={data.testimonials}
          settings={settings}
          onNavigate={navigate}
          onOpenBooking={openBooking}
        />
      );
    }
    if (currentPath === '/services') {
      return (
        <ServicesHubPage
          services={data.services}
          onNavigate={navigate}
          onOpenBooking={openBooking}
        />
      );
    }
    if (currentPath === '/travel-packages') {
      return <PackagesPage packages={data.packages} onOpenBooking={openBooking} />;
    }
    if (currentPath === '/gallery') {
      return <GalleryPage gallery={data.gallery} />;
    }
    if (currentPath === '/my-booking') {
      return (
        <MyBookingPage
          initialCode={trackInitCode}
          initialPhone={trackInitPhone}
          settings={settings}
          liveUpdatedBooking={lastBookingEvent}
          onOpenBooking={() => openBooking()}
        />
      );
    }
    if (currentPath === '/contact') {
      return <ContactPage settings={settings} />;
    }
    if (currentPath === '/profile') {
      return (
        <ProfilePage
          services={data.services}
          settings={settings}
          onNavigate={navigate}
          onOpenBooking={() => openBooking()}
        />
      );
    }
    if (matchedService) {
      return (
        <ServiceDetailPage
          service={matchedService}
          allServices={data.services}
          settings={settings}
          onNavigate={navigate}
          onOpenBooking={openBooking}
        />
      );
    }
    // Graceful fallback to Home for unknown routes
    return (
      <HomePage
        services={data.services}
        packages={data.packages}
        banners={data.banners}
        testimonials={data.testimonials}
        settings={settings}
        onNavigate={navigate}
        onOpenBooking={openBooking}
      />
    );
  };

  return (
    <>
      <OfflineIndicator />
      <CustomerLayout
        currentPath={currentPath}
        settings={settings}
        onNavigate={navigate}
        onOpenBooking={openBooking}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPath}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderCustomerPage()}
          </motion.div>
        </AnimatePresence>
      </CustomerLayout>

      <QuickBookingModal
        open={bookingModalOpen}
        initialSlug={bookingInitialSlug}
        services={data.services}
        packages={data.packages}
        settings={settings}
        onClose={() => setBookingModalOpen(false)}
        onTrackBooking={handleTrackFromModal}
      />
    </>
  );
}

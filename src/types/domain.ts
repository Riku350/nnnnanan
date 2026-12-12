export type BookingStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Completed';

export type ServiceCategory =
  | 'adventure'
  | 'stay'
  | 'rental'
  | 'pilgrimage'
  | 'transport'
  | 'guide';

export interface ServiceItem {
  id: string;
  slug: string;
  category: ServiceCategory;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  price_unit: string;
  duration: string;
  location: string;
  highlights: string[];
  inclusions: string[];
  image_url: string;
  available: boolean;
  featured: boolean;
  sort_order: number;
  updated_at?: string;
}

export interface TravelPackage {
  id: string;
  slug: string;
  title: string;
  duration: string;
  price: number;
  original_price: number | null;
  category: string;
  summary: string;
  inclusions: string[];
  image_url: string;
  available: boolean;
  featured: boolean;
  sort_order: number;
  updated_at?: string;
}

export interface BookingRecord {
  id: string;
  booking_code: string;
  service_id: string | null;
  service_slug: string;
  service_name: string;
  travel_date: string;
  customer_name: string;
  customer_phone: string;
  people_count: number;
  unit_price: number;
  total_amount: number;
  status: BookingStatus;
  notes: string;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  total_bookings: number;
  last_booking_at: string;
  created_at: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  media_type: 'image' | 'video';
  media_url: string;
  r2_key: string;
  caption: string;
  featured: boolean;
  created_at: string;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  cta_text: string;
  cta_target: string;
  media_type: 'image' | 'video';
  media_url: string;
  r2_key: string;
  active: boolean;
  sort_order: number;
  updated_at?: string;
}

export interface TestimonialItem {
  id: string;
  author_name: string;
  author_city: string;
  trip_taken: string;
  rating: number;
  quote: string;
  featured: boolean;
  created_at?: string;
}

export interface AuditLogItem {
  id: string;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface SiteSettings {
  business_name: string;
  owner_name: string;
  address: string;
  phone: string;
  whatsapp: string;
  business_email: string;
  admin_email: string;
  upi_id: string;
  upi_payee_name: string;
  payment_qr_url: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  announcement_text: string;
  hero_tagline: string;
  hero_video_url: string;
}

export interface BootstrapData {
  services: ServiceItem[];
  packages: TravelPackage[];
  gallery: GalleryItem[];
  banners: BannerItem[];
  testimonials: TestimonialItem[];
  settings: SiteSettings;
}

export interface AdminAnalytics {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  rejectedBookings: number;
  totalCustomers: number;
  confirmedRevenue: number;
  recentBookings: BookingRecord[];
  statusBreakdown: { status: BookingStatus; count: number }[];
  popularServices: { service_name: string; count: number; revenue: number }[];
}

export interface AdminAuthStatus {
  authenticated: boolean;
  email: string | null;
  name: string | null;
  googleOAuthConfigured: boolean;
  fallbackPasscodeClaimed: boolean;
  fallbackEnvConfigured: boolean;
  authorizedEmail: string;
  r2Configured: boolean;
  turnstileConfigured: boolean;
}

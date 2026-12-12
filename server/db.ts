import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import type {
  BannerItem,
  GalleryItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
  TravelPackage,
} from '../src/types/domain.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'riddhi_siddhi_yatra.db');
const SCHEMA_PATH = path.resolve(process.cwd(), 'cloudflare', 'schema.sql');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Apply the exact Cloudflare D1 SQLite schema
const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
db.exec(schemaSql);

const IMG_HERO = '/src/assets/images/hero_rishikesh_ganga_1797088235948.jpg';
const IMG_RAFTING = '/src/assets/images/service_river_rafting_1797088231890.jpg';
const IMG_BUNGEE = '/src/assets/images/service_bungee_adventure_1797088231789.jpg';
const IMG_CAMPING = '/src/assets/images/service_luxury_camping_1797088230645.jpg';
const IMG_CHARDHAM = '/src/assets/images/service_char_dham_yatra_1797088231312.jpg';
const IMG_AARTI = '/src/assets/images/service_ganga_aarti_1797088236494.jpg';

export const DEFAULT_SETTINGS: SiteSettings = {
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
  instagram_url: 'https://instagram.com/riddhisiddhiyatraclub',
  facebook_url: 'https://facebook.com/riddhisiddhiyatraclub',
  youtube_url: 'https://youtube.com/@riddhisiddhiyatraclub',
  announcement_text: 'Char Dham Yatra 2026 & Shivpuri 16 KM Rafting slots now open — Instant confirmation from Laxman Jhula desk.',
  hero_tagline: 'Sacred Himalayan Journeys & Rishikesh River Expeditions',
  hero_video_url: '',
};

function seedDatabase(): void {
  const settingsCount = db.prepare('SELECT COUNT(*) as c FROM settings').get() as { c: number };
  if (settingsCount.c === 0) {
    const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
    const tx = db.transaction(() => {
      for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
        insertSetting.run(k, v);
      }
    });
    tx();
  }

  const servicesCount = db.prepare('SELECT COUNT(*) as c FROM services').get() as { c: number };
  if (servicesCount.c === 0) {
    const seedServices = [
      {
        id: 'svc-river-rafting',
        slug: 'river-rafting',
        category: 'adventure',
        name: 'River Rafting',
        subtitle: 'Shivpuri 16 KM & Marine Drive 26 KM Grade III–IV Rapids',
        description:
          'Ride the turquoise white-water rapids of the holy Ganga from Brahmapuri, Shivpuri, or Marine Drive to NIM Beach. Guided by IRF-certified river masters with full international safety gear, cliff jumping, and body surfing.',
        price: 799,
        price_unit: 'per person',
        duration: '2.5 – 4 Hours',
        location: 'Shivpuri to NIM Beach, Rishikesh',
        highlights: [
          'Grade II, III & IV rapids (Roller Coaster, Golf Course, Initiation)',
          'Cliff jumping & safe river body-surfing sessions',
          'Certified kayak safety rescue escort included',
          'GoPro action video option available on request',
        ],
        inclusions: [
          'IRF-certified river guide',
          'Life jacket, helmet, paddle & dry bag',
          'Transfer from Tapovan / Laxman Jhula to starting point',
          'Maggi & hot tea break mid-expedition',
        ],
        image_url: IMG_RAFTING,
        available: 1,
        featured: 1,
        sort_order: 1,
      },
      {
        id: 'svc-bungee-jumping',
        slug: 'bungee-jumping',
        category: 'adventure',
        name: 'Bungee Jumping',
        subtitle: '83 Meter & 117 Meter Himalayan Cantilever Jump',
        description:
          'Experience India’s highest fixed-platform bungee jump overlooking a dramatic forested Himalayan valley in Mohan Chatti. Engineered to New Zealand & Australian safety standards with experienced jump masters.',
        price: 3700,
        price_unit: 'per person',
        duration: '2 Hours (with briefing)',
        location: 'Mohan Chatti, Rishikesh',
        highlights: [
          '83m iconic jump & 117m extreme Himalayan jump options',
          'International jump masters & dual-harness inspection',
          'Official Dare-to-Jump certificate after landing',
          'Shuttle transfer assistance from Laxman Jhula',
        ],
        inclusions: [
          'Complete safety harness & weight-calibrated bungee cord',
          'Entry pass & jump master briefing',
          'Recovery trek & drinking water',
          'Printed & digital jump certificate',
        ],
        image_url: IMG_BUNGEE,
        available: 1,
        featured: 1,
        sort_order: 2,
      },
      {
        id: 'svc-flying-fox',
        slug: 'flying-fox',
        category: 'adventure',
        name: 'Flying Fox',
        subtitle: '1 KM High-Speed Himalayan Gorge Zipline at 140 km/h',
        description:
          'Soar 120 meters above a pristine Himalayan river gorge harnessed in a superman-style horizontal rig. Available solo, tandem (duo), or triple flight for friends and couples.',
        price: 1950,
        price_unit: 'per person',
        duration: '1.5 Hours',
        location: 'Mohan Chatti Gorge, Rishikesh',
        highlights: [
          'Up to 140 km/h exhilarating valley glide',
          '1 KM steel cable span across lush green hills',
          'Solo, couple tandem, or triple group flight',
          'Ideal for first-time adventure seekers',
        ],
        inclusions: [
          'Certified harness & pulley safety check',
          'Automated hydraulic retrieval system',
          'Pre-flight briefing & safety gear',
          'Completion badge & certificate',
        ],
        image_url: IMG_BUNGEE,
        available: 1,
        featured: 1,
        sort_order: 3,
      },
      {
        id: 'svc-valley-rope-jump',
        slug: 'valley-rope-jump',
        category: 'adventure',
        name: 'Valley Rope Jump',
        subtitle: 'Giant Pendulum Swing Across the Shivalik Canyon',
        description:
          'Step off a high-altitude ridge into a sweeping giant pendulum arc across the Rishikesh valley. More airtime and smoother deceleration than traditional bungee—unmatched canyon views.',
        price: 2800,
        price_unit: 'per person',
        duration: '1.5 Hours',
        location: 'Shivpuri & Mohan Chatti Valley',
        highlights: [
          'Giant 83m pendulum swing arc across the gorge',
          'Available solo or tandem with a partner',
          'Dynamic climbing ropes with triple redundancy',
          'Panoramic Shivalik ridge backdrop',
        ],
        inclusions: [
          'Full-body alpine harness & helmet',
          'Expert swing master supervision',
          'Safety briefing & retrieval support',
          'Adventure certificate',
        ],
        image_url: IMG_BUNGEE,
        available: 1,
        featured: 0,
        sort_order: 4,
      },
      {
        id: 'svc-camping',
        slug: 'camping',
        category: 'stay',
        name: 'Camping',
        subtitle: 'Boutique Riverside & Forest Glamping Tents in Shivpuri',
        description:
          'Unwind beside the gentle sound of the Ganga in spacious Swiss luxury tents with attached washrooms, warm lantern-lit decks, evening bonfire, acoustic music, and freshly prepared Himalayan meals.',
        price: 1499,
        price_unit: 'per person / night',
        duration: '1 Night / 2 Days',
        location: 'Shivpuri & Ganga Beach Belt, Rishikesh',
        highlights: [
          'Luxury Swiss tents with cooler/AC & attached private bath',
          'Evening bonfire, stargazing & light acoustic sessions',
          'Morning riverside nature walk & volleyball',
          'Family-safe gated campsite with 24x7 caretaker',
        ],
        inclusions: [
          'Welcome drink & evening veg/non-veg snacks',
          'Buffet dinner & hot morning breakfast',
          'Bonfire & indoor/outdoor camp activities',
          'Free parking & power backup',
        ],
        image_url: IMG_CAMPING,
        available: 1,
        featured: 1,
        sort_order: 5,
      },
      {
        id: 'svc-hotels-rooms',
        slug: 'hotels-rooms',
        category: 'stay',
        name: 'Hotels & Rooms',
        subtitle: 'Ganga-View Boutique Rooms & Ashram Stays near Laxman Jhula',
        description:
          'Handpicked clean, peaceful hotels, Ganga-facing balcony rooms, and family suites near Laxman Jhula, Tapovan, and Anand Dham Ashram. Personally inspected by our local team for hygiene and warmth.',
        price: 2100,
        price_unit: 'per room / night',
        duration: 'Flexible Nights',
        location: 'Laxman Jhula & Tapovan, Rishikesh',
        highlights: [
          'Walking distance to Laxman Jhula & Ganga Ghats',
          'Air-conditioned rooms with mountain or river balconies',
          'High-speed Wi-Fi, 24-hour hot water & room service',
          'Early check-in support for Char Dham yatris',
        ],
        inclusions: [
          'Deluxe AC room with fresh linens',
          'Complimentary morning tea & breakfast options',
          'Dedicated local travel desk concierge',
          'Safe luggage storage for trekkers & yatris',
        ],
        image_url: IMG_CAMPING,
        available: 1,
        featured: 1,
        sort_order: 6,
      },
      {
        id: 'svc-bike-scooty-rental',
        slug: 'bike-scooty-rental',
        category: 'rental',
        name: 'Bike & Scooty Rental',
        subtitle: 'Royal Enfield Himalayan, Classic 350 & Honda Activa Fleet',
        description:
          'Explore waterfalls, Neer Garh, Beatles Ashram, and mountain ridges at your own pace. Well-serviced scooters and touring motorcycles available with zero hidden charges right near Laxman Jhula.',
        price: 499,
        price_unit: 'per day',
        duration: '24 Hours / Multi-Day',
        location: 'Laxman Jhula Desk, Rishikesh',
        highlights: [
          'Honda Activa 6G / Ntorq from ₹499/day',
          'Royal Enfield Classic 350 & Himalayan 450 from ₹1,299/day',
          'Two sanitized ISI helmets included free',
          'Roadside breakdown assistance around Rishikesh',
        ],
        inclusions: [
          'Well-maintained, inspected two-wheeler',
          '2 complimentary helmets & mobile mount',
          'Valid commercial insurance & papers',
          'Pickup near Anand Dham Ashram, Laxman Jhula',
        ],
        image_url: IMG_HERO,
        available: 1,
        featured: 1,
        sort_order: 7,
      },
      {
        id: 'svc-char-dham-yatra',
        slug: 'char-dham-yatra',
        category: 'pilgrimage',
        name: 'Char Dham Yatra',
        subtitle: 'Yamunotri · Gangotri · Kedarnath · Badrinath Complete Pilgrimage',
        description:
          'Travel with complete peace of mind on Uttarakhand’s sacred Himalayan circuit. Experienced hill drivers, pre-verified comfortable stays, yatra registration guidance, and 24x7 support from Prem Sagar Kushwaha’s Rishikesh headquarters.',
        price: 18500,
        price_unit: 'per person',
        duration: '10 Days / 9 Nights',
        location: 'Ex-Haridwar / Rishikesh / Dehradun',
        highlights: [
          'Dedicated hill-expert drivers & sanitized Innova / Tempo Traveller',
          'Handpicked hotels with pure vegetarian sattvic meals',
          'Biometric Char Dham registration & helicopter guidance',
          'Custom Do Dham (Kedarnath + Badrinath) itineraries available',
        ],
        inclusions: [
          'AC / Non-AC private or group hill transport',
          '9 nights clean deluxe hotel accommodation',
          'Daily breakfast & dinner (pure veg)',
          'All tolls, driver allowances, state permits & parking',
        ],
        image_url: IMG_CHARDHAM,
        available: 1,
        featured: 1,
        sort_order: 8,
      },
      {
        id: 'svc-ganga-aarti',
        slug: 'ganga-aarti',
        category: 'pilgrimage',
        name: 'Ganga Aarti',
        subtitle: 'Guided Sacred Evening Aarti at Triveni Ghat & Parmarth Niketan',
        description:
          'Witness the timeless twilight offering of fire, Vedic chants, and floating marigold diyas along the Ganga. Includes curated riverside seating guidance, local spiritual storytelling, and temple heritage walk.',
        price: 599,
        price_unit: 'per person',
        duration: '2.5 Hours (Evening)',
        location: 'Parmarth Niketan & Triveni Ghat, Rishikesh',
        highlights: [
          'Priority ghat arrival & peaceful viewing points',
          'Traditional marigold diya & puja thali arranged',
          'Guided evening heritage walk across Ram Jhula',
          'Seamless hotel pickup & drop available',
        ],
        inclusions: [
          'Local spiritual escort & heritage stories',
          'Floral diya basket for Ganga offering',
          'Tea stop at iconic riverside café',
          'Flexible group or private family slots',
        ],
        image_url: IMG_AARTI,
        available: 1,
        featured: 1,
        sort_order: 9,
      },
      {
        id: 'svc-taxi-transportation',
        slug: 'taxi-transportation',
        category: 'transport',
        name: 'Taxi & Transportation',
        subtitle: 'Jolly Grant Airport, Haridwar, Mussoorie & Himalayan Cabs',
        description:
          'Punctual, clean Sedan, Ertiga, Innova Crysta, and 12–17 Seater Tempo Travellers with polite hill-certified drivers for airport transfers, Rishikesh sightseeing, Auli, Chopta, and Delhi outstation drops.',
        price: 1200,
        price_unit: 'starting per trip',
        duration: 'Point-to-Point / Full Day',
        location: 'Rishikesh · Haridwar · Dehradun Airport',
        highlights: [
          'Dehradun Jolly Grant Airport pickup & drop',
          'Full-day Rishikesh & Neelkanth Mahadev sightseeing',
          'Innova Crysta, Dzire, Ertiga & Force Tempo Traveller',
          'Transparent fixed fares with zero surge pricing',
        ],
        inclusions: [
          'Sanitized AC vehicle with experienced mountain driver',
          'Doorstep hotel / ashram pickup',
          'Flight & train arrival tracking',
          '24x7 dispatch desk phone support',
        ],
        image_url: IMG_HERO,
        available: 1,
        featured: 0,
        sort_order: 10,
      },
      {
        id: 'svc-tour-guide',
        slug: 'tour-guide',
        category: 'guide',
        name: 'Tour Guide',
        subtitle: 'Local Himalayan Storytellers, Temple Walks & Waterfall Treks',
        description:
          'Discover hidden Rishikesh beyond guidebooks—from ancient caves like Vashishta Gufa and Beatles Ashram murals to sunrise treks at Kunjapuri Devi Temple and secret emerald river beaches.',
        price: 999,
        price_unit: 'per group (half day)',
        duration: '4 – 8 Hours',
        location: 'Rishikesh & Garhwal Foothills',
        highlights: [
          'Hindi & English fluent local Uttarakhand guides',
          'Kunjapuri sunrise, Vashishta Gufa & Neer Waterfall trails',
          'Authentic local food & spiritual ashram etiquette',
          'Custom photography & slow-travel pacing',
        ],
        inclusions: [
          'Verified local guide from Laxman Jhula',
          'Custom itinerary planning before arrival',
          'Trail safety & photography assistance',
          'Recommendations for authentic cafes & yoga classes',
        ],
        image_url: IMG_AARTI,
        available: 1,
        featured: 0,
        sort_order: 11,
      },
    ];

    const insertService = db.prepare(`
      INSERT INTO services (
        id, slug, category, name, subtitle, description, price, price_unit,
        duration, location, highlights_json, inclusions_json, image_url,
        available, featured, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      for (const s of seedServices) {
        insertService.run(
          s.id,
          s.slug,
          s.category,
          s.name,
          s.subtitle,
          s.description,
          s.price,
          s.price_unit,
          s.duration,
          s.location,
          JSON.stringify(s.highlights),
          JSON.stringify(s.inclusions),
          s.image_url,
          s.available,
          s.featured,
          s.sort_order
        );
      }
    });
    tx();
  }

  const packagesCount = db.prepare('SELECT COUNT(*) as c FROM packages').get() as { c: number };
  if (packagesCount.c === 0) {
    const seedPackages = [
      {
        id: 'pkg-rishikesh-weekend',
        slug: 'rishikesh-adventure-weekend',
        title: 'Rishikesh Thrill & Riverside Camp Escape',
        duration: '2 Days / 1 Night',
        price: 2299,
        original_price: 2999,
        category: 'Adventure Combo',
        summary: '16 KM Shivpuri White-Water Rafting + Boutique Riverside Swiss Camp with bonfire, all meals & guided evening Ganga Aarti.',
        inclusions: [
          '16 KM Shivpuri to NIM Beach Rafting',
          '1 Night Luxury Riverside Swiss Camp',
          '3 Fresh Buffet Meals + Evening Bonfire Snacks',
          'Evening Parmarth Niketan Ganga Aarti Visit',
        ],
        image_url: IMG_RAFTING,
        available: 1,
        featured: 1,
        sort_order: 1,
      },
      {
        id: 'pkg-extreme-adrenaline',
        slug: 'himalayan-extreme-combo',
        title: 'Bungee + Flying Fox + Rafting Signature Pass',
        duration: '2 Days / 1 Night',
        price: 6899,
        original_price: 8200,
        category: 'Extreme Adrenaline',
        summary: 'Conquer India’s highest 83m Bungee Jump, 1 KM Flying Fox valley glide, and 16 KM Ganga Rafting with luxury hotel stay near Laxman Jhula.',
        inclusions: [
          '83m Bungee Jump at Mohan Chatti',
          '1 KM High-Speed Flying Fox Flight',
          '16 KM White-Water River Rafting',
          '1 Night Boutique Hotel Stay + Breakfast',
        ],
        image_url: IMG_BUNGEE,
        available: 1,
        featured: 1,
        sort_order: 2,
      },
      {
        id: 'pkg-do-dham-yatra',
        slug: 'kedarnath-badrinath-do-dham',
        title: 'Kedarnath & Badrinath Sacred Do Dham Yatra',
        duration: '6 Days / 5 Nights',
        price: 11900,
        original_price: 13800,
        category: 'Sacred Pilgrimage',
        summary: 'Devotional Himalayan pilgrimage departing Rishikesh covering Rudraprayag, Guptkashi, Kedarnath Dham, Joshimath, and Badrinath Temple.',
        inclusions: [
          'Dedicated Hill-Expert Vehicle (Ex-Rishikesh/Haridwar)',
          '5 Nights Handpicked Deluxe Mountain Stays',
          'Pure Vegetarian Breakfast & Dinner Daily',
          'Yatra Registration & Local Pandit Darshan Guidance',
        ],
        image_url: IMG_CHARDHAM,
        available: 1,
        featured: 1,
        sort_order: 3,
      },
      {
        id: 'pkg-complete-char-dham',
        slug: 'complete-char-dham-yatra-2026',
        title: 'Complete Char Dham Yatra — Royal Comfort Edition',
        duration: '10 Days / 9 Nights',
        price: 18500,
        original_price: 21500,
        category: 'Sacred Pilgrimage',
        summary: 'All four sacred dhams—Yamunotri, Gangotri, Kedarnath & Badrinath—curated with reliable transport, comfortable stays, and 24x7 Rishikesh care.',
        inclusions: [
          'Private Innova / Tempo Traveller for 10 Days',
          '9 Nights Verified Deluxe Hotels',
          'Daily Pure Veg Breakfast & Dinner',
          'Complete Toll, Permit, Parking & Driver Allowance',
        ],
        image_url: IMG_CHARDHAM,
        available: 1,
        featured: 1,
        sort_order: 4,
      },
    ];
    const insertPkg = db.prepare(`
      INSERT INTO packages (
        id, slug, title, duration, price, original_price, category, summary,
        inclusions_json, image_url, available, featured, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const tx = db.transaction(() => {
      for (const p of seedPackages) {
        insertPkg.run(
          p.id,
          p.slug,
          p.title,
          p.duration,
          p.price,
          p.original_price,
          p.category,
          p.summary,
          JSON.stringify(p.inclusions),
          p.image_url,
          p.available,
          p.featured,
          p.sort_order
        );
      }
    });
    tx();
  }

  const bannersCount = db.prepare('SELECT COUNT(*) as c FROM banners').get() as { c: number };
  if (bannersCount.c === 0) {
    db.prepare(`
      INSERT INTO banners (id, title, subtitle, cta_text, cta_target, media_type, media_url, active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)
    `).run(
      'banner-hero-main',
      'Where the Sacred Ganga Meets Himalayan Adventure',
      'Curated Rishikesh river rafting, 83m bungee jumping, boutique riverside camps, two-wheeler rentals, and Char Dham Yatra—hosted directly from Laxman Jhula.',
      'Book Your Experience',
      '/river-rafting',
      'image',
      IMG_HERO
    );
  }

  const galleryCount = db.prepare('SELECT COUNT(*) as c FROM gallery').get() as { c: number };
  if (galleryCount.c === 0) {
    const seedGallery = [
      { id: 'gal-1', title: 'Golden Sunrise Over Laxman Jhula', category: 'Rishikesh', media_type: 'image', media_url: IMG_HERO, caption: 'Morning mist lifting above the emerald Ganga valley in Rishikesh.', featured: 1 },
      { id: 'gal-2', title: 'Shivpuri 16 KM Grade III Rapids', category: 'Adventure', media_type: 'image', media_url: IMG_RAFTING, caption: 'Our IRF-certified team guiding guests through Roller Coaster rapid.', featured: 1 },
      { id: 'gal-3', title: 'Mohan Chatti Valley Bungee Deck', category: 'Adventure', media_type: 'image', media_url: IMG_BUNGEE, caption: 'High-altitude Himalayan leap over the forested river canyon.', featured: 1 },
      { id: 'gal-4', title: 'Twilight Riverside Glamping Camp', category: 'Camping', media_type: 'image', media_url: IMG_CAMPING, caption: 'Warm lanterns and riverside bonfire under starlit Himalayan skies.', featured: 1 },
      { id: 'gal-5', title: 'Kedarnath Dawn — Char Dham Yatra', category: 'Pilgrimage', media_type: 'image', media_url: IMG_CHARDHAM, caption: 'First golden sunlight illuminating the sacred Himalayan shrine.', featured: 1 },
      { id: 'gal-6', title: 'Sacred Evening Ganga Aarti', category: 'Spiritual', media_type: 'image', media_url: IMG_AARTI, caption: 'Brass oil lamps and floating marigold diyas along the holy ghats.', featured: 1 },
    ];
    const insertGal = db.prepare(`
      INSERT INTO gallery (id, title, category, media_type, media_url, caption, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const tx = db.transaction(() => {
      for (const g of seedGallery) {
        insertGal.run(g.id, g.title, g.category, g.media_type, g.media_url, g.caption, g.featured);
      }
    });
    tx();
  }

  const testimonialsCount = db.prepare('SELECT COUNT(*) as c FROM testimonials').get() as { c: number };
  if (testimonialsCount.c === 0) {
    const seedTestimonials = [
      {
        id: 'test-1',
        author_name: 'Ananya Verma',
        author_city: 'New Delhi',
        trip_taken: '16 KM River Rafting & Riverside Camp',
        rating: 5,
        quote: 'Booked two days before arriving in Rishikesh and received instant confirmation on WhatsApp. The river guides were calm, thorough with safety briefings, and the Shivpuri camp dinner by the bonfire was unforgettable.',
      },
      {
        id: 'test-2',
        author_name: 'Rajeshwar Kulkarni',
        author_city: 'Pune',
        trip_taken: '10-Day Char Dham Family Yatra',
        rating: 5,
        quote: 'Travelling with elderly parents for Char Dham felt effortless because Prem Sagar ji checked in personally every evening. Clean hotels, skilled hill driver, and zero surprise costs.',
      },
      {
        id: 'test-3',
        author_name: 'Kabir Malhotra',
        author_city: 'Chandigarh',
        trip_taken: 'Bungee Jumping & Royal Enfield Rental',
        rating: 5,
        quote: 'Picked up a spotless Himalayan 450 right near Laxman Jhula and had our Mohan Chatti bungee slot pre-reserved so we skipped the morning queue completely.',
      },
    ];
    const insertTest = db.prepare(`
      INSERT INTO testimonials (id, author_name, author_city, trip_taken, rating, quote, featured)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    const tx = db.transaction(() => {
      for (const t of seedTestimonials) {
        insertTest.run(t.id, t.author_name, t.author_city, t.trip_taken, t.rating, t.quote);
      }
    });
    tx();
  }
}

seedDatabase();

function parseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function getAllServices(): ServiceItem[] {
  const rows = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, name ASC').all() as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    category: String(r.category) as ServiceItem['category'],
    name: String(r.name),
    subtitle: String(r.subtitle || ''),
    description: String(r.description || ''),
    price: Number(r.price || 0),
    price_unit: String(r.price_unit || 'per person'),
    duration: String(r.duration || ''),
    location: String(r.location || ''),
    highlights: parseJsonArray(String(r.highlights_json || '[]')),
    inclusions: parseJsonArray(String(r.inclusions_json || '[]')),
    image_url: String(r.image_url || IMG_HERO),
    available: Boolean(r.available),
    featured: Boolean(r.featured),
    sort_order: Number(r.sort_order || 0),
    updated_at: String(r.updated_at || ''),
  }));
}

export function getAllPackages(): TravelPackage[] {
  const rows = db.prepare('SELECT * FROM packages ORDER BY sort_order ASC, title ASC').all() as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    duration: String(r.duration || ''),
    price: Number(r.price || 0),
    original_price: r.original_price != null ? Number(r.original_price) : null,
    category: String(r.category || ''),
    summary: String(r.summary || ''),
    inclusions: parseJsonArray(String(r.inclusions_json || '[]')),
    image_url: String(r.image_url || IMG_HERO),
    available: Boolean(r.available),
    featured: Boolean(r.featured),
    sort_order: Number(r.sort_order || 0),
    updated_at: String(r.updated_at || ''),
  }));
}

export function getAllGallery(): GalleryItem[] {
  const rows = db.prepare('SELECT * FROM gallery ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: String(r.category || 'Adventure'),
    media_type: r.media_type === 'video' ? 'video' : 'image',
    media_url: String(r.media_url),
    r2_key: String(r.r2_key || ''),
    caption: String(r.caption || ''),
    featured: Boolean(r.featured),
    created_at: String(r.created_at || ''),
  }));
}

export function getAllBanners(onlyActive = false): BannerItem[] {
  const sql = onlyActive
    ? 'SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC'
    : 'SELECT * FROM banners ORDER BY sort_order ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    subtitle: String(r.subtitle || ''),
    cta_text: String(r.cta_text || 'Book Now'),
    cta_target: String(r.cta_target || '/river-rafting'),
    media_type: r.media_type === 'video' ? 'video' : 'image',
    media_url: String(r.media_url),
    r2_key: String(r.r2_key || ''),
    active: Boolean(r.active),
    sort_order: Number(r.sort_order || 0),
    updated_at: String(r.updated_at || ''),
  }));
}

export function getAllTestimonials(onlyFeatured = false): TestimonialItem[] {
  const sql = onlyFeatured
    ? 'SELECT * FROM testimonials WHERE featured = 1 ORDER BY created_at DESC'
    : 'SELECT * FROM testimonials ORDER BY created_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    author_name: String(r.author_name),
    author_city: String(r.author_city || ''),
    trip_taken: String(r.trip_taken || ''),
    rating: Number(r.rating || 5),
    quote: String(r.quote || ''),
    featured: Boolean(r.featured),
    created_at: String(r.created_at || ''),
  }));
}

export function getSettings(): SiteSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
  const merged: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    merged[row.key] = row.value;
  }
  return merged as unknown as SiteSettings;
}

export function logAudit(
  adminEmail: string,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): void {
  db.prepare(
    `INSERT INTO admin_audit_logs (id, admin_email, action, entity_type, entity_id, details)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(crypto.randomUUID(), adminEmail, action, entityType, entityId, details);
}

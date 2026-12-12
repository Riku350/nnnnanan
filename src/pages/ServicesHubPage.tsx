import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import type { ServiceCategory, ServiceItem } from '../types/domain';

interface ServicesHubPageProps {
  services: ServiceItem[];
  onNavigate: (path: string) => void;
  onOpenBooking: (slug: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Services' },
  { id: 'adventure', label: 'Adventures' },
  { id: 'stay', label: 'Camping & Hotels' },
  { id: 'rental', label: 'Bike & Scooty' },
  { id: 'pilgrimage', label: 'Yatra & Aarti' },
  { id: 'transport', label: 'Taxi' },
  { id: 'guide', label: 'Tour Guide' },
];

export const ServicesHubPage: React.FC<ServicesHubPageProps> = ({
  services,
  onNavigate,
  onOpenBooking,
}) => {
  const [filter, setFilter] = useState<'all' | ServiceCategory>('all');
  const filtered = filter === 'all' ? services : services.filter((s) => s.category === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
          Complete Rishikesh Directory
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#0D241B] sm:text-5xl">
          All Travel & Adventure Services
        </h1>
        <p className="mt-3 text-base text-[#4C6158]">
          Select any service below to view full itinerary highlights, transparent local rates, and reserve in seconds.
        </p>
      </div>

      {/* Functional Segmented Filter Controls */}
      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilter(cat.id)}
            className={`min-h-[42px] rounded-xl px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === cat.id
                ? 'bg-[#0D241B] text-[#FAF9F6]'
                : 'bg-white border border-[#0D241B]/12 text-[#4C6158] hover:text-[#0D241B]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((service, idx) => (
          <motion.article
            key={service.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[#0D241B]/10 bg-white hover:border-[#C8A45D]/60 transition-colors"
          >
            <button
              type="button"
              onClick={() => onNavigate(`/${service.slug}`)}
              className="relative block h-52 w-full overflow-hidden text-left cursor-pointer"
            >
              <MediaImage
                src={service.image_url}
                alt={service.name}
                className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between text-xs text-[#4C6158]">
                <span className="capitalize text-[#9E7C3B] font-medium">{service.category}</span>
                <span>{service.available ? 'Available' : 'Closed'}</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[#0D241B]">
                {service.name}
              </h2>
              <p className="mt-1.5 line-clamp-2 text-sm text-[#4C6158]">{service.subtitle}</p>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#0D241B] tabular-nums">
                  ₹{service.price.toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-[#4C6158]">{service.price_unit}</span>
              </div>

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#0D241B]/8 pt-4 mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate(`/${service.slug}`)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#4C6158] hover:text-[#0D241B] cursor-pointer"
                >
                  <span>Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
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
    </div>
  );
};

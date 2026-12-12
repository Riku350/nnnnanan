import React from 'react';
import { motion } from 'motion/react';
import { Check, Clock } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import type { TravelPackage } from '../types/domain';

interface PackagesPageProps {
  packages: TravelPackage[];
  onOpenBooking: (slug: string) => void;
}

export const PackagesPage: React.FC<PackagesPageProps> = ({ packages, onOpenBooking }) => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
          Curated Combo & Pilgrimage Deals
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#0D241B] sm:text-5xl">
          Rishikesh & Char Dham Travel Packages
        </h1>
        <p className="mt-3 text-base text-[#4C6158]">
          Save more by bundling rafting, bungee jumping, riverside glamping, or booking a stress-free family Char Dham Yatra.
        </p>
      </div>

      {packages.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#0D241B]/10 bg-white p-12 text-center">
          <p className="text-sm text-[#4C6158]">No travel packages are currently listed.</p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {packages.map((pkg, idx) => (
            <motion.article
              key={pkg.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.05 }}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#0D241B]/10 bg-white"
            >
              <div className="relative h-64">
                <MediaImage src={pkg.image_url} alt={pkg.title} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081812]/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-white">
                  <span className="text-xs font-medium text-[#DFC07F]">{pkg.category}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs">
                    <Clock className="h-3.5 w-3.5 text-[#DFC07F]" />
                    {pkg.duration}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-6 sm:p-7">
                <h2 className="font-display text-2xl font-semibold text-[#0D241B] sm:text-3xl">
                  {pkg.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4C6158]">{pkg.summary}</p>

                <ul className="mt-5 space-y-2 border-t border-[#0D241B]/8 pt-5 text-sm text-[#10241C]">
                  {pkg.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9E7C3B]" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex items-center justify-between gap-4 border-t border-[#0D241B]/10 pt-5 mt-6">
                  <div>
                    {pkg.original_price && pkg.original_price > pkg.price && (
                      <span className="block font-mono text-xs text-[#4C6158] line-through tabular-nums">
                        ₹{pkg.original_price.toLocaleString('en-IN')}
                      </span>
                    )}
                    <span className="font-mono text-2xl font-bold text-[#0D241B] tabular-nums">
                      ₹{pkg.price.toLocaleString('en-IN')}
                    </span>
                    <span className="ml-1 text-xs text-[#4C6158]">per person</span>
                  </div>
                  <button
                    type="button"
                    disabled={!pkg.available}
                    onClick={() => onOpenBooking(pkg.slug)}
                    className="min-h-[46px] rounded-xl bg-[#0D241B] px-5 py-2.5 text-sm font-semibold text-[#FAF9F6] hover:bg-[#143327] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {pkg.available ? 'Reserve Package' : 'Sold Out'}
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Play, X } from 'lucide-react';
import { MediaImage } from '../components/MediaImage';
import type { GalleryItem } from '../types/domain';

interface GalleryPageProps {
  gallery: GalleryItem[];
}

export const GalleryPage: React.FC<GalleryPageProps> = ({ gallery }) => {
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const filtered = gallery.filter((item) =>
    mediaFilter === 'all' ? true : item.media_type === mediaFilter
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wider text-[#9E7C3B]">
            Moments From the Ganga & Himalayas
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#0D241B] sm:text-5xl">
            Photo & Video Gallery
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'image', 'video'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMediaFilter(tab)}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                mediaFilter === tab
                  ? 'bg-[#0D241B] text-[#FAF9F6]'
                  : 'border border-[#0D241B]/12 bg-white text-[#4C6158] hover:text-[#0D241B]'
              }`}
            >
              {tab === 'all' ? 'All Media' : tab === 'image' ? 'Photos' : 'Videos'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#0D241B]/10 bg-white p-12 text-center">
          <p className="text-sm text-[#4C6158]">
            No {mediaFilter === 'video' ? 'videos' : 'media items'} uploaded yet. Check back soon!
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <motion.button
              key={item.id}
              type="button"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
              onClick={() => setSelected(item)}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#0D241B]/10 bg-white text-left cursor-pointer"
            >
              <div className="relative h-64 w-full overflow-hidden bg-[#0D241B]">
                {item.media_type === 'video' ? (
                  <>
                    <video
                      src={item.media_url}
                      muted
                      playsInline
                      className="h-full w-full object-cover opacity-85"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C8A45D] text-[#0D241B] shadow-lg">
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      </span>
                    </div>
                  </>
                ) : (
                  <MediaImage
                    src={item.media_url}
                    alt={item.title}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                )}
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-[#9E7C3B]">
                  {item.category} · {item.media_type === 'video' ? 'Video' : 'Photo'}
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[#0D241B]">
                  {item.title}
                </h2>
                {item.caption && (
                  <p className="mt-1 line-clamp-2 text-xs text-[#4C6158]">{item.caption}</p>
                )}
              </div>
            </motion.button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#081812]/90 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-[#C8A45D]/30 bg-[#0D241B] text-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close lightbox"
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="max-h-[70vh] overflow-hidden bg-black">
                {selected.media_type === 'video' ? (
                  <video
                    src={selected.media_url}
                    controls
                    autoPlay
                    className="mx-auto max-h-[70vh] w-full object-contain"
                  />
                ) : (
                  <img
                    src={selected.media_url}
                    alt={selected.title}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[70vh] w-full object-contain"
                  />
                )}
              </div>
              <div className="p-5 sm:p-6">
                <p className="text-xs font-medium text-[#DFC07F]">{selected.category}</p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-white">
                  {selected.title}
                </h3>
                {selected.caption && (
                  <p className="mt-1.5 text-sm text-[#FAF9F6]/80">{selected.caption}</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

import React, { useState } from 'react';
import { Mountain } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export const MediaImage: React.FC<MediaImageProps> = ({
  src,
  alt,
  className = '',
  priority = false,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#0D241B] via-[#143327] to-[#1D4635] text-[#DFC07F] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Mountain className="h-9 w-9 opacity-75" />
        <span className="mt-2 px-4 text-center font-display text-sm tracking-wide text-[#FAF9F6]/85">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#ECEAE3] ${className}`}>
      {!loaded && <div className="skeleton-shimmer absolute inset-0" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};

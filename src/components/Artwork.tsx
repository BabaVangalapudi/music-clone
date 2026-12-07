import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  iconSize?: number;
}

const ROUNDED_MAP = {
  sm: 'rounded',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  full: 'rounded-full',
};

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  className = 'w-full aspect-square',
  rounded = 'lg',
  iconSize = 24,
}) => {
  const [failed, setFailed] = useState(false);

  const showFallback = !src || failed;

  return (
    <div
      className={`relative overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 ${ROUNDED_MAP[rounded]} ${className}`}
    >
      {showFallback ? (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-200 via-neutral-100 to-neutral-300 dark:from-[#26262B] dark:via-[#1E1E22] dark:to-[#17171A] text-neutral-400 dark:text-neutral-500">
          <Disc3 size={iconSize} strokeWidth={1.6} aria-hidden="true" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
};

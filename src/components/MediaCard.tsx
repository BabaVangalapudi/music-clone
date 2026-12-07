import React from 'react';
import { Play } from 'lucide-react';
import { Artwork } from './Artwork';

interface MediaCardProps {
  title: string;
  subtitle: string;
  image?: string;
  meta?: string;
  onClick: () => void;
  onQuickPlay?: (e: React.MouseEvent) => void;
  roundedArtwork?: 'lg' | 'xl' | 'full';
}

export const MediaCard: React.FC<MediaCardProps> = ({
  title,
  subtitle,
  image,
  meta,
  onClick,
  onQuickPlay,
  roundedArtwork = 'lg',
}) => {
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FA243C] rounded-xl"
    >
      <div className="relative overflow-hidden rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
        <Artwork
          src={image}
          alt={title}
          className="w-full aspect-square transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          rounded={roundedArtwork}
          iconSize={34}
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200" />
        {onQuickPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickPlay(e);
            }}
            aria-label={`Play ${title}`}
            className="absolute right-2.5 bottom-2.5 w-10 h-10 rounded-full bg-white/92 dark:bg-[#1C1C1F]/92 text-[#FA243C] dark:text-[#FA2D48] flex items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 transition-all duration-150 hover:scale-105"
          >
            <Play size={18} className="fill-current ml-0.5" />
          </button>
        )}
      </div>

      <div className="mt-2.5 px-0.5 min-w-0">
        <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate leading-snug">
          {title}
        </h3>
        <p className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate mt-0.5">
          {subtitle}
        </p>
        {meta && (
          <p className="text-[11px] text-[#86868B] dark:text-[#787880] truncate mt-0.5 tabular-nums">
            {meta}
          </p>
        )}
      </div>
    </div>
  );
};

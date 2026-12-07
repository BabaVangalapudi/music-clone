import React from 'react';
import {
  CheckCircle2,
  Download,
  Heart,
  ListPlus,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Song } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { formatDuration } from '../utils/format';
import { Artwork } from './Artwork';

interface TrackRowProps {
  song: Song;
  index: number;
  trackList: Song[];
  showAlbum?: boolean;
  onSelectAlbum?: (albumId: string) => void;
  onSelectArtist?: (artistId: string) => void;
  onRemoveFromPlaylist?: (songId: string) => void;
  offlineOnlyBadge?: boolean;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  song,
  index,
  trackList,
  showAlbum = true,
  onSelectAlbum,
  onSelectArtist,
  onRemoveFromPlaylist,
}) => {
  const {
    currentSong,
    isPlaying,
    playSong,
    togglePlay,
    isLiked,
    toggleLike,
    offlineSongIds,
    downloadingProgress,
    downloadSong,
    deleteOfflineSong,
    openPlaylistPicker,
    addToQueueNext,
  } = useMusic();

  const isActive = currentSong?.id === song.id;
  const liked = isLiked(song.id);
  const isOfflineSaved = offlineSongIds.has(song.id);
  const dlPercent = downloadingProgress[song.id];
  const isDownloading = dlPercent !== undefined;

  const handleRowPlay = () => {
    if (isActive) {
      togglePlay();
    } else {
      playSong(song, trackList, index);
    }
  };

  const firstArtist = song.primaryArtists?.[0];

  return (
    <div
      className={`group grid items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-150 ${
        showAlbum
          ? 'grid-cols-[28px_minmax(0,1fr)_auto] md:grid-cols-[32px_minmax(0,1.4fr)_minmax(0,0.85fr)_auto]'
          : 'grid-cols-[28px_minmax(0,1fr)_auto]'
      } ${
        isActive
          ? 'bg-black/[0.045] dark:bg-white/[0.07]'
          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.045]'
      }`}
    >
      {/* Track index / Play toggle */}
      <button
        type="button"
        onClick={handleRowPlay}
        aria-label={isActive && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
        className="w-7 h-7 flex items-center justify-center rounded-md text-xs font-mono-tabular text-[#6E6E73] dark:text-[#98989D] hover:text-[#FA243C] dark:hover:text-[#FA2D48] focus-visible:outline-2 focus-visible:outline-[#FA243C]"
      >
        {isActive && isPlaying ? (
          <Pause size={14} className="text-[#FA243C] dark:text-[#FA2D48] fill-current" />
        ) : (
          <>
            <span className={`group-hover:hidden ${isActive ? 'text-[#FA243C] dark:text-[#FA2D48] font-medium' : ''}`}>
              {index + 1}
            </span>
            <Play
              size={14}
              className="hidden group-hover:block text-[#FA243C] dark:text-[#FA2D48] fill-current ml-0.5"
            />
          </>
        )}
      </button>

      {/* Artwork + Title + Artist */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={handleRowPlay}
          className="relative shrink-0 focus-visible:outline-2 focus-visible:outline-[#FA243C] rounded-md"
          aria-label={`Play ${song.title}`}
        >
          <Artwork src={song.image} alt={song.title} className="w-10 h-10" rounded="md" iconSize={16} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={handleRowPlay}
              className={`text-sm font-medium truncate text-left transition-colors ${
                isActive
                  ? 'text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
              }`}
            >
              {song.title}
            </button>
            {song.explicit && (
              <span
                title="Explicit"
                className="text-[10px] font-semibold leading-none px-1 py-0.5 rounded bg-black/8 dark:bg-white/12 text-[#6E6E73] dark:text-[#98989D] shrink-0"
              >
                E
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#6E6E73] dark:text-[#98989D] truncate mt-0.5">
            {firstArtist?.id && onSelectArtist ? (
              <button
                type="button"
                onClick={() => onSelectArtist(firstArtist.id)}
                className="truncate hover:underline hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors text-left"
              >
                {song.artists}
              </button>
            ) : (
              <span className="truncate">{song.artists}</span>
            )}
            {isOfflineSaved && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#16A34A] dark:text-emerald-400 shrink-0">Saved offline</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Album column */}
      {showAlbum && (
        <div className="hidden md:block min-w-0">
          {song.albumId && onSelectAlbum ? (
            <button
              type="button"
              onClick={() => onSelectAlbum(song.albumId)}
              className="text-xs text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:underline truncate max-w-full text-left transition-colors"
            >
              {song.album}
            </button>
          ) : (
            <span className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate block">
              {song.album}
            </span>
          )}
        </div>
      )}

      {/* Right Action Cluster & Duration */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => toggleLike(song)}
          aria-label={liked ? `Remove ${song.title} from Liked Songs` : `Like ${song.title}`}
          title={liked ? 'Liked' : 'Add to Liked Songs'}
          className={`p-1.5 rounded-md transition-colors ${
            liked
              ? 'text-[#FA243C] dark:text-[#FA2D48]'
              : 'text-[#6E6E73] dark:text-[#98989D] opacity-60 group-hover:opacity-100 hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
          }`}
        >
          <Heart size={15} className={liked ? 'fill-current' : ''} />
        </button>

        <button
          type="button"
          onClick={() => addToQueueNext(song)}
          aria-label={`Play ${song.title} next`}
          title="Play Next"
          className="hidden sm:inline-flex p-1.5 rounded-md text-[#6E6E73] dark:text-[#98989D] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-all"
        >
          <ListPlus size={15} />
        </button>

        <button
          type="button"
          onClick={() => openPlaylistPicker(song)}
          aria-label={`Add ${song.title} to playlist`}
          title="Add to Playlist"
          className="p-1.5 rounded-md text-[#6E6E73] dark:text-[#98989D] opacity-60 group-hover:opacity-100 hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
        >
          <Plus size={15} />
        </button>

        {/* Offline Download toggle */}
        <button
          type="button"
          onClick={() => (isOfflineSaved ? deleteOfflineSong(song.id) : downloadSong(song))}
          disabled={isDownloading}
          aria-label={isOfflineSaved ? `Remove ${song.title} from offline downloads` : `Download ${song.title} for offline playback`}
          title={
            isDownloading
              ? `Downloading ${dlPercent}%`
              : isOfflineSaved
                ? 'Saved offline — click to remove'
                : 'Download for offline playback'
          }
          className={`p-1.5 rounded-md transition-colors ${
            isOfflineSaved
              ? 'text-[#16A34A] dark:text-emerald-400 hover:text-red-500 dark:hover:text-red-400'
              : 'text-[#6E6E73] dark:text-[#98989D] opacity-60 group-hover:opacity-100 hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
          }`}
        >
          {isDownloading ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#FA243C] dark:text-[#FA2D48]">
              <Loader2 size={14} className="animate-spin" />
              <span>{dlPercent}%</span>
            </span>
          ) : isOfflineSaved ? (
            <CheckCircle2 size={15} />
          ) : (
            <Download size={15} />
          )}
        </button>

        {onRemoveFromPlaylist && (
          <button
            type="button"
            onClick={() => onRemoveFromPlaylist(song.id)}
            aria-label={`Remove ${song.title} from playlist`}
            title="Remove from Playlist"
            className="p-1.5 rounded-md text-[#6E6E73] dark:text-[#98989D] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-red-600 dark:hover:text-red-400 transition-all"
          >
            <Trash2 size={14} />
          </button>
        )}

        <span className="w-11 text-right text-xs font-mono-tabular text-[#6E6E73] dark:text-[#98989D] shrink-0">
          {formatDuration(song.duration)}
        </span>
      </div>
    </div>
  );
};

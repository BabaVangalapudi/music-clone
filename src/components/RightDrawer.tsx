import React, { useEffect, useState } from 'react';
import { ListMusic, Loader2, Mic2, Play, Trash2, X } from 'lucide-react';
import type { LyricsResponse } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { fetchLyrics } from '../services/api';
import { Artwork } from './Artwork';
import { formatDuration } from '../utils/format';

export type DrawerTab = 'queue' | 'lyrics';

interface RightDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
}

export const RightDrawer: React.FC<RightDrawerProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
}) => {
  const {
    currentSong,
    queue,
    queueIndex,
    playSong,
    removeFromQueue,
    clearQueue,
  } = useMusic();

  const [lyrics, setLyrics] = useState<LyricsResponse | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);

  useEffect(() => {
    if (!open || activeTab !== 'lyrics' || !currentSong) return;
    let cancelled = false;
    setLyricsLoading(true);
    setLyrics(null);

    fetchLyrics(currentSong.id)
      .then((res) => {
        if (!cancelled) setLyrics(res);
      })
      .catch(() => {
        if (!cancelled) {
          setLyrics({
            songId: currentSong.id,
            available: false,
            lines: [],
            copyright: '',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLyricsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeTab, currentSong]);

  if (!open) return null;

  const upcoming = queue.slice(queueIndex + 1);

  return (
    <aside
      aria-label="Queue and Lyrics"
      className="fixed inset-y-0 right-0 z-40 w-80 max-w-[90vw] bg-[#F5F5F7]/96 dark:bg-[#1C1C1F]/96 backdrop-blur-xl border-l border-black/8 dark:border-white/8 flex flex-col pb-20 shadow-2xl xl:shadow-none"
    >
      {/* Header Tabs */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-black/8 dark:border-white/8 shrink-0">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => onTabChange('queue')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'queue'
                ? 'bg-white dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <ListMusic size={13} />
            Up Next
          </button>
          <button
            type="button"
            onClick={() => onTabChange('lyrics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'lyrics'
                ? 'bg-white dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Mic2 size={13} />
            Lyrics
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-1.5 rounded-lg text-[#6E6E73] dark:text-[#98989D] hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'queue' ? (
          <div className="space-y-6">
            {currentSong ? (
              <div>
                <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#98989D] mb-2">
                  Now Playing
                </p>
                <div className="flex items-center gap-3 p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
                  <Artwork
                    src={currentSong.image}
                    alt={currentSong.title}
                    className="w-11 h-11"
                    rounded="md"
                    iconSize={18}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#FA243C] dark:text-[#FA2D48] truncate">
                      {currentSong.title}
                    </p>
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate">
                      {currentSong.artists}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#6E6E73] dark:text-[#98989D] py-10 text-center">
                Nothing playing yet.
              </p>
            )}

            {upcoming.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#98989D]">
                    Playing Next ({upcoming.length})
                  </p>
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="text-xs font-medium text-[#FA243C] dark:text-[#FA2D48] hover:underline"
                  >
                    Clear
                  </button>
                </div>

                <div className="space-y-1">
                  {upcoming.map((song, offset) => {
                    const actualIdx = queueIndex + 1 + offset;
                    return (
                      <div
                        key={`${song.id}-${actualIdx}`}
                        className="group flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/6 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => playSong(song, queue, actualIdx)}
                          className="relative shrink-0"
                          aria-label={`Play ${song.title}`}
                        >
                          <Artwork
                            src={song.image}
                            alt={song.title}
                            className="w-9 h-9"
                            rounded="md"
                            iconSize={14}
                          />
                          <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 rounded-md flex items-center justify-center text-white transition-opacity">
                            <Play size={12} className="fill-current" />
                          </span>
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                            {song.title}
                          </p>
                          <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                            {song.artists}
                          </p>
                        </div>
                        <span className="text-[11px] font-mono-tabular text-[#86868B] group-hover:hidden">
                          {formatDuration(song.duration)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(actualIdx)}
                          aria-label={`Remove ${song.title} from queue`}
                          className="hidden group-hover:inline-flex p-1 text-[#6E6E73] hover:text-red-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {!currentSong ? (
              <p className="text-sm text-[#6E6E73] dark:text-[#98989D] py-10 text-center">
                Play a song to view its lyrics.
              </p>
            ) : lyricsLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#6E6E73] dark:text-[#98989D]">
                <Loader2 size={16} className="animate-spin text-[#FA243C]" />
                <span>Fetching lyrics...</span>
              </div>
            ) : lyrics?.available ? (
              <div className="space-y-3">
                <div className="pb-3 border-b border-black/8 dark:border-white/8">
                  <p className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {currentSong.title}
                  </p>
                  <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                    {currentSong.artists}
                  </p>
                </div>
                <div className="space-y-2.5 text-[15px] leading-relaxed font-medium text-[#1D1D1F] dark:text-[#E5E5EA]">
                  {lyrics.lines.map((line, i) => (
                    <p key={i} className={line.trim() === '' ? 'h-2' : ''}>
                      {line}
                    </p>
                  ))}
                </div>
                {lyrics.copyright && (
                  <p className="pt-4 text-[11px] text-[#86868B] dark:text-[#787880] border-t border-black/6 dark:border-white/6">
                    {lyrics.copyright}
                  </p>
                )}
              </div>
            ) : (
              <div className="py-12 text-center">
                <Mic2 size={28} className="mx-auto text-[#86868B] mb-2" strokeWidth={1.6} />
                <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Lyrics unavailable
                </p>
                <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-1">
                  JioSaavn doesn&apos;t have synced lyrics published for this track yet.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Mic2,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LyricsResponse } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { fetchLyrics } from '../services/api';
import { Artwork } from './Artwork';
import { formatDuration } from '../utils/format';
import type { DrawerTab } from './RightDrawer';

interface PlayerBarProps {
  drawerOpen: boolean;
  drawerTab: DrawerTab;
  onToggleDrawer: (tab: DrawerTab) => void;
  onOpenAlbum: (albumId: string) => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  drawerOpen,
  drawerTab,
  onToggleDrawer,
  onOpenAlbum,
}) => {
  const {
    currentSong,
    isPlaying,
    isBuffering,
    isPlayingOffline,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    quality,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    isLiked,
    toggleLike,
    offlineSongIds,
    downloadingProgress,
    downloadSong,
    openPlaylistPicker,
  } = useMusic();

  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fsShowLyrics, setFsShowLyrics] = useState(false);
  const [fsLyrics, setFsLyrics] = useState<LyricsResponse | null>(null);
  const [fsLyricsLoading, setFsLyricsLoading] = useState(false);

  useEffect(() => {
    if (!fullscreenOpen || !fsShowLyrics || !currentSong) return;
    let cancelled = false;
    setFsLyricsLoading(true);
    fetchLyrics(currentSong.id)
      .then((res) => {
        if (!cancelled) setFsLyrics(res);
      })
      .catch(() => {
        if (!cancelled) {
          setFsLyrics({ songId: currentSong.id, available: false, lines: [], copyright: '' });
        }
      })
      .finally(() => {
        if (!cancelled) setFsLyricsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fullscreenOpen, fsShowLyrics, currentSong]);

  if (!currentSong) {
    return null;
  }

  const liked = isLiked(currentSong.id);
  const isOfflineSaved = offlineSongIds.has(currentSong.id);
  const dlPct = downloadingProgress[currentSong.id];
  const isDownloading = dlPct !== undefined;
  const effectiveDuration = duration > 0 ? duration : currentSong.duration || 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  const sliderBackground = `linear-gradient(to right, #FA243C 0%, #FA243C ${progressPct}%, rgba(142,142,147,0.3) ${progressPct}%, rgba(142,142,147,0.3) 100%)`;
  const volPct = (isMuted ? 0 : volume) * 100;
  const volumeBackground = `linear-gradient(to right, #FA243C 0%, #FA243C ${volPct}%, rgba(142,142,147,0.3) ${volPct}%, rgba(142,142,147,0.3) 100%)`;

  return (
    <>
      {/* Persistent Bottom Apple Music Bar */}
      <footer
        aria-label="Audio playback controls"
        className="fixed bottom-0 inset-x-0 z-40 h-16 md:h-[76px] bg-white/92 dark:bg-[#1C1C1F]/92 backdrop-blur-xl border-t border-black/10 dark:border-white/10 px-3 sm:px-5 flex items-center justify-between gap-3"
      >
        {/* Mobile thin top progress bar */}
        <div className="md:hidden absolute top-0 inset-x-0 h-[2px] bg-black/10 dark:bg-white/10">
          <div
            className="h-full bg-[#FA243C] dark:bg-[#FA2D48] transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Left: Current Track Info */}
        <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none md:w-[30%] max-w-xs">
          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            aria-label="Open full-screen Now Playing view"
            className="relative group shrink-0 rounded-lg overflow-hidden focus-visible:outline-2 focus-visible:outline-[#FA243C]"
          >
            <Artwork
              src={currentSong.image}
              alt={currentSong.title}
              className="w-11 h-11 md:w-12 md:h-12"
              rounded="md"
              iconSize={18}
            />
            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
              <Maximize2 size={14} />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate block text-left w-full hover:underline"
            >
              {currentSong.title}
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#6E6E73] dark:text-[#98989D] truncate">
              <span className="truncate">{currentSong.artists}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline shrink-0 font-mono-tabular text-[11px]">
                {isPlayingOffline ? 'Offline' : `${quality} kbps`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleLike(currentSong)}
            aria-label={liked ? 'Unlike current track' : 'Like current track'}
            className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors shrink-0 ${
              liked
                ? 'text-[#FA243C] dark:text-[#FA2D48]'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Heart size={16} className={liked ? 'fill-current' : ''} />
          </button>
        </div>

        {/* Center: Transport & Scrub Bar */}
        <div className="flex flex-col items-center justify-center md:flex-1 md:max-w-xl">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              title="Shuffle"
              className={`hidden md:inline-flex p-1.5 rounded-md transition-colors ${
                isShuffled
                  ? 'text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <Shuffle size={15} />
            </button>

            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous track"
              className="p-1.5 text-[#1D1D1F] dark:text-[#F5F5F7] hover:opacity-75 transition-opacity"
            >
              <SkipBack size={19} className="fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#141416] flex items-center justify-center hover:scale-105 transition-transform shadow-sm"
            >
              {isBuffering ? (
                <Loader2 size={17} className="animate-spin" />
              ) : isPlaying ? (
                <Pause size={17} className="fill-current" />
              ) : (
                <Play size={17} className="fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className="p-1.5 text-[#1D1D1F] dark:text-[#F5F5F7] hover:opacity-75 transition-opacity"
            >
              <SkipForward size={19} className="fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              title={`Repeat: ${repeatMode}`}
              className={`hidden md:inline-flex p-1.5 rounded-md transition-colors ${
                repeatMode !== 'off'
                  ? 'text-[#FA243C] dark:text-[#FA2D48]'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
            </button>
          </div>

          {/* Desktop Scrub Bar */}
          <div className="hidden md:flex items-center gap-2.5 w-full mt-1">
            <span className="text-[11px] font-mono-tabular text-[#6E6E73] dark:text-[#98989D] w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.5}
              value={Math.min(currentTime, effectiveDuration)}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Seek track position"
              className="cadence-slider flex-1 h-1 rounded-full"
              style={{ background: sliderBackground }}
            />
            <span className="text-[11px] font-mono-tabular text-[#6E6E73] dark:text-[#98989D] w-9">
              {formatDuration(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: Utilities & Volume */}
        <div className="hidden md:flex items-center justify-end gap-1.5 w-[30%] max-w-xs">
          <button
            type="button"
            onClick={() => openPlaylistPicker(currentSong)}
            aria-label="Add current track to playlist"
            title="Add to Playlist"
            className="p-1.5 rounded-md text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
          >
            <Plus size={16} />
          </button>

          <button
            type="button"
            onClick={() => downloadSong(currentSong)}
            disabled={isDownloading}
            aria-label={isOfflineSaved ? 'Saved offline' : 'Download track offline'}
            title={
              isDownloading
                ? `Downloading ${dlPct}%`
                : isOfflineSaved
                  ? 'Saved offline'
                  : 'Download offline'
            }
            className={`p-1.5 rounded-md transition-colors ${
              isOfflineSaved
                ? 'text-[#16A34A] dark:text-emerald-400'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            {isDownloading ? (
              <Loader2 size={16} className="animate-spin text-[#FA243C]" />
            ) : isOfflineSaved ? (
              <CheckCircle2 size={16} />
            ) : (
              <Download size={16} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleDrawer('lyrics')}
            aria-label="Toggle Lyrics panel"
            title="Lyrics"
            className={`p-1.5 rounded-md transition-colors ${
              drawerOpen && drawerTab === 'lyrics'
                ? 'text-[#FA243C] dark:text-[#FA2D48] bg-black/5 dark:bg-white/10'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Mic2 size={16} />
          </button>

          <button
            type="button"
            onClick={() => onToggleDrawer('queue')}
            aria-label="Toggle Up Next queue"
            title="Up Next"
            className={`p-1.5 rounded-md transition-colors ${
              drawerOpen && drawerTab === 'queue'
                ? 'text-[#FA243C] dark:text-[#FA2D48] bg-black/5 dark:bg-white/10'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <ListMusic size={16} />
          </button>

          <div className="hidden lg:flex items-center gap-1.5 ml-2 w-28">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="p-1 text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
            >
              {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="cadence-slider flex-1 h-1 rounded-full"
              style={{ background: volumeBackground }}
            />
          </div>
        </div>
      </footer>

      {/* Fullscreen Immersive Apple Music Now Playing View */}
      {fullscreenOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Now Playing"
          className="fixed inset-0 z-50 bg-[#121214] text-[#F5F5F7] flex flex-col overflow-hidden"
        >
          {/* Ambient blurred background */}
          {currentSong.image && (
            <img
              src={currentSong.image}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover scale-125 blur-[90px] opacity-35 pointer-events-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/60 to-black/85 pointer-events-none" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between px-6 py-4">
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 hover:text-white transition-colors"
            >
              <ChevronDown size={20} />
              <span>Minimize</span>
            </button>

            <div className="text-xs font-mono-tabular text-white/65">
              {isPlayingOffline ? 'Playing from Offline Vault' : `JioSaavn · ${quality} kbps AAC`}
            </div>

            <button
              type="button"
              onClick={() => setFsShowLyrics((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                fsShowLyrics
                  ? 'bg-white text-[#141416]'
                  : 'bg-white/12 text-white hover:bg-white/20'
              }`}
            >
              <Mic2 size={14} />
              Lyrics
            </button>
          </div>

          {/* Center Stage */}
          <div
            className={`relative z-10 flex-1 overflow-y-auto px-6 pb-8 grid items-center gap-10 max-w-5xl w-full mx-auto ${
              fsShowLyrics ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-lg'
            }`}
          >
            {/* Artwork + Controls Column */}
            <div className="flex flex-col items-center justify-center w-full">
              <Artwork
                src={currentSong.image}
                alt={currentSong.title}
                className="w-64 h-64 sm:w-80 sm:h-80 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                rounded="xl"
                iconSize={64}
              />

              <div className="w-full max-w-sm mt-7">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-bold text-white truncate">
                      {currentSong.title}
                    </h2>
                    <p className="text-sm text-white/70 truncate mt-0.5">{currentSong.artists}</p>
                    {currentSong.album && (
                      <button
                        type="button"
                        onClick={() => {
                          if (currentSong.albumId) {
                            onOpenAlbum(currentSong.albumId);
                            setFullscreenOpen(false);
                          }
                        }}
                        className="text-xs text-white/50 hover:text-white/80 hover:underline mt-0.5 truncate block"
                      >
                        {currentSong.album}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleLike(currentSong)}
                      aria-label={liked ? 'Unlike' : 'Like'}
                      className={`p-2 rounded-full transition-colors ${
                        liked ? 'text-[#FA2D48]' : 'text-white/65 hover:text-white'
                      }`}
                    >
                      <Heart size={20} className={liked ? 'fill-current' : ''} />
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadSong(currentSong)}
                      aria-label="Download offline"
                      className={`p-2 rounded-full transition-colors ${
                        isOfflineSaved ? 'text-emerald-400' : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {isOfflineSaved ? <CheckCircle2 size={20} /> : <Download size={20} />}
                    </button>
                  </div>
                </div>

                {/* Progress */}
                <div className="mt-5">
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.5}
                    value={Math.min(currentTime, effectiveDuration)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    aria-label="Seek"
                    className="cadence-slider w-full h-1 rounded-full"
                    style={{ background: sliderBackground }}
                  />
                  <div className="flex justify-between text-[11px] font-mono-tabular text-white/60 mt-1.5">
                    <span>{formatDuration(currentTime)}</span>
                    <span>-{formatDuration(Math.max(0, effectiveDuration - currentTime))}</span>
                  </div>
                </div>

                {/* Transport */}
                <div className="mt-5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={toggleShuffle}
                    aria-label="Shuffle"
                    className={isShuffled ? 'text-[#FA2D48]' : 'text-white/60 hover:text-white'}
                  >
                    <Shuffle size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={prevTrack}
                    aria-label="Previous"
                    className="text-white hover:opacity-80"
                  >
                    <SkipBack size={28} className="fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-14 h-14 rounded-full bg-white text-[#141416] flex items-center justify-center hover:scale-105 transition-transform shadow-lg"
                  >
                    {isBuffering ? (
                      <Loader2 size={24} className="animate-spin" />
                    ) : isPlaying ? (
                      <Pause size={24} className="fill-current" />
                    ) : (
                      <Play size={24} className="fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={nextTrack}
                    aria-label="Next"
                    className="text-white hover:opacity-80"
                  >
                    <SkipForward size={28} className="fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={cycleRepeat}
                    aria-label="Repeat"
                    className={
                      repeatMode !== 'off' ? 'text-[#FA2D48]' : 'text-white/60 hover:text-white'
                    }
                  >
                    {repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Lyrics Column */}
            {fsShowLyrics && (
              <div className="max-h-[65vh] overflow-y-auto pr-2">
                {fsLyricsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-white/70">
                    <Loader2 size={16} className="animate-spin" />
                    <span>Loading lyrics...</span>
                  </div>
                ) : fsLyrics?.available ? (
                  <div className="space-y-3.5 text-xl sm:text-2xl font-bold leading-snug text-white/90">
                    {fsLyrics.lines.map((line, idx) => (
                      <p key={idx} className={line.trim() === '' ? 'h-3' : ''}>
                        {line}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-base text-white/60">
                    Lyrics are not available for this track.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

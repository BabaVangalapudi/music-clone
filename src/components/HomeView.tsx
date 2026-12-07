import React from 'react';
import { Download, Play, RefreshCw, Shuffle, WifiOff } from 'lucide-react';
import type { AlbumSummary, PlaylistSummary, Song, UserPlaylist } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { fetchAlbumDetail, fetchPlaylistDetail } from '../services/api';
import { Artwork } from './Artwork';
import { MediaCard } from './MediaCard';
import { TrackRow } from './TrackRow';
import { capitalize } from '../utils/format';

interface HomeViewProps {
  onOpenAlbum: (albumId: string) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onOpenUserPlaylist: (playlist: UserPlaylist) => void;
  onOpenArtist: (artistId: string) => void;
  onGoOfflineVault: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenAlbum,
  onOpenPlaylist,
  onOpenUserPlaylist,
  onOpenArtist,
  onGoOfflineVault,
}) => {
  const {
    homeFeed,
    homeLoading,
    homeError,
    refreshHome,
    smartMixes,
    playSong,
    playQueue,
    downloadSong,
    offlineSongIds,
    offlineMode,
    recentSongs,
    notify,
  } = useMusic();

  const handleQuickPlayAlbum = async (album: AlbumSummary) => {
    try {
      const detail = await fetchAlbumDetail(album.id);
      if (detail.songs.length > 0) {
        playQueue(detail.songs, 0);
      }
    } catch {
      notify(`Could not load "${album.title}"`, 'error');
    }
  };

  const handleQuickPlayPlaylist = async (playlist: PlaylistSummary) => {
    try {
      const detail = await fetchPlaylistDetail(playlist.id);
      if (detail.songs.length > 0) {
        playQueue(detail.songs, 0);
      }
    } catch {
      notify(`Could not load "${playlist.title}"`, 'error');
    }
  };

  const featuredSong: Song | undefined = homeFeed?.trendingSongs?.[0];
  const heroSaved = featuredSong ? offlineSongIds.has(featuredSong.id) : false;

  if (homeLoading && !homeFeed) {
    return (
      <div className="space-y-10 pb-12">
        <div className="h-64 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="space-y-2.5">
              <div className="aspect-square rounded-xl bg-black/[0.04] dark:bg-white/[0.05] animate-pulse" />
              <div className="h-3.5 w-3/4 rounded bg-black/[0.04] dark:bg-white/[0.05] animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-black/[0.03] dark:bg-white/[0.04] animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (homeError && !homeFeed) {
    return (
      <div className="py-20 text-center max-w-md mx-auto">
        <WifiOff size={36} className="mx-auto text-[#6E6E73] dark:text-[#98989D] mb-4" />
        <h2 className="text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          Unable to reach catalog
        </h2>
        <p className="text-sm text-[#6E6E73] dark:text-[#98989D] mt-2">
          {homeError} You can still play any songs saved in your Offline Vault.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={refreshHome}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <RefreshCw size={15} />
            Retry
          </button>
          <button
            type="button"
            onClick={onGoOfflineVault}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-black/12 dark:border-white/14 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            Open Offline Downloads
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-11 pb-12">
      {/* Offline mode subtle banner */}
      {offlineMode && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#1C1C1F]">
          <div className="flex items-center gap-3">
            <WifiOff size={18} className="text-[#FA243C] dark:text-[#FA2D48] shrink-0" />
            <div className="text-sm">
              <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                Offline Mode active
              </span>
              <span className="text-[#6E6E73] dark:text-[#98989D] ml-2">
                Only cached tracks from your Offline Vault will play without a connection.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoOfflineVault}
            className="text-xs font-semibold text-[#FA243C] dark:text-[#FA2D48] hover:underline whitespace-nowrap"
          >
            Go to Downloads
          </button>
        </div>
      )}

      {/* Editorial Hero Spotlight — Single Focal Anchor */}
      {featuredSong && (
        <section aria-label="Featured release">
          <div className="relative overflow-hidden rounded-2xl border border-black/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#1C1C1F]">
            {/* Ambient blurred artwork wash */}
            {featuredSong.image && (
              <img
                src={featuredSong.image}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-25 dark:opacity-30 pointer-events-none"
              />
            )}
            <div className="relative grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 md:gap-8 p-6 md:p-8 items-center">
              <Artwork
                src={featuredSong.image}
                alt={featuredSong.title}
                className="w-44 h-44 md:w-[220px] md:h-[220px] shadow-[0_14px_34px_rgba(0,0,0,0.22)] mx-auto md:mx-0"
                rounded="xl"
                iconSize={48}
              />

              <div className="min-w-0 text-center md:text-left">
                <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
                  Featured Now
                  {featuredSong.language && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{capitalize(featuredSong.language)}</span>
                    </>
                  )}
                  {featuredSong.year && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{featuredSong.year}</span>
                    </>
                  )}
                </p>

                <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] text-balance leading-tight">
                  {featuredSong.title}
                </h2>
                <p className="mt-1.5 text-sm sm:text-base text-[#6E6E73] dark:text-[#B0B0B8] truncate">
                  {featuredSong.artists}
                  {featuredSong.album && featuredSong.album !== featuredSong.title && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{featuredSong.album}</span>
                    </>
                  )}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      playSong(featuredSong, homeFeed?.trendingSongs ?? [featuredSong], 0)
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-92 transition-opacity whitespace-nowrap shadow-sm"
                  >
                    <Play size={16} className="fill-current" />
                    Play Now
                  </button>

                  {homeFeed && homeFeed.trendingSongs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => playQueue(homeFeed.trendingSongs, 0, true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-black/[0.06] dark:bg-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.1] dark:hover:bg-white/[0.15] transition-colors whitespace-nowrap"
                    >
                      <Shuffle size={15} />
                      Shuffle Trending
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => downloadSong(featuredSong)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-black/12 dark:border-white/14 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                  >
                    <Download size={15} />
                    {heroSaved ? 'Saved Offline' : 'Save Offline'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Made For You — Personalized Smart Mixes */}
      <section>
        <div className="flex items-baseline justify-between mb-4 border-b border-black/8 dark:border-white/8 pb-2.5">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              Made For You
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              Personalized playlists shaped by your listening history and languages
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {smartMixes.map((mix) => (
            <MediaCard
              key={mix.id}
              title={mix.name}
              subtitle={mix.description}
              meta={mix.songs.length > 0 ? `${mix.songs.length} tracks` : undefined}
              image={mix.coverImage}
              onClick={() => onOpenUserPlaylist(mix)}
              onQuickPlay={mix.songs.length > 0 ? () => playQueue(mix.songs, 0) : undefined}
            />
          ))}
        </div>
      </section>

      {/* Recently Played Strip (if user has played tracks) */}
      {recentSongs.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4 border-b border-black/8 dark:border-white/8 pb-2.5">
            <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              Jump Back In
            </h2>
            <span className="text-xs text-[#6E6E73] dark:text-[#98989D] tabular-nums">
              {recentSongs.length} recent
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {recentSongs.slice(0, 6).map((song, idx) => (
              <MediaCard
                key={song.id}
                title={song.title}
                subtitle={song.artists}
                image={song.image}
                onClick={() => playSong(song, recentSongs, idx)}
                onQuickPlay={() => playSong(song, recentSongs, idx)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Trending Songs */}
      {homeFeed && homeFeed.trendingSongs.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-3 border-b border-black/8 dark:border-white/8 pb-2.5">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                Trending Songs
              </h2>
              <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                Live top streams from JioSaavn
              </p>
            </div>
            <button
              type="button"
              onClick={() => playQueue(homeFeed.trendingSongs, 0)}
              className="text-xs font-semibold text-[#FA243C] dark:text-[#FA2D48] hover:underline whitespace-nowrap"
            >
              Play All
            </button>
          </div>

          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {homeFeed.trendingSongs.slice(0, 10).map((song, idx) => (
              <TrackRow
                key={song.id}
                song={song}
                index={idx}
                trackList={homeFeed.trendingSongs}
                onSelectAlbum={onOpenAlbum}
                onSelectArtist={onOpenArtist}
              />
            ))}
          </div>
        </section>
      )}

      {/* Top Charts */}
      {homeFeed && homeFeed.charts.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4 border-b border-black/8 dark:border-white/8 pb-2.5">
            <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              Top Charts
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {homeFeed.charts.slice(0, 10).map((chart) => (
              <MediaCard
                key={chart.id}
                title={chart.title}
                subtitle={chart.subtitle || 'Chart Playlist'}
                meta={chart.songCount > 0 ? `${chart.songCount} songs` : undefined}
                image={chart.image}
                onClick={() => onOpenPlaylist(chart.id)}
                onQuickPlay={() => handleQuickPlayPlaylist(chart)}
              />
            ))}
          </div>
        </section>
      )}

      {/* New Releases */}
      {homeFeed && homeFeed.newAlbums.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4 border-b border-black/8 dark:border-white/8 pb-2.5">
            <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              New Releases
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {homeFeed.newAlbums.slice(0, 10).map((album) => (
              <MediaCard
                key={album.id}
                title={album.title}
                subtitle={album.artists}
                meta={[album.year, capitalize(album.language)].filter(Boolean).join(' · ')}
                image={album.image}
                onClick={() => onOpenAlbum(album.id)}
                onQuickPlay={() => handleQuickPlayAlbum(album)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

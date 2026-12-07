import React from 'react';
import type { AlbumSummary, PlaylistSummary } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { fetchAlbumDetail, fetchPlaylistDetail } from '../services/api';
import { MediaCard } from './MediaCard';
import { capitalize } from '../utils/format';

const LANGUAGE_CHOICES = [
  { id: 'english', label: 'English' },
  { id: 'hindi', label: 'Hindi' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'tamil', label: 'Tamil' },
  { id: 'telugu', label: 'Telugu' },
  { id: 'malayalam', label: 'Malayalam' },
  { id: 'kannada', label: 'Kannada' },
  { id: 'bengali', label: 'Bengali' },
];

interface BrowseViewProps {
  onOpenAlbum: (albumId: string) => void;
  onOpenPlaylist: (playlistId: string) => void;
}

export const BrowseView: React.FC<BrowseViewProps> = ({ onOpenAlbum, onOpenPlaylist }) => {
  const { homeFeed, homeLoading, languages, setLanguages, playQueue, notify } = useMusic();

  const toggleLanguage = (langId: string) => {
    if (languages.includes(langId)) {
      if (languages.length === 1) return; // keep at least one active
      setLanguages(languages.filter((l) => l !== langId));
    } else {
      setLanguages([...languages, langId]);
    }
  };

  const quickPlayAlbum = async (album: AlbumSummary) => {
    try {
      const detail = await fetchAlbumDetail(album.id);
      if (detail.songs.length > 0) playQueue(detail.songs, 0);
    } catch {
      notify(`Could not play "${album.title}"`, 'error');
    }
  };

  const quickPlayPlaylist = async (playlist: PlaylistSummary) => {
    try {
      const detail = await fetchPlaylistDetail(playlist.id);
      if (detail.songs.length > 0) playQueue(detail.songs, 0);
    } catch {
      notify(`Could not play "${playlist.title}"`, 'error');
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Music Languages Segmented Selector */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Catalog Languages
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              Select languages to personalize charts, playlists, and Made For You mixes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {LANGUAGE_CHOICES.map((lang) => {
            const active = languages.includes(lang.id);
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => toggleLanguage(lang.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FA243C] dark:bg-[#FA2D48] text-white shadow-xs'
                    : 'bg-[#F5F5F7] dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#D1D1D6] hover:bg-black/8 dark:hover:bg-white/10'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </section>

      {homeLoading && !homeFeed ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <div className="aspect-square rounded-xl bg-black/[0.04] dark:bg-white/[0.05] animate-pulse" />
              <div className="h-3.5 w-3/4 rounded bg-black/[0.04] dark:bg-white/[0.05] animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Editorial Playlists */}
          {homeFeed && homeFeed.topPlaylists.length > 0 && (
            <section>
              <div className="border-b border-black/8 dark:border-white/8 pb-2.5 mb-4">
                <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Curated Playlists
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {homeFeed.topPlaylists.map((playlist) => (
                  <MediaCard
                    key={playlist.id}
                    title={playlist.title}
                    subtitle={playlist.subtitle}
                    meta={
                      [
                        playlist.songCount > 0 ? `${playlist.songCount} songs` : '',
                        capitalize(playlist.language),
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    }
                    image={playlist.image}
                    onClick={() => onOpenPlaylist(playlist.id)}
                    onQuickPlay={() => quickPlayPlaylist(playlist)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Trending Albums */}
          {homeFeed && homeFeed.trendingAlbums.length > 0 && (
            <section>
              <div className="border-b border-black/8 dark:border-white/8 pb-2.5 mb-4">
                <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Trending Albums
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {homeFeed.trendingAlbums.map((album) => (
                  <MediaCard
                    key={album.id}
                    title={album.title}
                    subtitle={album.artists}
                    meta={[album.year, capitalize(album.language)].filter(Boolean).join(' · ')}
                    image={album.image}
                    onClick={() => onOpenAlbum(album.id)}
                    onQuickPlay={() => quickPlayAlbum(album)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Charts */}
          {homeFeed && homeFeed.charts.length > 0 && (
            <section>
              <div className="border-b border-black/8 dark:border-white/8 pb-2.5 mb-4">
                <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Editorial Charts
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {homeFeed.charts.map((chart) => (
                  <MediaCard
                    key={chart.id}
                    title={chart.title}
                    subtitle={chart.subtitle || 'Chart'}
                    meta={chart.songCount > 0 ? `${chart.songCount} songs` : undefined}
                    image={chart.image}
                    onClick={() => onOpenPlaylist(chart.id)}
                    onQuickPlay={() => quickPlayPlaylist(chart)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

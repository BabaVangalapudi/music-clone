import React, { useEffect, useState } from 'react';
import { Loader2, Play, Search, X } from 'lucide-react';
import type { SearchResults } from '../types/music';
import { fetchAlbumDetail, fetchPlaylistDetail, searchMusic } from '../services/api';
import { useMusic } from '../context/MusicContext';
import { Artwork } from './Artwork';
import { MediaCard } from './MediaCard';
import { TrackRow } from './TrackRow';
import { capitalize } from '../utils/format';

type SearchTab = 'all' | 'songs' | 'albums' | 'playlists' | 'artists';

const SUGGESTED_QUERIES = [
  'Arijit Singh',
  'The Weeknd',
  'A.R. Rahman',
  'Taylor Swift',
  'Diljit Dosanjh',
  'Coldplay',
  'Anirudh Ravichander',
  'Lofi Chill',
];

interface SearchViewProps {
  query: string;
  onQueryChange: (q: string) => void;
  onOpenAlbum: (albumId: string) => void;
  onOpenPlaylist: (playlistId: string) => void;
  onOpenArtist: (artistId: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  query,
  onQueryChange,
  onOpenAlbum,
  onOpenPlaylist,
  onOpenArtist,
}) => {
  const { playSong, playQueue, notify } = useMusic();
  const [tab, setTab] = useState<SearchTab>('all');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await searchMusic(trimmed, 1, 20, controller.signal);
        setResults(data);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Search failed.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const quickPlayAlbum = async (albumId: string, title: string) => {
    try {
      const detail = await fetchAlbumDetail(albumId);
      if (detail.songs.length > 0) playQueue(detail.songs, 0);
    } catch {
      notify(`Could not load "${title}"`, 'error');
    }
  };

  const quickPlayPlaylist = async (playlistId: string, title: string) => {
    try {
      const detail = await fetchPlaylistDetail(playlistId);
      if (detail.songs.length > 0) playQueue(detail.songs, 0);
    } catch {
      notify(`Could not load "${title}"`, 'error');
    }
  };

  const topSong = results?.songs?.[0];

  const tabs: Array<{ id: SearchTab; label: string }> = [
    { id: 'all', label: 'All Results' },
    { id: 'songs', label: 'Songs' },
    { id: 'albums', label: 'Albums' },
    { id: 'playlists', label: 'Playlists' },
    { id: 'artists', label: 'Artists' },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Main Search Input */}
      <div className="max-w-2xl">
        <div className="relative flex items-center">
          <Search
            size={18}
            className="absolute left-3.5 text-[#6E6E73] dark:text-[#98989D] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Artists, songs, albums, or playlists..."
            aria-label="Search JioSaavn catalog"
            autoFocus
            className="w-full pl-11 pr-10 py-3 rounded-xl text-sm bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/8 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#FA243C]/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-3 p-1 rounded-full text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Empty Search Prompts */}
      {!query.trim() && (
        <section>
          <h2 className="text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-3">
            Explore Popular Searches
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl">
            {SUGGESTED_QUERIES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onQueryChange(term)}
                className="px-4 py-3 rounded-xl text-left text-sm font-medium bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/6 dark:border-white/8 text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#FA243C]/40 hover:text-[#FA243C] dark:hover:text-[#FA2D48] transition-colors truncate"
              >
                {term}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Segmented Filter Tabs */}
      {query.trim() && (
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/6 dark:border-white/8 overflow-x-auto max-w-full">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-white dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2.5 text-sm text-[#6E6E73] dark:text-[#98989D] py-8">
          <Loader2 size={18} className="animate-spin text-[#FA243C] dark:text-[#FA2D48]" />
          <span>Searching JioSaavn catalog...</span>
        </div>
      )}

      {error && !loading && (
        <div className="py-10 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {results && !loading && (
        <div className="space-y-10">
          {/* No matches */}
          {results.songs.length === 0 &&
            results.albums.length === 0 &&
            results.playlists.length === 0 &&
            results.artists.length === 0 && (
              <div className="py-14 text-center text-sm text-[#6E6E73] dark:text-[#98989D]">
                No matches found for &ldquo;{query.trim()}&rdquo;. Try another artist, track, or album.
              </div>
            )}

          {/* Top Result Spotlight on 'all' tab */}
          {tab === 'all' && topSong && (
            <section>
              <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] mb-3">
                Top Result
              </h2>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/8 dark:border-white/8 max-w-2xl">
                <Artwork
                  src={topSong.image}
                  alt={topSong.title}
                  className="w-24 h-24 shadow-md"
                  rounded="lg"
                  iconSize={28}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                    Song
                    {topSong.year && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">{topSong.year}</span>
                      </>
                    )}
                    {topSong.language && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{capitalize(topSong.language)}</span>
                      </>
                    )}
                  </p>
                  <h3 className="text-xl font-bold text-[#1D1D1F] dark:text-[#F5F5F7] truncate mt-0.5">
                    {topSong.title}
                  </h3>
                  <p className="text-sm text-[#6E6E73] dark:text-[#98989D] truncate mt-0.5">
                    {topSong.artists}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => playSong(topSong, results.songs, 0)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Play size={15} className="fill-current" />
                  Play
                </button>
              </div>
            </section>
          )}

          {/* Songs */}
          {(tab === 'all' || tab === 'songs') && results.songs.length > 0 && (
            <section>
              <div className="flex items-baseline justify-between border-b border-black/8 dark:border-white/8 pb-2 mb-2">
                <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Songs
                </h2>
                <span className="text-xs text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                  {results.songs.length} shown
                </span>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {(tab === 'all' ? results.songs.slice(0, 8) : results.songs).map((song, idx) => (
                  <TrackRow
                    key={song.id}
                    song={song}
                    index={idx}
                    trackList={results.songs}
                    onSelectAlbum={onOpenAlbum}
                    onSelectArtist={onOpenArtist}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Albums */}
          {(tab === 'all' || tab === 'albums') && results.albums.length > 0 && (
            <section>
              <div className="border-b border-black/8 dark:border-white/8 pb-2 mb-4">
                <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Albums
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {(tab === 'all' ? results.albums.slice(0, 5) : results.albums).map((album) => (
                  <MediaCard
                    key={album.id}
                    title={album.title}
                    subtitle={album.artists}
                    meta={[album.year, capitalize(album.language)].filter(Boolean).join(' · ')}
                    image={album.image}
                    onClick={() => onOpenAlbum(album.id)}
                    onQuickPlay={() => quickPlayAlbum(album.id, album.title)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Playlists */}
          {(tab === 'all' || tab === 'playlists') && results.playlists.length > 0 && (
            <section>
              <div className="border-b border-black/8 dark:border-white/8 pb-2 mb-4">
                <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Playlists
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {(tab === 'all' ? results.playlists.slice(0, 5) : results.playlists).map((pl) => (
                  <MediaCard
                    key={pl.id}
                    title={pl.title}
                    subtitle={pl.subtitle}
                    meta={pl.songCount > 0 ? `${pl.songCount} songs` : undefined}
                    image={pl.image}
                    onClick={() => onOpenPlaylist(pl.id)}
                    onQuickPlay={() => quickPlayPlaylist(pl.id, pl.title)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Artists */}
          {(tab === 'all' || tab === 'artists') && results.artists.length > 0 && (
            <section>
              <div className="border-b border-black/8 dark:border-white/8 pb-2 mb-4">
                <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Artists
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {(tab === 'all' ? results.artists.slice(0, 5) : results.artists).map((artist) => (
                  <MediaCard
                    key={artist.id}
                    title={artist.name}
                    subtitle={artist.role || 'Artist'}
                    image={artist.image}
                    roundedArtwork="full"
                    onClick={() => onOpenArtist(artist.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

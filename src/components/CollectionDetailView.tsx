import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Edit3,
  Loader2,
  Play,
  Shuffle,
  Trash2,
} from 'lucide-react';
import type {
  AlbumDetail,
  ArtistDetail,
  PlaylistDetail,
  Song,
  UserPlaylist,
} from '../types/music';
import {
  fetchAlbumDetail,
  fetchArtistDetail,
  fetchPlaylistDetail,
} from '../services/api';
import { useMusic } from '../context/MusicContext';
import { Artwork } from './Artwork';
import { MediaCard } from './MediaCard';
import { TrackRow } from './TrackRow';
import { capitalize, formatCount, formatTotalDuration } from '../utils/format';

export type DetailTarget =
  | { kind: 'album'; id: string }
  | { kind: 'playlist'; id: string }
  | { kind: 'artist'; id: string }
  | { kind: 'user-playlist'; id: string };

interface CollectionDetailViewProps {
  target: DetailTarget;
  onBack: () => void;
  onOpenAlbum: (albumId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onEditUserPlaylist?: (playlist: UserPlaylist) => void;
}

export const CollectionDetailView: React.FC<CollectionDetailViewProps> = ({
  target,
  onBack,
  onOpenAlbum,
  onOpenArtist,
  onEditUserPlaylist,
}) => {
  const {
    playQueue,
    downloadBatch,
    offlineSongIds,
    userPlaylists,
    smartMixes,
    deletePlaylist,
    removeSongFromPlaylist,
  } = useMusic();

  const [loading, setLoading] = useState<boolean>(target.kind !== 'user-playlist');
  const [error, setError] = useState<string | null>(null);
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [artist, setArtist] = useState<ArtistDetail | null>(null);

  const userPlaylist: UserPlaylist | undefined =
    target.kind === 'user-playlist'
      ? userPlaylists.find((p) => p.id === target.id) ??
        smartMixes.find((m) => m.id === target.id)
      : undefined;

  useEffect(() => {
    if (target.kind === 'user-playlist') {
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setAlbum(null);
    setPlaylist(null);
    setArtist(null);

    const load = async () => {
      try {
        if (target.kind === 'album') {
          const data = await fetchAlbumDetail(target.id);
          if (!cancelled) setAlbum(data);
        } else if (target.kind === 'playlist') {
          const data = await fetchPlaylistDetail(target.id);
          if (!cancelled) setPlaylist(data);
        } else if (target.kind === 'artist') {
          const data = await fetchArtistDetail(target.id);
          if (!cancelled) setArtist(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [target]);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-3 text-sm text-[#6E6E73] dark:text-[#98989D]">
        <Loader2 size={20} className="animate-spin text-[#FA243C] dark:text-[#FA2D48]" />
        <span>Loading tracks...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 py-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-[#FA243C] dark:text-[#FA2D48] hover:underline"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      </div>
    );
  }

  if (target.kind === 'user-playlist' && !userPlaylist) {
    return (
      <div className="space-y-4 py-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-[#FA243C] dark:text-[#FA2D48] hover:underline"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <p className="text-sm text-[#6E6E73] dark:text-[#98989D]">Playlist not found.</p>
      </div>
    );
  }

  let title = '';
  let subtitle = '';
  let description = '';
  let image = '';
  let kicker = '';
  let metaLine = '';
  let songs: Song[] = [];
  let isCustomEditable = false;

  if (target.kind === 'album' && album) {
    title = album.title;
    subtitle = album.artists;
    description = album.description;
    image = album.image;
    kicker = 'Album';
    metaLine = [
      album.year,
      capitalize(album.language),
      `${album.songs.length} songs`,
      formatTotalDuration(album.songs),
    ]
      .filter(Boolean)
      .join(' · ');
    songs = album.songs;
  } else if (target.kind === 'playlist' && playlist) {
    title = playlist.title;
    subtitle = playlist.subtitle;
    description = playlist.description;
    image = playlist.image;
    kicker = 'Playlist';
    metaLine = [
      capitalize(playlist.language),
      `${playlist.songs.length} songs`,
      formatTotalDuration(playlist.songs),
    ]
      .filter(Boolean)
      .join(' · ');
    songs = playlist.songs;
  } else if (target.kind === 'artist' && artist) {
    title = artist.name;
    subtitle = artist.subtitle || 'Artist';
    image = artist.image;
    kicker = artist.isVerified ? 'Verified Artist' : 'Artist';
    metaLine = [
      artist.followerCount > 0 ? `${formatCount(artist.followerCount)} listeners` : '',
      capitalize(artist.dominantLanguage),
      `${artist.topSongs.length} top songs`,
    ]
      .filter(Boolean)
      .join(' · ');
    songs = artist.topSongs;
  } else if (target.kind === 'user-playlist' && userPlaylist) {
    title = userPlaylist.name;
    subtitle = userPlaylist.isSmart ? 'Personalized Mix' : 'Personal Playlist';
    description = userPlaylist.description;
    image = userPlaylist.coverImage || userPlaylist.songs[0]?.image || '';
    kicker = userPlaylist.isSmart ? 'Made For You' : 'Your Playlist';
    metaLine = [
      `${userPlaylist.songs.length} ${userPlaylist.songs.length === 1 ? 'song' : 'songs'}`,
      userPlaylist.songs.length > 0 ? formatTotalDuration(userPlaylist.songs) : '',
    ]
      .filter(Boolean)
      .join(' · ');
    songs = userPlaylist.songs;
    isCustomEditable = !userPlaylist.isSmart;
  }

  const allOffline = songs.length > 0 && songs.every((s) => offlineSongIds.has(s.id));

  return (
    <div className="space-y-8 pb-12">
      {/* Back button */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
      </div>

      {/* Apple Music Editorial Collection Header */}
      <div className="flex flex-col md:flex-row gap-7 items-center md:items-end pb-6 border-b border-black/8 dark:border-white/8">
        <Artwork
          src={image}
          alt={title}
          className="w-52 h-52 md:w-56 md:h-56 shadow-[0_14px_34px_rgba(0,0,0,0.2)]"
          rounded={target.kind === 'artist' ? 'full' : 'xl'}
          iconSize={52}
        />

        <div className="min-w-0 flex-1 text-center md:text-left">
          <p className="text-xs font-medium text-[#FA243C] dark:text-[#FA2D48]">{kicker}</p>
          <h1 className="mt-1 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] text-balance leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-base font-medium text-[#6E6E73] dark:text-[#B0B0B8]">
              {subtitle}
            </p>
          )}
          {description && description !== subtitle && (
            <p className="mt-2 text-xs text-[#6E6E73] dark:text-[#98989D] max-w-2xl line-clamp-2">
              {description}
            </p>
          )}
          {metaLine && (
            <p className="mt-2.5 text-xs text-[#86868B] dark:text-[#8E8E93] tabular-nums">
              {metaLine}
            </p>
          )}

          {/* Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <button
              type="button"
              disabled={songs.length === 0}
              onClick={() => playQueue(songs, 0, false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-92 disabled:opacity-40 transition-opacity whitespace-nowrap"
            >
              <Play size={16} className="fill-current" />
              Play
            </button>

            <button
              type="button"
              disabled={songs.length === 0}
              onClick={() => playQueue(songs, 0, true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[#F5F5F7] dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Shuffle size={15} />
              Shuffle
            </button>

            {songs.length > 0 && (
              <button
                type="button"
                onClick={() => downloadBatch(songs, title)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-black/12 dark:border-white/14 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
              >
                {allOffline ? (
                  <>
                    <Check size={15} className="text-[#16A34A] dark:text-emerald-400" />
                    Downloaded Offline
                  </>
                ) : (
                  <>
                    <Download size={15} />
                    Download All Offline
                  </>
                )}
              </button>
            )}

            {isCustomEditable && userPlaylist && onEditUserPlaylist && (
              <button
                type="button"
                onClick={() => onEditUserPlaylist(userPlaylist)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/8 transition-colors whitespace-nowrap"
              >
                <Edit3 size={15} />
                Edit
              </button>
            )}

            {isCustomEditable && userPlaylist && (
              <button
                type="button"
                onClick={() => {
                  deletePlaylist(userPlaylist.id);
                  onBack();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors whitespace-nowrap"
              >
                <Trash2 size={15} />
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Track List */}
      {songs.length === 0 ? (
        <div className="py-16 text-center text-sm text-[#6E6E73] dark:text-[#98989D]">
          {isCustomEditable
            ? 'This playlist has no tracks yet. Click the + button on any song to add it here.'
            : 'No playable tracks found in this collection.'}
        </div>
      ) : (
        <section>
          <div className="grid grid-cols-[28px_minmax(0,1fr)_auto] md:grid-cols-[32px_minmax(0,1.4fr)_minmax(0,0.85fr)_auto] gap-3 px-3 pb-2 text-xs font-medium text-[#86868B] dark:text-[#8E8E93] border-b border-black/6 dark:border-white/6">
            <span className="text-center">#</span>
            <span>Title</span>
            <span className="hidden md:block">Album</span>
            <span className="text-right pr-1">Time</span>
          </div>

          <div className="divide-y divide-black/[0.045] dark:divide-white/[0.05] mt-1">
            {songs.map((song, idx) => (
              <TrackRow
                key={`${song.id}-${idx}`}
                song={song}
                index={idx}
                trackList={songs}
                showAlbum={target.kind !== 'album'}
                onSelectAlbum={onOpenAlbum}
                onSelectArtist={onOpenArtist}
                onRemoveFromPlaylist={
                  isCustomEditable && userPlaylist
                    ? (songId) => removeSongFromPlaylist(userPlaylist.id, songId)
                    : undefined
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Artist Top Albums */}
      {target.kind === 'artist' && artist && artist.topAlbums.length > 0 && (
        <section className="pt-4">
          <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] mb-4 border-b border-black/8 dark:border-white/8 pb-2">
            Top Albums
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {artist.topAlbums.map((alb) => (
              <MediaCard
                key={alb.id}
                title={alb.title}
                subtitle={alb.artists}
                meta={alb.year}
                image={alb.image}
                onClick={() => onOpenAlbum(alb.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

import React from 'react';
import {
  Clock,
  Download,
  HardDrive,
  Heart,
  Play,
  Plus,
  Shuffle,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { UserPlaylist } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { TrackRow } from './TrackRow';
import { MediaCard } from './MediaCard';
import { formatBytes, formatTotalDuration } from '../utils/format';

interface LibraryCommonProps {
  onOpenAlbum: (albumId: string) => void;
  onOpenArtist: (artistId: string) => void;
}

export const OfflineVaultView: React.FC<LibraryCommonProps & { onExplore: () => void }> = ({
  onOpenAlbum,
  onOpenArtist,
  onExplore,
}) => {
  const {
    offlineTracks,
    totalOfflineBytes,
    offlineMode,
    setOfflineMode,
    playQueue,
    clearOfflineVault,
    downloadingProgress,
  } = useMusic();

  const songs = offlineTracks.map((r) => r.song);
  const activeDownloads = Object.keys(downloadingProgress).length;

  return (
    <div className="space-y-8 pb-12">
      {/* Header & Offline Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-black/8 dark:border-white/8">
        <div>
          <p className="text-xs font-medium text-[#FA243C] dark:text-[#FA2D48]">Local Vault</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Offline Downloads
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-[#98989D] tabular-nums">
            {offlineTracks.length} {offlineTracks.length === 1 ? 'track' : 'tracks'} cached in browser storage
            {totalOfflineBytes > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{formatBytes(totalOfflineBytes)}</span>
              </>
            )}
            {songs.length > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{formatTotalDuration(songs)}</span>
              </>
            )}
            {activeDownloads > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[#FA243C] dark:text-[#FA2D48]">
                  Downloading {activeDownloads}...
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOfflineMode(!offlineMode)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              offlineMode
                ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                : 'border border-black/12 dark:border-white/14 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/8'
            }`}
          >
            {offlineMode ? <WifiOff size={14} /> : <Wifi size={14} />}
            {offlineMode ? 'Offline Mode: On' : 'Test Offline Mode'}
          </button>

          {songs.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => playQueue(songs, 0, false)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Play size={14} className="fill-current" />
                Play All
              </button>
              <button
                type="button"
                onClick={() => playQueue(songs, 0, true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#F5F5F7] dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/8 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Shuffle size={14} />
                Shuffle
              </button>
              <button
                type="button"
                onClick={clearOfflineVault}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors whitespace-nowrap"
              >
                <Trash2 size={14} />
                Clear Storage
              </button>
            </>
          )}
        </div>
      </div>

      {/* Offline Storage Info Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/6 dark:border-white/8">
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">Stored Tracks</p>
          <p className="mt-1 text-2xl font-bold font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]">
            {offlineTracks.length}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/6 dark:border-white/8">
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">Audio Storage Used</p>
          <p className="mt-1 text-2xl font-bold font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7]">
            {formatBytes(totalOfflineBytes)}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1F] border border-black/6 dark:border-white/8">
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">Playback Mode</p>
          <p className="mt-1 text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2">
            <HardDrive size={16} className="text-[#FA243C] dark:text-[#FA2D48]" />
            <span>{offlineMode ? 'Local Vault Only' : 'Auto (Local First)'}</span>
          </p>
        </div>
      </div>

      {/* Empty State or Track List */}
      {songs.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <Download size={36} className="mx-auto text-[#86868B] mb-3" strokeWidth={1.6} />
          <h2 className="text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            No offline tracks saved yet
          </h2>
          <p className="text-sm text-[#6E6E73] dark:text-[#98989D] mt-1.5">
            Click the download icon next to any song or album to cache high-quality audio locally in
            your browser for uninterrupted offline playback.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity"
          >
            Browse Songs to Download
          </button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.045] dark:divide-white/[0.05]">
          {offlineTracks.map((rec, idx) => (
            <TrackRow
              key={rec.songId}
              song={rec.song}
              index={idx}
              trackList={songs}
              onSelectAlbum={onOpenAlbum}
              onSelectArtist={onOpenArtist}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const LikedSongsView: React.FC<LibraryCommonProps & { onExplore: () => void }> = ({
  onOpenAlbum,
  onOpenArtist,
  onExplore,
}) => {
  const { likedSongs, playQueue, downloadBatch } = useMusic();

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/8 dark:border-white/8">
        <div>
          <p className="text-xs font-medium text-[#FA243C] dark:text-[#FA2D48]">Library</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Liked Songs
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73] dark:text-[#98989D] tabular-nums">
            {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
            {likedSongs.length > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{formatTotalDuration(likedSongs)}</span>
              </>
            )}
          </p>
        </div>

        {likedSongs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => playQueue(likedSongs, 0, false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Play size={14} className="fill-current" />
              Play All
            </button>
            <button
              type="button"
              onClick={() => playQueue(likedSongs, 0, true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#F5F5F7] dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/8 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Shuffle size={14} />
              Shuffle
            </button>
            <button
              type="button"
              onClick={() => downloadBatch(likedSongs, 'Liked Songs')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/8 transition-colors whitespace-nowrap"
            >
              <Download size={14} />
              Download All
            </button>
          </div>
        )}
      </div>

      {likedSongs.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <Heart size={36} className="mx-auto text-[#86868B] mb-3" strokeWidth={1.6} />
          <h2 className="text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            No liked songs yet
          </h2>
          <p className="text-sm text-[#6E6E73] dark:text-[#98989D] mt-1.5">
            Tap the heart icon on any track to save it here and personalize your Favorites Mix.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity"
          >
            Discover Music
          </button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.045] dark:divide-white/[0.05]">
          {likedSongs.map((song, idx) => (
            <TrackRow
              key={song.id}
              song={song}
              index={idx}
              trackList={likedSongs}
              onSelectAlbum={onOpenAlbum}
              onSelectArtist={onOpenArtist}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const RecentlyPlayedView: React.FC<LibraryCommonProps & { onExplore: () => void }> = ({
  onOpenAlbum,
  onOpenArtist,
  onExplore,
}) => {
  const { recentSongs, playQueue } = useMusic();

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-black/8 dark:border-white/8">
        <div>
          <p className="text-xs font-medium text-[#FA243C] dark:text-[#FA2D48]">Library</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Recently Played
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73] dark:text-[#98989D] tabular-nums">
            {recentSongs.length} {recentSongs.length === 1 ? 'track' : 'tracks'} in your session history
          </p>
        </div>

        {recentSongs.length > 0 && (
          <button
            type="button"
            onClick={() => playQueue(recentSongs, 0, false)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity whitespace-nowrap self-start sm:self-auto"
          >
            <Play size={14} className="fill-current" />
            Replay History
          </button>
        )}
      </div>

      {recentSongs.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <Clock size={36} className="mx-auto text-[#86868B] mb-3" strokeWidth={1.6} />
          <h2 className="text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Your listening history is empty
          </h2>
          <p className="text-sm text-[#6E6E73] dark:text-[#98989D] mt-1.5">
            Play any track from Home, Browse, or Search and it will appear here automatically.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity"
          >
            Listen Now
          </button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.045] dark:divide-white/[0.05]">
          {recentSongs.map((song, idx) => (
            <TrackRow
              key={`${song.id}-${idx}`}
              song={song}
              index={idx}
              trackList={recentSongs}
              onSelectAlbum={onOpenAlbum}
              onSelectArtist={onOpenArtist}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const PlaylistsHubView: React.FC<{
  onOpenUserPlaylist: (pl: UserPlaylist) => void;
  onCreatePlaylist: () => void;
}> = ({ onOpenUserPlaylist, onCreatePlaylist }) => {
  const { smartMixes, userPlaylists, playQueue } = useMusic();

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-black/8 dark:border-white/8">
        <div>
          <p className="text-xs font-medium text-[#FA243C] dark:text-[#FA2D48]">Library</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Personalized Playlists
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73] dark:text-[#98989D]">
            Dynamic mixes tailored to your taste alongside your own curated playlists
          </p>
        </div>

        <button
          type="button"
          onClick={onCreatePlaylist}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity whitespace-nowrap self-start sm:self-auto"
        >
          <Plus size={15} />
          New Playlist
        </button>
      </div>

      {/* Smart Mixes */}
      <section>
        <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
          Smart Mixes For You
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {smartMixes.map((mix) => (
            <MediaCard
              key={mix.id}
              title={mix.name}
              subtitle={mix.description}
              meta={`${mix.songs.length} tracks`}
              image={mix.coverImage}
              onClick={() => onOpenUserPlaylist(mix)}
              onQuickPlay={mix.songs.length > 0 ? () => playQueue(mix.songs, 0) : undefined}
            />
          ))}
        </div>
      </section>

      {/* Custom User Playlists */}
      <section>
        <h2 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
          Created By You
        </h2>
        {userPlaylists.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-black/14 dark:border-white/14 text-center max-w-lg">
            <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Create your first custom playlist
            </p>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-1">
              Curate songs from JioSaavn, pick editorial artwork, and download entire playlists for
              offline listening.
            </p>
            <button
              type="button"
              onClick={onCreatePlaylist}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] hover:opacity-90 transition-opacity"
            >
              <Plus size={14} />
              Create Playlist
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {userPlaylists.map((pl) => (
              <MediaCard
                key={pl.id}
                title={pl.name}
                subtitle={pl.description || 'Personal Playlist'}
                meta={`${pl.songs.length} ${pl.songs.length === 1 ? 'track' : 'tracks'}`}
                image={pl.coverImage || pl.songs[0]?.image}
                onClick={() => onOpenUserPlaylist(pl)}
                onQuickPlay={pl.songs.length > 0 ? () => playQueue(pl.songs, 0) : undefined}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

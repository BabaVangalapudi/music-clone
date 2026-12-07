import React, { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { UserPlaylist } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { EDITORIAL_COVER_OPTIONS } from '../services/libraryStore';
import { Artwork } from './Artwork';

interface PlaylistEditorModalProps {
  open: boolean;
  editingPlaylist?: UserPlaylist | null;
  onClose: () => void;
  onSaved?: (playlist: UserPlaylist) => void;
}

export const PlaylistEditorModal: React.FC<PlaylistEditorModalProps> = ({
  open,
  editingPlaylist,
  onClose,
  onSaved,
}) => {
  const { createPlaylist, updatePlaylist } = useMusic();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cover, setCover] = useState<string>(EDITORIAL_COVER_OPTIONS[0].url);

  useEffect(() => {
    if (open) {
      setName(editingPlaylist?.name ?? '');
      setDescription(editingPlaylist?.description ?? '');
      setCover(editingPlaylist?.coverImage || EDITORIAL_COVER_OPTIONS[0].url);
    }
  }, [open, editingPlaylist]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingPlaylist) {
      updatePlaylist(editingPlaylist.id, {
        name: name.trim(),
        description: description.trim(),
        coverImage: cover,
      });
      onClose();
    } else {
      const created = createPlaylist(name.trim(), description.trim(), cover);
      onSaved?.(created);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingPlaylist ? 'Edit Playlist' : 'Create New Playlist'}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1C1C1F] border border-black/10 dark:border-white/10 shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {editingPlaylist ? 'Edit Playlist' : 'New Playlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#6E6E73] dark:text-[#98989D] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="playlist-name-input"
              className="block text-xs font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5"
            >
              Playlist Name
            </label>
            <input
              id="playlist-name-input"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Late Night Drives"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#F5F5F7] dark:bg-[#141416] border border-black/10 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#FA243C]/40"
            />
          </div>

          <div>
            <label
              htmlFor="playlist-desc-input"
              className="block text-xs font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5"
            >
              Description (optional)
            </label>
            <textarea
              id="playlist-desc-input"
              rows={2}
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Acoustic tracks and mellow instrumentals for after midnight."
              className="w-full px-3.5 py-2 rounded-lg text-sm bg-[#F5F5F7] dark:bg-[#141416] border border-black/10 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#FA243C]/40 resize-none"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D] mb-2">
              Cover Artwork
            </p>
            <div className="grid grid-cols-4 gap-2.5">
              {EDITORIAL_COVER_OPTIONS.map((opt) => {
                const selected = cover === opt.url;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCover(opt.url)}
                    className={`relative rounded-lg overflow-hidden ring-2 transition-all ${
                      selected
                        ? 'ring-[#FA243C] dark:ring-[#FA2D48] scale-[1.02]'
                        : 'ring-transparent opacity-80 hover:opacity-100'
                    }`}
                    title={opt.label}
                  >
                    <Artwork src={opt.url} alt={opt.label} className="w-full aspect-square" rounded="md" />
                    {selected && (
                      <span className="absolute right-1.5 bottom-1.5 w-5 h-5 rounded-full bg-[#FA243C] text-white flex items-center justify-center shadow">
                        <Check size={12} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:bg-black/5 dark:hover:bg-white/8"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white hover:opacity-90 transition-opacity"
            >
              {editingPlaylist ? 'Save Changes' : 'Create Playlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AddToPlaylistModal: React.FC = () => {
  const {
    playlistPickerSong,
    closePlaylistPicker,
    userPlaylists,
    addSongToPlaylist,
    createPlaylist,
  } = useMusic();

  const [quickName, setQuickName] = useState('');

  if (!playlistPickerSong) return null;

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim()) return;
    createPlaylist(quickName.trim(), '', EDITORIAL_COVER_OPTIONS[0].url, [playlistPickerSong]);
    setQuickName('');
    closePlaylistPicker();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={closePlaylistPicker}
      role="dialog"
      aria-modal="true"
      aria-label="Add song to playlist"
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1C1C1F] border border-black/10 dark:border-white/10 shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Add to Playlist
          </h2>
          <button
            type="button"
            onClick={closePlaylistPicker}
            aria-label="Close"
            className="p-1 rounded-lg text-[#6E6E73] dark:text-[#98989D] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>

        {/* Selected track preview */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#141416] mb-4">
          <Artwork
            src={playlistPickerSong.image}
            alt={playlistPickerSong.title}
            className="w-10 h-10"
            rounded="md"
            iconSize={16}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {playlistPickerSong.title}
            </p>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate">
              {playlistPickerSong.artists}
            </p>
          </div>
        </div>

        {/* Existing playlists */}
        {userPlaylists.length > 0 && (
          <div className="space-y-1 max-h-52 overflow-y-auto mb-4">
            {userPlaylists.map((pl) => {
              const alreadyIn = pl.songs.some((s) => s.id === playlistPickerSong.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    addSongToPlaylist(pl.id, playlistPickerSong);
                    closePlaylistPicker();
                  }}
                  className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/8 transition-colors"
                >
                  <Artwork
                    src={pl.coverImage || pl.songs[0]?.image}
                    alt={pl.name}
                    className="w-9 h-9"
                    rounded="md"
                    iconSize={14}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {pl.name}
                    </p>
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                      {pl.songs.length} songs
                    </p>
                  </div>
                  {alreadyIn && (
                    <Check size={15} className="text-[#16A34A] dark:text-emerald-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick create new playlist */}
        <form onSubmit={handleQuickCreate} className="flex items-center gap-2 pt-3 border-t border-black/8 dark:border-white/8">
          <input
            type="text"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            placeholder="New playlist name..."
            maxLength={60}
            className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs bg-[#F5F5F7] dark:bg-[#141416] border border-black/10 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#FA243C]/40"
          />
          <button
            type="submit"
            disabled={!quickName.trim()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-[#FA243C] dark:bg-[#FA2D48] text-white disabled:opacity-40 whitespace-nowrap"
          >
            <Plus size={14} />
            Create
          </button>
        </form>
      </div>
    </div>
  );
};

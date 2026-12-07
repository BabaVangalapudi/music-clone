import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AudioQuality,
  HomeFeed,
  OfflineTrackRecord,
  Song,
  UserPlaylist,
} from '../types/music';
import {
  fetchHomeFeed,
  fetchSongDetail,
  getDownloadProxyUrl,
  getStreamUrl,
  searchMusic,
} from '../services/api';
import {
  clearAllOfflineTracks,
  downloadTrackOffline,
  getOfflineAudioBlob,
  listOfflineTracks,
  removeOfflineTrack,
} from '../services/offlineDb';
import {
  EDITORIAL_COVERS,
  loadLanguages,
  loadLikedSongs,
  loadPlayCounts,
  loadQuality,
  loadRecentSongs,
  loadTheme,
  loadUserPlaylists,
  saveLanguages,
  saveLikedSongs,
  savePlayCounts,
  saveQuality,
  saveRecentSongs,
  saveTheme,
  saveUserPlaylists,
} from '../services/libraryStore';

export type RepeatMode = 'off' | 'all' | 'one';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'neutral' | 'error' | 'success';
}

interface MusicContextValue {
  // Theme & preferences
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  quality: AudioQuality;
  setQuality: (q: AudioQuality) => void;
  languages: string[];
  setLanguages: (langs: string[]) => void;

  // Network & Offline Mode
  isNetworkOnline: boolean;
  offlineMode: boolean;
  setOfflineMode: (val: boolean) => void;

  // Home feed & smart mixes
  homeFeed: HomeFeed | null;
  homeLoading: boolean;
  homeError: string | null;
  refreshHome: () => Promise<void>;
  smartMixes: UserPlaylist[];

  // Playback state
  currentSong: Song | null;
  queue: Song[];
  queueIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isPlayingOffline: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  repeatMode: RepeatMode;

  // Playback controls
  playSong: (song: Song, trackList?: Song[], startIndex?: number) => Promise<void>;
  playQueue: (songs: Song[], startIndex?: number, shuffle?: boolean) => Promise<void>;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueueNext: (song: Song) => void;
  addToQueueEnd: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;

  // Library & Playlists
  likedSongs: Song[];
  isLiked: (songId: string) => boolean;
  toggleLike: (song: Song) => void;
  recentSongs: Song[];
  userPlaylists: UserPlaylist[];
  createPlaylist: (name: string, description: string, coverImage: string, initialSongs?: Song[]) => UserPlaylist;
  updatePlaylist: (id: string, updates: Partial<Pick<UserPlaylist, 'name' | 'description' | 'coverImage'>>) => void;
  deletePlaylist: (id: string) => void;
  addSongToPlaylist: (playlistId: string, song: Song) => void;
  removeSongFromPlaylist: (playlistId: string, songId: string) => void;

  // Offline Vault
  offlineTracks: OfflineTrackRecord[];
  offlineSongIds: Set<string>;
  downloadingProgress: Record<string, number>;
  totalOfflineBytes: number;
  downloadSong: (song: Song) => Promise<void>;
  downloadBatch: (songs: Song[], label?: string) => Promise<void>;
  deleteOfflineSong: (songId: string) => Promise<void>;
  clearOfflineVault: () => Promise<void>;

  // Add to Playlist Modal trigger
  playlistPickerSong: Song | null;
  openPlaylistPicker: (song: Song) => void;
  closePlaylistPicker: () => void;

  // Toasts
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => loadTheme());
  const [quality, setQualityState] = useState<AudioQuality>(() => loadQuality());
  const [languages, setLanguagesState] = useState<string[]>(() => loadLanguages());
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineMode, setOfflineModeState] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Catalog & Smart Mixes
  const [homeFeed, setHomeFeed] = useState<HomeFeed | null>(null);
  const [homeLoading, setHomeLoading] = useState<boolean>(true);
  const [homeError, setHomeError] = useState<string | null>(null);
  const [moodTracks, setMoodTracks] = useState<Record<'chill' | 'focus' | 'energy', Song[]>>({
    chill: [],
    focus: [],
    energy: [],
  });

  // Library state
  const [likedSongs, setLikedSongs] = useState<Song[]>(() => loadLikedSongs());
  const [recentSongs, setRecentSongs] = useState<Song[]>(() => loadRecentSongs());
  const [playCounts, setPlayCounts] = useState<Record<string, number>>(() => loadPlayCounts());
  const [userPlaylists, setUserPlaylists] = useState<UserPlaylist[]>(() => loadUserPlaylists());

  // Offline vault state
  const [offlineTracks, setOfflineTracks] = useState<OfflineTrackRecord[]>([]);
  const [downloadingProgress, setDownloadingProgress] = useState<Record<string, number>>({});

  // Playback state
  const [queue, setQueue] = useState<Song[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [isPlayingOffline, setIsPlayingOffline] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolumeState] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');

  const [playlistPickerSong, setPlaylistPickerSong] = useState<Song | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const loadRequestIdRef = useRef<number>(0);
  const triedProxyFallbackRef = useRef<boolean>(false);

  const currentSong = queueIndex >= 0 && queueIndex < queue.length ? queue[queueIndex] : null;

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Sync theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setQuality = useCallback((q: AudioQuality) => {
    setQualityState(q);
    saveQuality(q);
    notify(`Streaming quality set to ${q} kbps`);
  }, [notify]);

  const setLanguages = useCallback((langs: string[]) => {
    const next = langs.length > 0 ? langs : ['english', 'hindi'];
    setLanguagesState(next);
    saveLanguages(next);
  }, []);

  const setOfflineMode = useCallback((val: boolean) => {
    setOfflineModeState(val);
    notify(val ? 'Offline Mode enabled — playing cached tracks only' : 'Online streaming restored');
  }, [notify]);

  // Monitor browser online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setIsNetworkOnline(true);
      setOfflineModeState(false);
      notify('Back online', 'success');
    };
    const handleOffline = () => {
      setIsNetworkOnline(false);
      setOfflineModeState(true);
      notify('You are offline — switched to Offline Vault', 'neutral');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [notify]);

  // Load IndexedDB offline tracks on mount
  useEffect(() => {
    listOfflineTracks().then(setOfflineTracks);
  }, []);

  // Load Home Feed whenever languages change
  const refreshHome = useCallback(async () => {
    setHomeLoading(true);
    setHomeError(null);
    try {
      const feed = await fetchHomeFeed(languages);
      setHomeFeed(feed);
    } catch (err) {
      setHomeError(err instanceof Error ? err.message : 'Unable to load catalog.');
    } finally {
      setHomeLoading(false);
    }
  }, [languages]);

  useEffect(() => {
    refreshHome();
  }, [refreshHome]);

  // Populate personalized mood mixes with real playable JioSaavn songs
  useEffect(() => {
    if (offlineMode) return;
    let cancelled = false;
    const langHint = languages[0] === 'english' ? 'english' : languages[0] || 'hindi';

    Promise.allSettled([
      searchMusic(`chill acoustic ${langHint}`, 1, 12),
      searchMusic(`lofi instrumental focus`, 1, 12),
      searchMusic(`upbeat pop dance ${langHint}`, 1, 12),
    ]).then(([chillRes, focusRes, energyRes]) => {
      if (cancelled) return;
      setMoodTracks({
        chill: chillRes.status === 'fulfilled' ? chillRes.value.songs : [],
        focus: focusRes.status === 'fulfilled' ? focusRes.value.songs : [],
        energy: energyRes.status === 'fulfilled' ? energyRes.value.songs : [],
      });
    });

    return () => {
      cancelled = true;
    };
  }, [languages, offlineMode]);

  // Build 4 personalized smart mixes dynamically
  const smartMixes: UserPlaylist[] = useMemo(() => {
    const trending = homeFeed?.trendingSongs ?? [];
    const topPlayed = [...recentSongs].sort(
      (a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0)
    );

    const favPoolMap = new Map<string, Song>();
    for (const s of [...likedSongs, ...topPlayed, ...trending]) {
      if (!favPoolMap.has(s.id)) favPoolMap.set(s.id, s);
      if (favPoolMap.size >= 18) break;
    }

    const dedupe = (list: Song[], fallback: Song[]) => {
      const map = new Map<string, Song>();
      for (const s of [...list, ...fallback]) {
        if (!map.has(s.id)) map.set(s.id, s);
        if (map.size >= 16) break;
      }
      return Array.from(map.values());
    };

    const now = Date.now();
    return [
      {
        id: 'smart-favorites',
        name: 'Favorites Mix',
        description:
          likedSongs.length > 0
            ? `Tailored from your ${likedSongs.length} liked tracks and most-played songs.`
            : 'Updated daily with tracks you love and trending discoveries.',
        coverImage: EDITORIAL_COVERS.favorites,
        songs: Array.from(favPoolMap.values()),
        createdAt: now,
        updatedAt: now,
        isSmart: true,
        smartKey: 'favorites',
      },
      {
        id: 'smart-chill',
        name: 'Chill Mix',
        description: 'Mellow acoustics, late-night melodies, and warm stripped-back sessions.',
        coverImage: EDITORIAL_COVERS.chill,
        songs: dedupe(moodTracks.chill, trending),
        createdAt: now,
        updatedAt: now,
        isSmart: true,
        smartKey: 'chill',
      },
      {
        id: 'smart-focus',
        name: 'Deep Focus Mix',
        description: 'Instrumental beats and serene soundscapes built for uninterrupted flow.',
        coverImage: EDITORIAL_COVERS.focus,
        songs: dedupe(moodTracks.focus, trending),
        createdAt: now,
        updatedAt: now,
        isSmart: true,
        smartKey: 'focus',
      },
      {
        id: 'smart-energy',
        name: 'Energy Mix',
        description: 'High-tempo pop, dance anthems, and momentum tracks to keep moving.',
        coverImage: EDITORIAL_COVERS.energy,
        songs: dedupe(moodTracks.energy, trending),
        createdAt: now,
        updatedAt: now,
        isSmart: true,
        smartKey: 'energy',
      },
    ];
  }, [homeFeed, likedSongs, moodTracks, playCounts, recentSongs]);

  // Persist library updates
  const recordPlaybackHistory = useCallback((song: Song) => {
    setRecentSongs((prev) => {
      const next = [song, ...prev.filter((s) => s.id !== song.id)].slice(0, 60);
      saveRecentSongs(next);
      return next;
    });
    setPlayCounts((prev) => {
      const next = { ...prev, [song.id]: (prev[song.id] ?? 0) + 1 };
      savePlayCounts(next);
      return next;
    });
  }, []);

  const likedIdSet = useMemo(() => new Set(likedSongs.map((s) => s.id)), [likedSongs]);
  const isLiked = useCallback((songId: string) => likedIdSet.has(songId), [likedIdSet]);

  const toggleLike = useCallback(
    (song: Song) => {
      setLikedSongs((prev) => {
        const exists = prev.some((s) => s.id === song.id);
        const next = exists ? prev.filter((s) => s.id !== song.id) : [song, ...prev];
        saveLikedSongs(next);
        notify(exists ? `Removed "${song.title}" from Liked Songs` : `Added "${song.title}" to Liked Songs`);
        return next;
      });
    },
    [notify]
  );

  // User Playlists CRUD
  const createPlaylist = useCallback(
    (name: string, description: string, coverImage: string, initialSongs: Song[] = []) => {
      const now = Date.now();
      const playlist: UserPlaylist = {
        id: `pl-${now}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim() || 'Untitled Playlist',
        description: description.trim(),
        coverImage: coverImage || EDITORIAL_COVERS.favorites,
        songs: initialSongs,
        createdAt: now,
        updatedAt: now,
      };
      setUserPlaylists((prev) => {
        const next = [playlist, ...prev];
        saveUserPlaylists(next);
        return next;
      });
      notify(`Created playlist "${playlist.name}"`, 'success');
      return playlist;
    },
    [notify]
  );

  const updatePlaylist = useCallback(
    (id: string, updates: Partial<Pick<UserPlaylist, 'name' | 'description' | 'coverImage'>>) => {
      setUserPlaylists((prev) => {
        const next = prev.map((pl) =>
          pl.id === id ? { ...pl, ...updates, updatedAt: Date.now() } : pl
        );
        saveUserPlaylists(next);
        return next;
      });
      notify('Playlist updated');
    },
    [notify]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setUserPlaylists((prev) => {
        const target = prev.find((p) => p.id === id);
        const next = prev.filter((p) => p.id !== id);
        saveUserPlaylists(next);
        if (target) notify(`Deleted "${target.name}"`);
        return next;
      });
    },
    [notify]
  );

  const addSongToPlaylist = useCallback(
    (playlistId: string, song: Song) => {
      setUserPlaylists((prev) => {
        const target = prev.find((p) => p.id === playlistId);
        if (!target) return prev;
        if (target.songs.some((s) => s.id === song.id)) {
          notify(`Already in "${target.name}"`);
          return prev;
        }
        const next = prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, songs: [...pl.songs, song], updatedAt: Date.now() }
            : pl
        );
        saveUserPlaylists(next);
        notify(`Added "${song.title}" to "${target.name}"`, 'success');
        return next;
      });
    },
    [notify]
  );

  const removeSongFromPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      setUserPlaylists((prev) => {
        const next = prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, songs: pl.songs.filter((s) => s.id !== songId), updatedAt: Date.now() }
            : pl
        );
        saveUserPlaylists(next);
        return next;
      });
      notify('Removed track from playlist');
    },
    [notify]
  );

  // Offline vault actions
  const offlineSongIds = useMemo(
    () => new Set(offlineTracks.map((t) => t.songId)),
    [offlineTracks]
  );

  const totalOfflineBytes = useMemo(
    () => offlineTracks.reduce((sum, t) => sum + (t.sizeBytes || 0), 0),
    [offlineTracks]
  );

  const downloadSong = useCallback(
    async (song: Song) => {
      if (offlineSongIds.has(song.id)) {
        notify(`"${song.title}" is already saved offline`);
        return;
      }
      if (downloadingProgress[song.id] !== undefined) return;

      setDownloadingProgress((prev) => ({ ...prev, [song.id]: 2 }));
      try {
        const record = await downloadTrackOffline(song, quality, (pct) => {
          setDownloadingProgress((prev) => ({ ...prev, [song.id]: pct }));
        });
        setOfflineTracks((prev) => [
          record,
          ...prev.filter((r) => r.songId !== record.songId),
        ]);
        notify(`Saved "${song.title}" for offline playback`, 'success');
      } catch (err) {
        notify(
          err instanceof Error ? err.message : `Failed to download "${song.title}"`,
          'error'
        );
      } finally {
        setDownloadingProgress((prev) => {
          const copy = { ...prev };
          delete copy[song.id];
          return copy;
        });
      }
    },
    [downloadingProgress, notify, offlineSongIds, quality]
  );

  const downloadBatch = useCallback(
    async (songs: Song[], label?: string) => {
      const pending = songs.filter((s) => !offlineSongIds.has(s.id));
      if (pending.length === 0) {
        notify('All tracks are already downloaded offline');
        return;
      }
      notify(`Downloading ${pending.length} track${pending.length === 1 ? '' : 's'}${label ? ` from ${label}` : ''}...`);
      for (const song of pending) {
        await downloadSong(song);
      }
    },
    [downloadSong, notify, offlineSongIds]
  );

  const deleteOfflineSong = useCallback(
    async (songId: string) => {
      await removeOfflineTrack(songId);
      setOfflineTracks((prev) => prev.filter((t) => t.songId !== songId));
      notify('Removed from Offline Downloads');
    },
    [notify]
  );

  const clearOfflineVault = useCallback(async () => {
    await clearAllOfflineTracks();
    setOfflineTracks([]);
    notify('Cleared all offline downloads');
  }, [notify]);

  // Core audio loading routine (checks IndexedDB offline cache first)
  const loadAndPlayTrack = useCallback(
    async (song: Song) => {
      const audio = audioRef.current;
      if (!audio) return;

      const reqId = ++loadRequestIdRef.current;
      triedProxyFallbackRef.current = false;
      setIsBuffering(true);
      setCurrentTime(0);
      setDuration(song.duration || 0);

      // Revoke previous object URL if any
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }

      try {
        // 1. Check IndexedDB Offline Vault first
        const offlineBlob = await getOfflineAudioBlob(song.id);
        if (reqId !== loadRequestIdRef.current) return;

        if (offlineBlob) {
          const objectUrl = URL.createObjectURL(offlineBlob);
          activeObjectUrlRef.current = objectUrl;
          setIsPlayingOffline(true);
          audio.src = objectUrl;
          audio.load();
          await audio.play();
          setIsPlaying(true);
          setIsBuffering(false);
          recordPlaybackHistory(song);
          return;
        }

        // 2. If offline mode is active and song isn't cached, inform user
        if (offlineMode || !navigator.onLine) {
          setIsPlayingOffline(false);
          setIsPlaying(false);
          setIsBuffering(false);
          notify(`"${song.title}" isn't downloaded for offline playback`, 'error');
          return;
        }

        // 3. Resolve streaming URL (fetch full song details if downloadUrls missing)
        let resolvedSong = song;
        if (!song.downloadUrls || song.downloadUrls.length === 0) {
          try {
            resolvedSong = await fetchSongDetail(song.id);
            if (reqId !== loadRequestIdRef.current) return;
          } catch {
            // fall through to proxy url
          }
        }

        const streamUrl = getStreamUrl(resolvedSong, quality);
        setIsPlayingOffline(false);
        audio.src = streamUrl;
        audio.load();
        await audio.play();
        setIsPlaying(true);
        setIsBuffering(false);
        recordPlaybackHistory(resolvedSong);
      } catch (err) {
        if (reqId !== loadRequestIdRef.current) return;
        // Try server proxy fallback once if direct CDN errored
        if (!triedProxyFallbackRef.current && !offlineMode) {
          triedProxyFallbackRef.current = true;
          try {
            audio.src = getDownloadProxyUrl(song.id, quality);
            audio.load();
            await audio.play();
            setIsPlaying(true);
            setIsBuffering(false);
            recordPlaybackHistory(song);
            return;
          } catch {
            // fall through
          }
        }
        setIsPlaying(false);
        setIsBuffering(false);
        if (err instanceof Error && err.name !== 'AbortError') {
          notify(`Unable to play "${song.title}"`, 'error');
        }
      }
    },
    [notify, offlineMode, quality, recordPlaybackHistory]
  );

  // Trigger audio load when currentSong changes
  useEffect(() => {
    if (currentSong) {
      loadAndPlayTrack(currentSong);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSong?.id, queueIndex]);

  // Keep audio volume synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const playSong = useCallback(
    async (song: Song, trackList?: Song[], startIndex?: number) => {
      if (trackList && trackList.length > 0) {
        const idx =
          typeof startIndex === 'number'
            ? startIndex
            : Math.max(0, trackList.findIndex((s) => s.id === song.id));
        setQueue(trackList);
        setQueueIndex(idx);
        if (currentSong?.id === song.id && queueIndex === idx) {
          loadAndPlayTrack(song);
        }
      } else {
        setQueue([song]);
        setQueueIndex(0);
        if (currentSong?.id === song.id && queueIndex === 0) {
          loadAndPlayTrack(song);
        }
      }
    },
    [currentSong?.id, loadAndPlayTrack, queueIndex]
  );

  const playQueue = useCallback(
    async (songs: Song[], startIndex = 0, shuffle = false) => {
      if (songs.length === 0) return;
      let list = [...songs];
      let targetIdx = Math.min(Math.max(0, startIndex), list.length - 1);
      if (shuffle) {
        for (let i = list.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
        targetIdx = 0;
        setIsShuffled(true);
      }
      setQueue(list);
      setQueueIndex(targetIdx);
      if (currentSong?.id === list[targetIdx].id && queueIndex === targetIdx) {
        loadAndPlayTrack(list[targetIdx]);
      }
    },
    [currentSong?.id, loadAndPlayTrack, queueIndex]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentSong]);

  const nextTrack = useCallback(() => {
    if (queue.length === 0) return;
    if (repeatMode === 'one' && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    if (isShuffled && queue.length > 1) {
      let nextIdx = queueIndex;
      while (nextIdx === queueIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setQueueIndex(nextIdx);
      return;
    }
    if (queueIndex < queue.length - 1) {
      setQueueIndex(queueIndex + 1);
    } else if (repeatMode === 'all') {
      setQueueIndex(0);
    } else {
      setIsPlaying(false);
    }
  }, [isShuffled, queue.length, queueIndex, repeatMode]);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    if (queueIndex > 0) {
      setQueueIndex(queueIndex - 1);
    } else if (repeatMode === 'all') {
      setQueueIndex(queue.length - 1);
    } else if (audio) {
      audio.currentTime = 0;
    }
  }, [queue.length, queueIndex, repeatMode]);

  const seekTo = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(time)) return;
    audio.currentTime = Math.max(0, Math.min(time, audio.duration || time));
    setCurrentTime(audio.currentTime);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (clamped > 0 && isMuted) setIsMuted(false);
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffled((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const addToQueueNext = useCallback(
    (song: Song) => {
      setQueue((prev) => {
        if (prev.length === 0) {
          setQueueIndex(0);
          return [song];
        }
        const copy = [...prev];
        copy.splice(queueIndex + 1, 0, song);
        return copy;
      });
      notify(`"${song.title}" will play next`);
    },
    [notify, queueIndex]
  );

  const addToQueueEnd = useCallback(
    (song: Song) => {
      setQueue((prev) => {
        if (prev.length === 0) {
          setQueueIndex(0);
          return [song];
        }
        return [...prev, song];
      });
      notify(`Added "${song.title}" to queue`);
    },
    [notify]
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const next = prev.filter((_, i) => i !== index);
      if (index < queueIndex) {
        setQueueIndex((i) => Math.max(0, i - 1));
      } else if (index === queueIndex) {
        if (next.length === 0) {
          setQueueIndex(-1);
          setIsPlaying(false);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.removeAttribute('src');
          }
        } else {
          setQueueIndex(Math.min(index, next.length - 1));
        }
      }
      return next;
    });
  }, [queueIndex]);

  const clearQueue = useCallback(() => {
    if (currentSong) {
      setQueue([currentSong]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setQueueIndex(-1);
    }
    notify('Cleared upcoming queue');
  }, [currentSong, notify]);

  // Wire up single persistent HTMLAudioElement
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Attach ended handler with fresh closure
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => nextTrack();
    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [nextTrack]);

  // OS MediaSession integration
  useEffect(() => {
    if (!currentSong || typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.title,
        artist: currentSong.artists,
        album: currentSong.album,
        artwork: currentSong.image
          ? [{ src: currentSong.image, sizes: '500x500', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.setActionHandler('play', togglePlay);
      navigator.mediaSession.setActionHandler('pause', togglePlay);
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
      navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
    } catch {
      // ignore unsupported mediaSession actions
    }
  }, [currentSong, nextTrack, prevTrack, togglePlay]);

  // Global keyboard shortcuts (Space to play/pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space' && currentSong) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentSong, togglePlay]);

  const value: MusicContextValue = {
    theme,
    toggleTheme,
    quality,
    setQuality,
    languages,
    setLanguages,
    isNetworkOnline,
    offlineMode,
    setOfflineMode,
    homeFeed,
    homeLoading,
    homeError,
    refreshHome,
    smartMixes,
    currentSong,
    queue,
    queueIndex,
    isPlaying,
    isBuffering,
    isPlayingOffline,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    playSong,
    playQueue,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    addToQueueNext,
    addToQueueEnd,
    removeFromQueue,
    clearQueue,
    likedSongs,
    isLiked,
    toggleLike,
    recentSongs,
    userPlaylists,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
    offlineTracks,
    offlineSongIds,
    downloadingProgress,
    totalOfflineBytes,
    downloadSong,
    downloadBatch,
    deleteOfflineSong,
    clearOfflineVault,
    playlistPickerSong,
    openPlaylistPicker: (song) => setPlaylistPickerSong(song),
    closePlaylistPicker: () => setPlaylistPickerSong(null),
    toasts,
    notify,
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}

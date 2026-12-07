import type { AudioQuality, Song, UserPlaylist } from '../types/music';

export const EDITORIAL_COVERS = {
  favorites: '/src/assets/images/mix_favorites_editorial_1796399043862.jpg',
  chill: '/src/assets/images/mix_chill_editorial_1796399041549.jpg',
  focus: '/src/assets/images/mix_focus_editorial_1796399043733.jpg',
  energy: '/src/assets/images/mix_energy_editorial_1796399052013.jpg',
} as const;

export const EDITORIAL_COVER_OPTIONS = [
  { id: 'favorites', label: 'Crimson Silk', url: EDITORIAL_COVERS.favorites },
  { id: 'chill', label: 'Twilight Horizon', url: EDITORIAL_COVERS.chill },
  { id: 'focus', label: 'Sunlit Stone', url: EDITORIAL_COVERS.focus },
  { id: 'energy', label: 'Prism Coral', url: EDITORIAL_COVERS.energy },
] as const;

const STORAGE_KEYS = {
  liked: 'cadence_liked_songs_v1',
  recent: 'cadence_recent_songs_v1',
  playlists: 'cadence_user_playlists_v1',
  theme: 'cadence_theme_v1',
  quality: 'cadence_quality_v1',
  languages: 'cadence_languages_v1',
  playCounts: 'cadence_play_counts_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLikedSongs(): Song[] {
  return readJson<Song[]>(STORAGE_KEYS.liked, []);
}

export function saveLikedSongs(songs: Song[]): void {
  writeJson(STORAGE_KEYS.liked, songs);
}

export function loadRecentSongs(): Song[] {
  return readJson<Song[]>(STORAGE_KEYS.recent, []);
}

export function saveRecentSongs(songs: Song[]): void {
  writeJson(STORAGE_KEYS.recent, songs.slice(0, 60));
}

export function loadPlayCounts(): Record<string, number> {
  return readJson<Record<string, number>>(STORAGE_KEYS.playCounts, {});
}

export function savePlayCounts(counts: Record<string, number>): void {
  writeJson(STORAGE_KEYS.playCounts, counts);
}

export function loadUserPlaylists(): UserPlaylist[] {
  return readJson<UserPlaylist[]>(STORAGE_KEYS.playlists, []);
}

export function saveUserPlaylists(playlists: UserPlaylist[]): void {
  writeJson(STORAGE_KEYS.playlists, playlists);
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadQuality(): AudioQuality {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.quality);
    if (stored === '96' || stored === '160' || stored === '320') return stored;
  } catch {
    // ignore
  }
  return '320';
}

export function saveQuality(quality: AudioQuality): void {
  try {
    localStorage.setItem(STORAGE_KEYS.quality, quality);
  } catch {
    // ignore
  }
}

export function loadLanguages(): string[] {
  const langs = readJson<string[]>(STORAGE_KEYS.languages, ['english', 'hindi']);
  return Array.isArray(langs) && langs.length > 0 ? langs : ['english', 'hindi'];
}

export function saveLanguages(languages: string[]): void {
  writeJson(STORAGE_KEYS.languages, languages);
}

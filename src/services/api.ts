import type {
  AlbumDetail,
  ArtistDetail,
  AudioQuality,
  HomeFeed,
  LyricsResponse,
  PlaylistDetail,
  SearchResults,
  Song,
} from '../types/music';

const HOME_CACHE_KEY = 'cadence_home_cache_v1';

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.error === 'string') message = errBody.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function fetchHomeFeed(languages: string[]): Promise<HomeFeed> {
  const query = encodeURIComponent(languages.join(','));
  try {
    const feed = await fetchJson<HomeFeed>(`/api/saavn/home?languages=${query}`);
    try {
      localStorage.setItem(HOME_CACHE_KEY, JSON.stringify(feed));
    } catch {
      // ignore quota errors
    }
    return feed;
  } catch (err) {
    // Graceful fallback to last cached home feed when offline
    try {
      const cached = localStorage.getItem(HOME_CACHE_KEY);
      if (cached) return JSON.parse(cached) as HomeFeed;
    } catch {
      // ignore parse errors
    }
    throw err;
  }
}

export async function searchMusic(
  query: string,
  page = 1,
  limit = 20,
  signal?: AbortSignal
): Promise<SearchResults> {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
    limit: String(limit),
  });
  return fetchJson<SearchResults>(`/api/saavn/search?${params.toString()}`, signal);
}

export async function fetchSongDetail(songId: string): Promise<Song> {
  return fetchJson<Song>(`/api/saavn/songs/${encodeURIComponent(songId)}`);
}

export async function fetchAlbumDetail(albumId: string): Promise<AlbumDetail> {
  return fetchJson<AlbumDetail>(`/api/saavn/albums/${encodeURIComponent(albumId)}`);
}

export async function fetchPlaylistDetail(playlistId: string): Promise<PlaylistDetail> {
  return fetchJson<PlaylistDetail>(`/api/saavn/playlists/${encodeURIComponent(playlistId)}`);
}

export async function fetchArtistDetail(artistId: string): Promise<ArtistDetail> {
  return fetchJson<ArtistDetail>(`/api/saavn/artists/${encodeURIComponent(artistId)}`);
}

export async function fetchLyrics(songId: string): Promise<LyricsResponse> {
  return fetchJson<LyricsResponse>(`/api/saavn/lyrics/${encodeURIComponent(songId)}`);
}

export async function fetchSongSuggestions(songId: string): Promise<Song[]> {
  const data = await fetchJson<{ songs: Song[] }>(
    `/api/saavn/suggestions/${encodeURIComponent(songId)}`
  );
  return data.songs ?? [];
}

export function getStreamUrl(song: Song, quality: AudioQuality): string {
  // Prefer direct decrypted CDN URL for zero-latency streaming when available,
  // falling back to server-resolved stream proxy
  const exact = song.downloadUrls?.find((v) => v.quality === quality);
  if (exact?.url && exact.url.startsWith('https://')) {
    return exact.url;
  }
  const fallback = song.downloadUrls?.[song.downloadUrls.length - 1];
  if (fallback?.url && fallback.url.startsWith('https://')) {
    return fallback.url;
  }
  return `/api/saavn/stream/${encodeURIComponent(song.id)}?quality=${encodeURIComponent(quality)}`;
}

export function getDownloadProxyUrl(songId: string, quality: AudioQuality): string {
  return `/api/saavn/stream/${encodeURIComponent(songId)}?quality=${encodeURIComponent(quality)}`;
}

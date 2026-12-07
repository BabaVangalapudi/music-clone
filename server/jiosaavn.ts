import CryptoJS from 'crypto-js';
import type {
  AlbumDetail,
  AlbumSummary,
  ArtistDetail,
  ArtistSummary,
  HomeFeed,
  LyricsResponse,
  MediaUrlVariant,
  PlaylistDetail,
  PlaylistSummary,
  SearchResults,
  Song,
} from '../src/types/music.js';

const SAAVN_API_BASE = 'https://www.jiosaavn.com/api.php';
const DES_KEY = '38346591';

const ALLOWED_LANGUAGES = new Set([
  'hindi',
  'english',
  'punjabi',
  'tamil',
  'telugu',
  'marathi',
  'gujarati',
  'bengali',
  'kannada',
  'bhojpuri',
  'malayalam',
  'urdu',
  'haryanvi',
  'rajasthani',
  'odia',
  'assamese',
]);

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const MAX_CACHE_ENTRIES = 250;

function getCached<T>(key: string): T | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return hit.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): void {
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey) memoryCache.delete(firstKey);
  }
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function validateId(raw: string | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return ID_PATTERN.test(trimmed) ? trimmed : null;
}

export function sanitizeLanguages(raw: string | undefined): string[] {
  if (!raw || typeof raw !== 'string') return ['english', 'hindi'];
  const parsed = raw
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter((s) => ALLOWED_LANGUAGES.has(s));
  return parsed.length > 0 ? Array.from(new Set(parsed)).slice(0, 5) : ['english', 'hindi'];
}

export function decodeHtmlEntities(input: unknown): string {
  if (typeof input !== 'string' || !input) return '';
  return input
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#039;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .trim();
}

function upgradeImageUrl(url: unknown): string {
  if (typeof url !== 'string' || !url) return '';
  const cleaned = url.replace(/^http:\/\//i, 'https://');
  return cleaned
    .replace(/150x150\.(jpg|jpeg|png)/i, '500x500.$1')
    .replace(/50x50\.(jpg|jpeg|png)/i, '500x500.$1');
}

export function isAllowedSaavnCdnUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'saavncdn.com' || host.endsWith('.saavncdn.com');
  } catch {
    return false;
  }
}

export function decryptMediaUrls(encryptedMediaUrl: unknown): MediaUrlVariant[] {
  if (typeof encryptedMediaUrl !== 'string' || !encryptedMediaUrl.trim()) {
    return [];
  }
  try {
    const key = CryptoJS.enc.Utf8.parse(DES_KEY);
    const decrypted = CryptoJS.DES.decrypt(
      { ciphertext: CryptoJS.enc.Base64.parse(encryptedMediaUrl.trim()) } as CryptoJS.lib.CipherParams,
      key,
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
    );
    const baseUrl = decrypted.toString(CryptoJS.enc.Utf8).trim().replace(/^http:\/\//i, 'https://');
    if (!baseUrl || !isAllowedSaavnCdnUrl(baseUrl)) {
      return [];
    }

    const qualities: Array<{ label: string; suffix: string }> = [
      { label: '96', suffix: '_96.mp4' },
      { label: '160', suffix: '_160.mp4' },
      { label: '320', suffix: '_320.mp4' },
    ];

    const hasBitrateSuffix = /_(12|48|96|160|320)\.(mp4|mp3)$/i.test(baseUrl);
    if (!hasBitrateSuffix) {
      return [{ quality: '160', url: baseUrl }];
    }

    return qualities.map(({ label, suffix }) => ({
      quality: label,
      url: baseUrl.replace(/_(12|48|96|160|320)\.(mp4|mp3)$/i, suffix),
    }));
  } catch {
    return [];
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function extractPrimaryArtists(raw: any): ArtistSummary[] {
  const map = raw?.more_info?.artistMap;
  const list: any[] =
    (Array.isArray(map?.primary_artists) && map.primary_artists.length > 0
      ? map.primary_artists
      : Array.isArray(map?.artists)
        ? map.artists.slice(0, 4)
        : []) || [];

  const seen = new Set<string>();
  const artists: ArtistSummary[] = [];
  for (const item of list) {
    const id = String(item?.id ?? '');
    const name = decodeHtmlEntities(item?.name);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    artists.push({
      id,
      name,
      image: upgradeImageUrl(item?.image),
      role: typeof item?.role === 'string' ? item.role : undefined,
    });
  }
  return artists;
}

function normalizeSong(raw: any): Song | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').trim();
  if (!id) return null;

  const info = raw.more_info ?? {};
  const primaryArtists = extractPrimaryArtists(raw);
  const artistNames =
    primaryArtists.length > 0
      ? primaryArtists.map((a) => a.name).join(', ')
      : decodeHtmlEntities(info.singers || info.music || raw.subtitle || 'Unknown Artist');

  const downloadUrls = decryptMediaUrls(info.encrypted_media_url ?? raw.encrypted_media_url);

  return {
    id,
    title: decodeHtmlEntities(raw.title || raw.song || 'Untitled Track'),
    subtitle: decodeHtmlEntities(raw.subtitle || artistNames),
    album: decodeHtmlEntities(info.album || raw.album || 'Single'),
    albumId: String(info.album_id ?? raw.albumid ?? ''),
    artists: artistNames,
    primaryArtists,
    image: upgradeImageUrl(raw.image),
    duration: Number.parseInt(String(info.duration ?? raw.duration ?? '0'), 10) || 0,
    year: String(raw.year ?? info.year ?? ''),
    language: decodeHtmlEntities(raw.language || ''),
    playCount: Number.parseInt(String(raw.play_count ?? '0'), 10) || 0,
    explicit: String(raw.explicit_content ?? '0') === '1',
    hasLyrics: String(info.has_lyrics ?? raw.has_lyrics ?? 'false') === 'true',
    label: decodeHtmlEntities(info.label || ''),
    copyright: decodeHtmlEntities(info.copyright_text || ''),
    downloadUrls,
  };
}

function normalizeAlbumSummary(raw: any): AlbumSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').trim();
  if (!id) return null;
  const info = raw.more_info ?? {};
  const primaryArtists = extractPrimaryArtists(raw);
  const artists =
    primaryArtists.length > 0
      ? primaryArtists.map((a) => a.name).join(', ')
      : decodeHtmlEntities(info.music || raw.subtitle || 'Various Artists');

  return {
    id,
    title: decodeHtmlEntities(raw.title || 'Untitled Album'),
    subtitle: decodeHtmlEntities(raw.subtitle || artists),
    artists,
    image: upgradeImageUrl(raw.image),
    year: String(raw.year ?? info.year ?? (typeof info.release_date === 'string' ? info.release_date.slice(0, 4) : '')),
    language: decodeHtmlEntities(raw.language || ''),
    songCount: Number.parseInt(String(info.song_count ?? raw.list_count ?? '0'), 10) || 0,
    explicit: String(raw.explicit_content ?? '0') === '1',
    type: 'album',
  };
}

function normalizePlaylistSummary(raw: any): PlaylistSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').trim();
  if (!id) return null;
  const info = raw.more_info ?? {};
  return {
    id,
    title: decodeHtmlEntities(raw.title || 'Curated Playlist'),
    subtitle: decodeHtmlEntities(raw.subtitle || info.firstname || 'Editorial Playlist'),
    image: upgradeImageUrl(raw.image),
    language: decodeHtmlEntities(raw.language || ''),
    songCount: Number.parseInt(String(raw.list_count ?? info.song_count ?? raw.count ?? '0'), 10) || 0,
    followerCount: Number.parseInt(String(info.follower_count ?? '0'), 10) || 0,
    explicit: String(raw.explicit_content ?? '0') === '1',
    type: 'playlist',
  };
}

function normalizeArtistSummary(raw: any): ArtistSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? raw.artistId ?? '').trim();
  const name = decodeHtmlEntities(raw.name || raw.title || '');
  if (!id || !name) return null;
  return {
    id,
    name,
    image: upgradeImageUrl(raw.image),
    role: decodeHtmlEntities(raw.role || raw.description || 'Artist'),
  };
}

async function fetchSaavn(params: Record<string, string>, languages?: string[]): Promise<any> {
  const url = new URL(SAAVN_API_BASE);
  url.searchParams.set('_format', 'json');
  url.searchParams.set('_marker', '0');
  url.searchParams.set('api_version', '4');
  url.searchParams.set('ctx', 'web6dot0');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
  };
  if (languages && languages.length > 0) {
    headers.Cookie = `L=${encodeURIComponent(languages.join(','))}`;
  }

  const res = await fetch(url.toString(), {
    headers,
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`Upstream music service error (${res.status})`);
  }

  const text = await res.text();
  return JSON.parse(text);
}

export async function getHomeFeed(languages: string[]): Promise<HomeFeed> {
  const cacheKey = `home:${languages.join(',')}`;
  const cached = getCached<HomeFeed>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({ __call: 'webapi.getLaunchData' }, languages);
  const newTrending: any[] = Array.isArray(data?.new_trending) ? data.new_trending : [];

  const trendingSongs: Song[] = [];
  const trendingAlbums: AlbumSummary[] = [];

  for (const item of newTrending) {
    if (item?.type === 'song') {
      const s = normalizeSong(item);
      if (s && s.downloadUrls.length > 0) trendingSongs.push(s);
    } else if (item?.type === 'album') {
      const a = normalizeAlbumSummary(item);
      if (a) trendingAlbums.push(a);
    }
  }

  const charts = (Array.isArray(data?.charts) ? data.charts : [])
    .map(normalizePlaylistSummary)
    .filter((x: PlaylistSummary | null): x is PlaylistSummary => Boolean(x));

  const topPlaylists = (Array.isArray(data?.top_playlists) ? data.top_playlists : [])
    .map(normalizePlaylistSummary)
    .filter((x: PlaylistSummary | null): x is PlaylistSummary => Boolean(x));

  const newAlbums = (Array.isArray(data?.new_albums) ? data.new_albums : [])
    .map(normalizeAlbumSummary)
    .filter((x: AlbumSummary | null): x is AlbumSummary => Boolean(x));

  const feed: HomeFeed = {
    trendingSongs,
    trendingAlbums,
    charts,
    topPlaylists,
    newAlbums,
    languages,
  };

  setCached(cacheKey, feed, 3 * 60 * 1000);
  return feed;
}

export async function searchCatalog(
  query: string,
  page = 1,
  limit = 20
): Promise<SearchResults> {
  const cleanQuery = query.trim().slice(0, 100);
  const cacheKey = `search:${cleanQuery.toLowerCase()}:${page}:${limit}`;
  const cached = getCached<SearchResults>(cacheKey);
  if (cached) return cached;

  const [songsData, albumsData, playlistsData, artistsData] = await Promise.all([
    fetchSaavn({
      __call: 'search.getResults',
      q: cleanQuery,
      p: String(page),
      n: String(limit),
    }),
    fetchSaavn({
      __call: 'search.getAlbumResults',
      q: cleanQuery,
      p: String(page),
      n: String(Math.min(limit, 12)),
    }),
    fetchSaavn({
      __call: 'search.getPlaylistResults',
      q: cleanQuery,
      p: String(page),
      n: String(Math.min(limit, 12)),
    }),
    fetchSaavn({
      __call: 'search.getArtistResults',
      q: cleanQuery,
      p: String(page),
      n: String(Math.min(limit, 10)),
    }),
  ]);

  const songs = (Array.isArray(songsData?.results) ? songsData.results : [])
    .map(normalizeSong)
    .filter((s: Song | null): s is Song => Boolean(s));

  const albums = (Array.isArray(albumsData?.results) ? albumsData.results : [])
    .map(normalizeAlbumSummary)
    .filter((a: AlbumSummary | null): a is AlbumSummary => Boolean(a));

  const playlists = (Array.isArray(playlistsData?.results) ? playlistsData.results : [])
    .map(normalizePlaylistSummary)
    .filter((p: PlaylistSummary | null): p is PlaylistSummary => Boolean(p));

  const artists = (Array.isArray(artistsData?.results) ? artistsData.results : [])
    .map(normalizeArtistSummary)
    .filter((ar: ArtistSummary | null): ar is ArtistSummary => Boolean(ar));

  const result: SearchResults = {
    songs,
    albums,
    playlists,
    artists,
    totalSongs: Number.parseInt(String(songsData?.total ?? songs.length), 10) || songs.length,
  };

  setCached(cacheKey, result, 2 * 60 * 1000);
  return result;
}

export async function getSongById(songId: string): Promise<Song | null> {
  const cacheKey = `song:${songId}`;
  const cached = getCached<Song>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({
    __call: 'song.getDetails',
    pids: songId,
  });

  const rawSong = Array.isArray(data?.songs) ? data.songs[0] : data?.[songId];
  const song = normalizeSong(rawSong);
  if (song) {
    setCached(cacheKey, song, 5 * 60 * 1000);
  }
  return song;
}

export async function getAlbumById(albumId: string): Promise<AlbumDetail | null> {
  const cacheKey = `album:${albumId}`;
  const cached = getCached<AlbumDetail>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({
    __call: 'content.getAlbumDetails',
    albumid: albumId,
  });

  const summary = normalizeAlbumSummary(data);
  if (!summary) return null;

  const songs = (Array.isArray(data?.list) ? data.list : [])
    .map(normalizeSong)
    .filter((s: Song | null): s is Song => Boolean(s));

  const detail: AlbumDetail = {
    ...summary,
    songCount: songs.length || summary.songCount,
    description: decodeHtmlEntities(data?.header_desc || data?.more_info?.copyright_text || ''),
    songs,
  };

  setCached(cacheKey, detail, 5 * 60 * 1000);
  return detail;
}

export async function getPlaylistById(playlistId: string): Promise<PlaylistDetail | null> {
  const cacheKey = `playlist:${playlistId}`;
  const cached = getCached<PlaylistDetail>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({
    __call: 'playlist.getDetails',
    listid: playlistId,
    p: '1',
    n: '50',
  });

  const summary = normalizePlaylistSummary(data);
  if (!summary) return null;

  const songs = (Array.isArray(data?.list) ? data.list : [])
    .map(normalizeSong)
    .filter((s: Song | null): s is Song => Boolean(s));

  const detail: PlaylistDetail = {
    ...summary,
    songCount: songs.length || summary.songCount,
    description: decodeHtmlEntities(data?.header_desc || data?.subtitle || ''),
    songs,
  };

  setCached(cacheKey, detail, 5 * 60 * 1000);
  return detail;
}

export async function getArtistById(artistId: string): Promise<ArtistDetail | null> {
  const cacheKey = `artist:${artistId}`;
  const cached = getCached<ArtistDetail>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({
    __call: 'artist.getArtistPageDetails',
    artistId,
    n_song: '20',
    n_album: '12',
  });

  if (!data || (!data.artistId && !data.name)) return null;

  const topSongs = (Array.isArray(data?.topSongs) ? data.topSongs : [])
    .map(normalizeSong)
    .filter((s: Song | null): s is Song => Boolean(s));

  const topAlbums = (Array.isArray(data?.topAlbums) ? data.topAlbums : [])
    .map(normalizeAlbumSummary)
    .filter((a: AlbumSummary | null): a is AlbumSummary => Boolean(a));

  const detail: ArtistDetail = {
    id: String(data.artistId ?? artistId),
    name: decodeHtmlEntities(data.name || 'Artist'),
    subtitle: decodeHtmlEntities(data.subtitle || 'Artist'),
    image: upgradeImageUrl(data.image),
    followerCount: Number.parseInt(String(data.follower_count ?? '0'), 10) || 0,
    isVerified: Boolean(data.isVerified),
    dominantLanguage: decodeHtmlEntities(data.dominantLanguage || ''),
    topSongs,
    topAlbums,
  };

  setCached(cacheKey, detail, 5 * 60 * 1000);
  return detail;
}

export async function getLyricsById(songId: string): Promise<LyricsResponse> {
  const cacheKey = `lyrics:${songId}`;
  const cached = getCached<LyricsResponse>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({
    __call: 'lyrics.getLyrics',
    lyrics_id: songId,
  });

  const rawLyrics = typeof data?.lyrics === 'string' ? data.lyrics : '';
  const lines = rawLyrics
    ? rawLyrics
        .split(/<br\s*\/?>/gi)
        .map((line: string) => decodeHtmlEntities(line.replace(/<[^>]*>/g, '')))
    : [];

  const result: LyricsResponse = {
    songId,
    available: lines.length > 0,
    lines,
    copyright: decodeHtmlEntities(data?.lyrics_copyright || ''),
  };

  setCached(cacheKey, result, 15 * 60 * 1000);
  return result;
}

export async function getSongSuggestions(songId: string): Promise<Song[]> {
  const cacheKey = `suggestions:${songId}`;
  const cached = getCached<Song[]>(cacheKey);
  if (cached) return cached;

  const data = await fetchSaavn({
    __call: 'reco.getreco',
    pid: songId,
  });

  const list = Array.isArray(data) ? data : [];
  const songs = list
    .map(normalizeSong)
    .filter((s: Song | null): s is Song => Boolean(s));

  setCached(cacheKey, songs, 5 * 60 * 1000);
  return songs;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

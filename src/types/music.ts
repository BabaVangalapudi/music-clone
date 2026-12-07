export type AudioQuality = '96' | '160' | '320';

export interface MediaUrlVariant {
  quality: string;
  url: string;
}

export interface ArtistSummary {
  id: string;
  name: string;
  image: string;
  role?: string;
}

export interface Song {
  id: string;
  title: string;
  subtitle: string;
  album: string;
  albumId: string;
  artists: string;
  primaryArtists: ArtistSummary[];
  image: string;
  duration: number; // seconds
  year: string;
  language: string;
  playCount: number;
  explicit: boolean;
  hasLyrics: boolean;
  label: string;
  copyright: string;
  downloadUrls: MediaUrlVariant[];
}

export interface AlbumSummary {
  id: string;
  title: string;
  subtitle: string;
  artists: string;
  image: string;
  year: string;
  language: string;
  songCount: number;
  explicit: boolean;
  type: 'album';
}

export interface AlbumDetail extends AlbumSummary {
  description: string;
  songs: Song[];
}

export interface PlaylistSummary {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  language: string;
  songCount: number;
  followerCount: number;
  explicit: boolean;
  type: 'playlist';
}

export interface PlaylistDetail extends PlaylistSummary {
  description: string;
  songs: Song[];
}

export interface ArtistDetail {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  followerCount: number;
  isVerified: boolean;
  dominantLanguage: string;
  topSongs: Song[];
  topAlbums: AlbumSummary[];
}

export interface HomeFeed {
  trendingSongs: Song[];
  trendingAlbums: AlbumSummary[];
  charts: PlaylistSummary[];
  topPlaylists: PlaylistSummary[];
  newAlbums: AlbumSummary[];
  languages: string[];
}

export interface SearchResults {
  songs: Song[];
  albums: AlbumSummary[];
  playlists: PlaylistSummary[];
  artists: ArtistSummary[];
  totalSongs: number;
}

export interface LyricsResponse {
  songId: string;
  available: boolean;
  lines: string[];
  copyright: string;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description: string;
  coverImage: string;
  songs: Song[];
  createdAt: number;
  updatedAt: number;
  isSmart?: boolean;
  smartKey?: 'favorites' | 'chill' | 'focus' | 'energy';
}

export interface OfflineTrackRecord {
  songId: string;
  song: Song;
  quality: AudioQuality;
  sizeBytes: number;
  downloadedAt: number;
  mimeType: string;
}

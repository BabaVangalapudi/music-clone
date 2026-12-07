import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'stream';
import {
  getAlbumById,
  getArtistById,
  getHomeFeed,
  getLyricsById,
  getPlaylistById,
  getSongById,
  getSongSuggestions,
  isAllowedSaavnCdnUrl,
  sanitizeLanguages,
  searchCatalog,
  validateId,
} from './server/jiosaavn.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_QUALITIES = new Set(['96', '160', '320']);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Home Discovery Feed
  app.get('/api/saavn/home', async (req, res) => {
    try {
      const languages = sanitizeLanguages(
        typeof req.query.languages === 'string' ? req.query.languages : undefined
      );
      const feed = await getHomeFeed(languages);
      res.json(feed);
    } catch (error) {
      console.error('Home feed error:', error);
      res.status(502).json({ error: 'Unable to load music catalog right now.' });
    }
  });

  // Search Catalog
  app.get('/api/saavn/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }
      const page = Math.min(Math.max(Number.parseInt(String(req.query.page ?? '1'), 10) || 1, 1), 20);
      const limit = Math.min(Math.max(Number.parseInt(String(req.query.limit ?? '20'), 10) || 20, 1), 30);
      const results = await searchCatalog(q, page, limit);
      res.json(results);
    } catch (error) {
      console.error('Search error:', error);
      res.status(502).json({ error: 'Search request failed. Please try again.' });
    }
  });

  // Song Details
  app.get('/api/saavn/songs/:id', async (req, res) => {
    const songId = validateId(req.params.id);
    if (!songId) {
      res.status(400).json({ error: 'Invalid song identifier.' });
      return;
    }
    try {
      const song = await getSongById(songId);
      if (!song) {
        res.status(404).json({ error: 'Song not found.' });
        return;
      }
      res.json(song);
    } catch (error) {
      console.error('Song detail error:', error);
      res.status(502).json({ error: 'Unable to fetch song metadata.' });
    }
  });

  // Album Details
  app.get('/api/saavn/albums/:id', async (req, res) => {
    const albumId = validateId(req.params.id);
    if (!albumId) {
      res.status(400).json({ error: 'Invalid album identifier.' });
      return;
    }
    try {
      const album = await getAlbumById(albumId);
      if (!album) {
        res.status(404).json({ error: 'Album not found.' });
        return;
      }
      res.json(album);
    } catch (error) {
      console.error('Album detail error:', error);
      res.status(502).json({ error: 'Unable to fetch album details.' });
    }
  });

  // Playlist Details
  app.get('/api/saavn/playlists/:id', async (req, res) => {
    const playlistId = validateId(req.params.id);
    if (!playlistId) {
      res.status(400).json({ error: 'Invalid playlist identifier.' });
      return;
    }
    try {
      const playlist = await getPlaylistById(playlistId);
      if (!playlist) {
        res.status(404).json({ error: 'Playlist not found.' });
        return;
      }
      res.json(playlist);
    } catch (error) {
      console.error('Playlist detail error:', error);
      res.status(502).json({ error: 'Unable to fetch playlist details.' });
    }
  });

  // Artist Details
  app.get('/api/saavn/artists/:id', async (req, res) => {
    const artistId = validateId(req.params.id);
    if (!artistId) {
      res.status(400).json({ error: 'Invalid artist identifier.' });
      return;
    }
    try {
      const artist = await getArtistById(artistId);
      if (!artist) {
        res.status(404).json({ error: 'Artist not found.' });
        return;
      }
      res.json(artist);
    } catch (error) {
      console.error('Artist detail error:', error);
      res.status(502).json({ error: 'Unable to fetch artist details.' });
    }
  });

  // Lyrics
  app.get('/api/saavn/lyrics/:id', async (req, res) => {
    const songId = validateId(req.params.id);
    if (!songId) {
      res.status(400).json({ error: 'Invalid song identifier.' });
      return;
    }
    try {
      const lyrics = await getLyricsById(songId);
      res.json(lyrics);
    } catch (error) {
      console.error('Lyrics error:', error);
      res.status(502).json({ error: 'Unable to fetch lyrics.' });
    }
  });

  // Song Recommendations / Up Next Suggestions
  app.get('/api/saavn/suggestions/:id', async (req, res) => {
    const songId = validateId(req.params.id);
    if (!songId) {
      res.status(400).json({ error: 'Invalid song identifier.' });
      return;
    }
    try {
      const songs = await getSongSuggestions(songId);
      res.json({ songs });
    } catch (error) {
      console.error('Suggestions error:', error);
      res.status(502).json({ error: 'Unable to fetch suggestions.' });
    }
  });

  // Server-resolved audio stream & offline download proxy (no client-supplied URLs)
  app.get('/api/saavn/stream/:id', async (req, res) => {
    const songId = validateId(req.params.id);
    if (!songId) {
      res.status(400).json({ error: 'Invalid song identifier.' });
      return;
    }
    const rawQuality = typeof req.query.quality === 'string' ? req.query.quality : '320';
    const quality = ALLOWED_QUALITIES.has(rawQuality) ? rawQuality : '320';

    try {
      const song = await getSongById(songId);
      if (!song || song.downloadUrls.length === 0) {
        res.status(404).json({ error: 'Audio stream unavailable for this track.' });
        return;
      }

      const preferred =
        song.downloadUrls.find((u) => u.quality === quality) ??
        song.downloadUrls[song.downloadUrls.length - 1];

      if (!preferred || !isAllowedSaavnCdnUrl(preferred.url)) {
        res.status(403).json({ error: 'Audio source blocked by security policy.' });
        return;
      }

      const upstreamHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0',
      };
      if (typeof req.headers.range === 'string' && /^bytes=\d*-\d*$/.test(req.headers.range)) {
        upstreamHeaders.Range = req.headers.range;
      }

      const upstream = await fetch(preferred.url, {
        headers: upstreamHeaders,
        redirect: 'error',
        signal: AbortSignal.timeout(30000),
      });

      if (!upstream.ok && upstream.status !== 206) {
        res.status(502).json({ error: 'Upstream audio stream unavailable.' });
        return;
      }

      res.status(upstream.status);
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mp4');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (upstream.body) {
        const nodeStream = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
        nodeStream.on('error', () => {
          if (!res.headersSent) res.status(502).end();
          else res.end();
        });
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      console.error('Audio stream error:', error);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to stream audio.' });
      }
    }
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence server running on http://localhost:${PORT}`);
  });
}

startServer();

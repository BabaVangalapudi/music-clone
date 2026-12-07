import type { AudioQuality, OfflineTrackRecord, Song } from '../types/music';
import { getDownloadProxyUrl } from './api';

const DB_NAME = 'cadence_offline_vault_v1';
const DB_VERSION = 1;
const STORE_TRACKS = 'tracks';

interface StoredTrackRow extends OfflineTrackRecord {
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        const store = db.createObjectStore(STORE_TRACKS, { keyPath: 'songId' });
        store.createIndex('downloadedAt', 'downloadedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open offline database.'));
  });
}

export async function listOfflineTracks(): Promise<OfflineTrackRecord[]> {
  try {
    const db = await openDb();
    return await new Promise<OfflineTrackRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_TRACKS, 'readonly');
      const store = tx.objectStore(STORE_TRACKS);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as StoredTrackRow[]) ?? [];
        const metadataOnly: OfflineTrackRecord[] = rows
          .map(({ blob: _blob, ...meta }) => meta)
          .sort((a, b) => b.downloadedAt - a.downloadedAt);
        resolve(metadataOnly);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getOfflineAudioBlob(songId: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_TRACKS, 'readonly');
      const req = tx.objectStore(STORE_TRACKS).get(songId);
      req.onsuccess = () => {
        const row = req.result as StoredTrackRow | undefined;
        resolve(row?.blob ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function downloadTrackOffline(
  song: Song,
  quality: AudioQuality,
  onProgress?: (percent: number) => void
): Promise<OfflineTrackRecord> {
  const url = getDownloadProxyUrl(song.id, quality);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not download audio (${response.status})`);
  }

  const contentType = response.headers.get('content-type') || 'audio/mp4';
  const contentLength = Number.parseInt(response.headers.get('content-length') || '0', 10) || 0;

  let blob: Blob;
  if (response.body && contentLength > 0) {
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        const copy = new Uint8Array(value.byteLength);
        copy.set(value);
        chunks.push(copy);
        received += value.byteLength;
        onProgress?.(Math.min(99, Math.round((received / contentLength) * 100)));
      }
    }
    blob = new Blob(chunks, { type: contentType });
  } else {
    onProgress?.(40);
    blob = await response.blob();
  }

  const record: StoredTrackRow = {
    songId: song.id,
    song,
    quality,
    sizeBytes: blob.size,
    downloadedAt: Date.now(),
    mimeType: blob.type || contentType,
    blob,
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save track offline.'));
  });

  onProgress?.(100);
  const { blob: _blob, ...meta } = record;
  return meta;
}

export async function removeOfflineTrack(songId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).delete(songId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to remove offline track.'));
  });
}

export async function clearAllOfflineTracks(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear offline vault.'));
  });
}

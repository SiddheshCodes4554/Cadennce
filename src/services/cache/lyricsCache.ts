export interface CachedLyricsEntry {
  cacheKey: string;
  trackName: string;
  artistName: string;
  albumName?: string;
  syncedLyrics: string | null;
  plainLyrics: string | null;
  provider: string;
  updatedAt: number;
}

const FOUND_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MISS_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const STORAGE_PREFIX = "cadennce:lyrics:";

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

export function normalizeMetadataPart(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildLyricsCacheKey(
  title: string,
  artist: string,
  album?: string
): string {
  return `${normalizeMetadataPart(artist)}::${normalizeMetadataPart(title)}::${normalizeMetadataPart(album ?? "")}`;
}

export function isCacheEntryFresh(entry: CachedLyricsEntry, now = Date.now()): boolean {
  const hasLyrics = Boolean(entry.syncedLyrics || entry.plainLyrics);
  const ttl = hasLyrics ? FOUND_TTL_MS : MISS_TTL_MS;
  return now - entry.updatedAt < ttl;
}

export async function getCachedLyrics(
  cacheKey: string
): Promise<CachedLyricsEntry | null> {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      const rec = await invoke<CachedLyricsEntry | null>("cache_get_lyrics", {
        cacheKey,
      });
      if (rec && isCacheEntryFresh(rec)) return rec;
      return null;
    }

    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STORAGE_PREFIX + cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CachedLyricsEntry;
      if (isCacheEntryFresh(parsed)) return parsed;
      localStorage.removeItem(STORAGE_PREFIX + cacheKey);
    }
  } catch {
    // Cache read errors should never break lyrics retrieval
  }
  return null;
}

export async function saveCachedLyrics(
  entry: CachedLyricsEntry
): Promise<void> {
  try {
    if (isTauriRuntime()) {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("cache_save_lyrics", { record: entry });
      return;
    }

    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_PREFIX + entry.cacheKey, JSON.stringify(entry));
    }
  } catch {
    // Ignore storage quota errors
  }
}

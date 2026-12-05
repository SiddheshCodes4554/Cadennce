import { parseLrc } from "@/engines/lyrics/lrcParser";
import {
  buildLyricsCacheKey,
  getCachedLyrics,
  normalizeMetadataPart,
  saveCachedLyrics,
} from "@/services/cache/lyricsCache";
import type { LyricsStatus, LyricsTimeline, TrackMetadata } from "@/types";

export interface LrclibRecord {
  id: number;
  trackName: string;
  artistName: string;
  albumName?: string | null;
  duration?: number | null;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

export interface LyricsLookupResult {
  status: LyricsStatus;
  timeline: LyricsTimeline | null;
  errorMessage?: string;
  fromCache?: boolean;
}

const LRCLIB_BASE = "https://lrclib.net/api";

/**
 * Strict metadata matching so we never display lyrics from a similarly named
 * song or wrong artist. Returns null if the candidate fails minimum match rules.
 */
export function selectBestLrclibMatch(
  candidates: LrclibRecord[],
  track: Pick<TrackMetadata, "title" | "artist" | "album" | "durationMs">
): LrclibRecord | null {
  const targetTitle = normalizeMetadataPart(track.title);
  const targetArtist = normalizeMetadataPart(track.artist);
  const targetAlbum = normalizeMetadataPart(track.album);
  const targetSec = track.durationMs > 0 ? track.durationMs / 1000 : 0;

  if (!targetTitle || !targetArtist) return null;

  let best: { record: LrclibRecord; score: number } | null = null;

  for (const item of candidates) {
    if (item.instrumental) continue;
    if (!item.syncedLyrics && !item.plainLyrics) continue;

    const candTitle = normalizeMetadataPart(item.trackName ?? "");
    const candArtist = normalizeMetadataPart(item.artistName ?? "");
    const candAlbum = normalizeMetadataPart(item.albumName ?? "");

    // Must match title and artist
    const titleExact = candTitle === targetTitle;
    const titleContains =
      !titleExact &&
      (candTitle.includes(targetTitle) || targetTitle.includes(candTitle));

    const artistExact = candArtist === targetArtist;
    const artistContains =
      !artistExact &&
      (candArtist.includes(targetArtist) || targetArtist.includes(candArtist));

    if ((!titleExact && !titleContains) || (!artistExact && !artistContains)) {
      continue;
    }

    // Reject if duration differs by more than 12 seconds when both are known
    if (targetSec > 0 && item.duration && Math.abs(item.duration - targetSec) > 12) {
      continue;
    }

    let score = 0;
    if (titleExact) score += 50;
    else score += 20;

    if (artistExact) score += 50;
    else score += 25;

    if (targetAlbum && candAlbum === targetAlbum) score += 20;
    if (item.syncedLyrics) score += 25;
    if (targetSec > 0 && item.duration) {
      score += Math.max(0, 15 - Math.abs(item.duration - targetSec));
    }

    if (!best || score > best.score) {
      best = { record: item, score };
    }
  }

  return best?.record ?? null;
}

function buildTimelineFromRaw(
  track: TrackMetadata,
  syncedLyrics: string | null,
  plainLyrics: string | null,
  providerLabel: string
): LyricsTimeline | null {
  const raw = syncedLyrics || plainLyrics;
  if (!raw || !raw.trim()) return null;

  return parseLrc(raw, {
    trackId: track.id,
    durationMs: track.durationMs || 180_000,
    provider: providerLabel,
  });
}

export async function fetchLyricsForTrack(
  track: TrackMetadata,
  fetchImpl: typeof fetch = fetch
): Promise<LyricsLookupResult> {
  const cacheKey = buildLyricsCacheKey(track.title, track.artist, track.album);
  const cached = await getCachedLyrics(cacheKey);
  if (cached) {
    const timeline = buildTimelineFromRaw(
      track,
      cached.syncedLyrics,
      cached.plainLyrics,
      "LRCLIB (Cached)"
    );
    return {
      status: timeline ? "ready" : "unavailable",
      timeline,
      fromCache: true,
    };
  }

  const headers = {
    "User-Agent": "Cadennce/0.1.0 (https://github.com/SiddheshCodes4554/Cadennce)",
  };

  try {
    // 1. Exact endpoint /api/get
    const params = new URLSearchParams({
      track_name: track.title,
      artist_name: track.artist,
    });
    if (track.album) params.set("album_name", track.album);
    if (track.durationMs > 0) {
      params.set("duration", String(Math.round(track.durationMs / 1000)));
    }

    const exactRes = await fetchImpl(`${LRCLIB_BASE}/get?${params.toString()}`, {
      headers,
    });

    if (exactRes.status === 429) {
      return {
        status: "error",
        timeline: null,
        errorMessage: "LRCLIB rate limit reached. Please try again shortly.",
      };
    }

    let matched: LrclibRecord | null = null;

    if (exactRes.ok) {
      const data = (await exactRes.json()) as LrclibRecord;
      matched = selectBestLrclibMatch([data], track);
    }

    // 2. Fallback to /api/search if exact lookup didn't yield a verified match
    if (!matched) {
      const searchParams = new URLSearchParams({
        track_name: track.title,
        artist_name: track.artist,
      });
      const searchRes = await fetchImpl(
        `${LRCLIB_BASE}/search?${searchParams.toString()}`,
        { headers }
      );
      if (searchRes.status === 429) {
        return {
          status: "error",
          timeline: null,
          errorMessage: "LRCLIB rate limit reached. Please try again shortly.",
        };
      }
      if (searchRes.ok) {
        const list = (await searchRes.json()) as LrclibRecord[];
        matched = selectBestLrclibMatch(list, track);
      }
    }

    const syncedLyrics = matched?.syncedLyrics ?? null;
    const plainLyrics = matched?.plainLyrics ?? null;

    await saveCachedLyrics({
      cacheKey,
      trackName: track.title,
      artistName: track.artist,
      albumName: track.album || undefined,
      syncedLyrics,
      plainLyrics,
      provider: "lrclib",
      updatedAt: Date.now(),
    });

    const timeline = buildTimelineFromRaw(
      track,
      syncedLyrics,
      plainLyrics,
      "LRCLIB"
    );

    return {
      status: timeline ? "ready" : "unavailable",
      timeline,
      fromCache: false,
    };
  } catch (err) {
    return {
      status: "error",
      timeline: null,
      errorMessage:
        err instanceof Error ? err.message : "Failed to reach LRCLIB.",
    };
  }
}

import { describe, expect, it, vi } from "vitest";
import {
  mapGsmtcSnapshot,
  type RawGsmtcSnapshot,
} from "@/services/music/windowsProvider";
import { DevelopmentSampleProvider } from "@/services/music/sampleProvider";
import {
  fetchLyricsForTrack,
  selectBestLrclibMatch,
  type LrclibRecord,
} from "@/services/lyrics/lrclibProvider";
import {
  buildLyricsCacheKey,
  isCacheEntryFresh,
} from "@/services/cache/lyricsCache";
import type { TrackMetadata } from "@/types";

describe("Windows GSMTC Metadata Mapping", () => {
  it("maps a connected Spotify GSMTC snapshot with artwork and controls", () => {
    const raw: RawGsmtcSnapshot = {
      connected: true,
      appId: "Spotify.exe",
      sourceApp: "Spotify",
      title: "Midnight City",
      artist: "M83",
      album: "Hurry Up, We're Dreaming",
      artworkDataUrl: "data:image/png;base64,AAA=",
      status: "playing",
      positionMs: 42_000,
      durationMs: 243_000,
      controls: {
        play: true,
        pause: true,
        next: true,
        previous: true,
        seek: false,
      },
      sessions: [
        {
          appId: "Spotify.exe",
          displayName: "Spotify",
          status: "playing",
          isActive: true,
        },
        {
          appId: "chrome.exe",
          displayName: "Google Chrome",
          status: "paused",
          isActive: false,
        },
      ],
    };

    const mapped = mapGsmtcSnapshot(raw);
    expect(mapped.connectionStatus).toBe("connected");
    expect(mapped.track?.title).toBe("Midnight City");
    expect(mapped.track?.artist).toBe("M83");
    expect(mapped.track?.artworkDataUrl).toBe("data:image/png;base64,AAA=");
    expect(mapped.track?.isSampleData).toBe(false);
    expect(mapped.sessions).toHaveLength(2);
    expect(mapped.controls.seek).toBe(false);
  });

  it("handles no active session and missing metadata gracefully", () => {
    const raw: RawGsmtcSnapshot = {
      connected: false,
      appId: null,
      sourceApp: null,
      title: null,
      artist: null,
      album: null,
      artworkDataUrl: null,
      status: "stopped",
      positionMs: 0,
      durationMs: 0,
      controls: {
        play: false,
        pause: false,
        next: false,
        previous: false,
        seek: false,
      },
      sessions: [],
    };

    const mapped = mapGsmtcSnapshot(raw);
    expect(mapped.connectionStatus).toBe("no-session");
    expect(mapped.track).toBeNull();
  });
});

describe("Development Sample Provider", () => {
  it("supports play, pause, track switching, and seeking", async () => {
    const provider = new DevelopmentSampleProvider();
    const initial = await provider.getCurrentTrack();
    expect(initial?.isSampleData).toBe(true);

    await provider.pause();
    expect((await provider.getPlaybackState()).status).toBe("paused");

    await provider.play();
    expect((await provider.getPlaybackState()).status).toBe("playing");

    await provider.next();
    const nextTrack = await provider.getCurrentTrack();
    expect(nextTrack?.id).not.toBe(initial?.id);

    await provider.seek(5000);
    expect((await provider.getPlaybackState()).positionMs).toBe(5000);
  });
});

describe("LRCLIB Strict Matching & Retrieval", () => {
  const sampleTrack: TrackMetadata = {
    id: "test-1",
    title: "Midnight Echoes",
    artist: "Soren Vale",
    album: "Glass Horizon",
    year: "2026",
    durationMs: 42_000,
    artworkGradient: "",
    accentColor: "#f59e0b",
    secondaryColor: "#fb7185",
    sourceLabel: "Spotify",
    isSampleData: false,
  };

  it("rejects mismatched artist or duration and prefers exact synced match", () => {
    const candidates: LrclibRecord[] = [
      {
        id: 1,
        trackName: "Midnight Echoes",
        artistName: "Different Artist",
        duration: 42,
        syncedLyrics: "[00:01.00] Wrong artist",
      },
      {
        id: 2,
        trackName: "Midnight Echoes",
        artistName: "Soren Vale",
        albumName: "Glass Horizon",
        duration: 42,
        syncedLyrics: "[00:01.00] City lights dissolve",
      },
    ];

    const best = selectBestLrclibMatch(candidates, sampleTrack);
    expect(best?.id).toBe(2);
  });

  it("retrieves synced lyrics via LRCLIB and parses them cleanly", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 99,
        trackName: "Midnight Echoes",
        artistName: "Soren Vale",
        albumName: "Glass Horizon",
        duration: 42,
        syncedLyrics: "[00:01.00] City lights dissolve\n[00:05.00] In the rain",
      }),
    });

    const result = await fetchLyricsForTrack(
      sampleTrack,
      mockFetch as unknown as typeof fetch
    );
    expect(result.status).toBe("ready");
    expect(result.timeline?.timingPrecision).toBe("estimated");
    expect(result.timeline?.lines).toHaveLength(2);
  });

  it("handles rate limits (429) without crashing", async () => {
    const rateTrack = { ...sampleTrack, id: "test-429", title: "Rate Limited Song" };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
    });

    const result = await fetchLyricsForTrack(
      rateTrack,
      mockFetch as unknown as typeof fetch
    );
    expect(result.status).toBe("error");
    expect(result.errorMessage).toContain("rate limit");
  });
});

describe("Lyrics Cache Key & TTL", () => {
  it("normalizes metadata for deterministic cache keys and validates TTL", () => {
    const k1 = buildLyricsCacheKey("Midnight Echoes (Remastered)", "Soren Vale", "Glass Horizon");
    const k2 = buildLyricsCacheKey("Midnight Echoes", "Soren Vale", "Glass Horizon");
    expect(k1).toBe(k2);

    const fresh = isCacheEntryFresh({
      cacheKey: k1,
      trackName: "Midnight Echoes",
      artistName: "Soren Vale",
      syncedLyrics: "[00:01.00] Test",
      plainLyrics: null,
      provider: "lrclib",
      updatedAt: Date.now() - 1000,
    });
    expect(fresh).toBe(true);
  });
});

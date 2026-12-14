import { afterEach, describe, expect, it, vi } from "vitest";
import { providers } from "./providers";
import { normalizeLyrics, parseTime } from "./formats";
import { rankCandidates, scoreCandidate } from "./scoring";
import { searchLyrics } from "./search";
import { benchmarkTracks } from "./benchmark";
import { getTimelineSnapshot } from "@/engines/lyrics/timeline";
import type { Candidate, LyricsProvider } from "./contracts";

const query = { id: "track", title: "Signals", artist: "Singer", album: "Night", durationMs: 180_000 };
const lrc = "[00:10.00] First line\n[01:30.00] Second line";
const raw: Candidate = {
  provider: "lrclib", attribution: "LRCLIB", title: query.title, artist: query.artist,
  album: query.album, format: "lrc", content: lrc, retrievedAt: 1, durationMs: 180_000,
};
const headers = new AbortController().signal;

afterEach(() => vi.unstubAllGlobals());

describe("documented anonymous provider adapters", () => {
  it("uses LRCLIB search after an exact miss", async () => {
    const get = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce([
      { id: 2, trackName: "Signals", artistName: "Singer", albumName: "Night", duration: 180, syncedLyrics: lrc },
      { id: "bad" },
    ]);
    const results = await providers[0].search(query, headers, get);
    expect(get.mock.calls.map(call => call[0])).toEqual([
      "https://lrclib.net/api/get?track_name=Signals&artist_name=Singer&album_name=Night&duration=180",
      "https://lrclib.net/api/search?track_name=Signals&artist_name=Singer",
    ]);
    expect(results).toHaveLength(1);
    expect(results[0].providerTrackId).toBe("2");
  });

  it("keeps Unison's independent recording metadata", async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: {
      id: 7, song: "Signals", artist: "Singer", album: "Night", duration: 180, isrc: "AA0123456789",
      format: "ttml", lyrics: "<tt />",
    } });
    const [candidate] = await providers[1].search(query, headers, get);
    expect(candidate).toMatchObject({ provider: "unison", format: "ttml", isrc: "AA0123456789", durationMs: 180_000 });
  });

  it.each([["qq", "qrc"], ["kugou", "lrc"]])("uses Better Lyrics %s with attribution", async (provider, format) => {
    const adapter = providers.find(item => item.id === "better-" + provider)!;
    const get = vi.fn().mockResolvedValue({ provider, lyrics: lrc });
    const [result] = await adapter.search(query, headers, get);
    expect(get).toHaveBeenCalledWith(expect.stringContaining("/" + provider + "/getLyrics?"), headers);
    expect(result).toMatchObject({ format, requestMatched: true, title: "Signals" });
    expect(await adapter.search({ ...query, durationMs: 0 }, headers, get)).toEqual([]);
  });
});

describe("timing normalization and recording selection", () => {
  it("keeps LRC lines native and word interpolation estimated during mid-song starts and seeks", () => {
    const { timeline, quality } = normalizeLyrics(raw, query);
    expect(quality).toBe("line");
    expect(getTimelineSnapshot(timeline, 95_000).activeLine?.text).toBe("Second line");
    expect(getTimelineSnapshot(timeline, 12_000).activeLine?.text).toBe("First line");
    expect(timeline.lines[1].words.every(word => word.isEstimated)).toBe(true);
  });
  it("keeps native QQ word timings in multiline QRC XML attributes", () => {
    const firstLine = "[90000,1200]One(90000,400) word(90400,800)";
    const secondLine = "[93000,600]Next(93000,600)";
    const content = `<Qrc><Lyric_1 LyricContent="[ti:Signals]\r\n${firstLine}\n${secondLine}" /></Qrc>`;
    vi.stubGlobal("DOMParser", class {
      parseFromString(text: string) {
        // Model XML attribute newline normalization, including character references.
        const value = /LyricContent="([^"]*)"/.exec(text)?.[1]
          .replace(/\r\n?|\n/g, " ").replace(/&#10;/g, "\n");
        return {
          getElementsByTagNameNS: () => [],
          getElementsByTagName: () => [{ hasAttribute: () => true, getAttribute: () => value }],
        };
      }
    });
    const result = normalizeLyrics({ ...raw, format: "qrc", content }, query);
    expect(result.quality).toBe("word");
    expect(result.timeline.lines.map(line => line.text)).toEqual(["One word", "Next"]);
    expect(result.timeline.lines[0].words[1]).toMatchObject({ startTime: 90400, endTime: 91200, isEstimated: false });
  });
  it("keeps QRC and Lyricsfile absolute starts and explicit ends", () => {
    const qrc = normalizeLyrics({ ...raw, format: "qrc", content: "[90000,1200]One(90000,400) word(90400,800)" }, query);
    expect(qrc.timeline.lines[0].words[1]).toMatchObject({ startTime: 90400, endTime: 91200, isEstimated: false });
    const yaml = normalizeLyrics({ ...raw, format: "lyricsfile", content: [
      "version: '1.0'", "lines:", "  - text: One word", "    words:", "      - text: 'One '", "        start_ms: 90000",
      "        end_ms: 90400", "      - text: word", "        start_ms: 90400", "    start_ms: 90000", "    end_ms: 91200",
    ].join("\n") }, query);
    expect(yaml.quality).toBe("word");
    expect(yaml.timeline.lines[0].words[0].text).toBe("One ");
    expect(yaml.timeline.lines[0].words[1]).toMatchObject({ startTime: 90400, endTime: 91200, endEstimated: true });
    expect(parseTime("01:30.125")).toBe(90125);
  });
  it("rejects version and duration mismatches and handles Indic titles", () => {
    expect(scoreCandidate({ ...raw, title: "Signals (Remix)" }, query).reason).toContain("version");
    expect(scoreCandidate({ ...raw, durationMs: 192_000 }, query).reason).toContain("duration");
    const hindi = { ...query, title: "तेरे लिए", artist: "आतिफ़ असलम" };
    expect(scoreCandidate({ ...raw, title: hindi.title, artist: hindi.artist }, hindi).score).toBeGreaterThan(0);
  });
  it("marks duplicated lyrics and retains the better documented source", () => {
    const [selected, duplicate] = rankCandidates([{ ...raw, provider: "unison" }, raw], query);
    expect(selected.metadata.provider).toBe("lrclib");
    expect(duplicate.reason).toContain("Duplicate");
  });
});

describe("coordinator", () => {
  it("uses fresh cache then stale cache during an outage", async () => {
    const entries = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (key: string, value: string) => entries.set(key, value),
      getItem: (key: string) => entries.get(key) ?? null });
    const provider = { id: "cache-test", search: vi.fn().mockResolvedValueOnce([raw]).mockRejectedValue(new Error("offline")) };
    expect((await searchLyrics(query, { registry: [provider] })).fromCache).toBeUndefined();
    expect((await searchLyrics({ ...query, id: "second" }, { registry: [provider] })).timeline?.trackId).toBe("second");
    expect(provider.search).toHaveBeenCalledTimes(1);
    expect((await searchLyrics(query, { registry: [provider], maxAgeMs: 0 })).fromCache).toBe("stale");
  });

  it("honors rate-limit cooldown while another provider succeeds", async () => {
    const limited: LyricsProvider = { id: "limited", async search(_query, signal, get) {
      await get("https://example.invalid/lyrics", signal);
      return [];
    } };
    const fetchImpl = vi.fn().mockResolvedValue(new Response("", { status: 429, headers: { "Retry-After": "40" } }));
    const options = { fetchImpl, registry: [limited, { id: "working", search: async () => [raw] }] };
    expect((await searchLyrics(query, options)).status).toBe("ready");
    expect((await searchLyrics(query, options)).diagnostics[0].result).toBe("cooldown");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects stale results after a track lookup is cancelled", async () => {
    const controller = new AbortController();
    const old = searchLyrics(query, { signal: controller.signal, registry: [{ id: "old", search: async () => {
      controller.abort();
      return [raw];
    } }] });
    await expect(old).rejects.toMatchObject({ name: "AbortError" });
    const current = await searchLyrics({ ...query, id: "new" }, { registry: [{ id: "new", search: async () => [raw] }] });
    expect(current.timeline?.trackId).toBe("new");
  });

  it("exercises all benchmark inputs against deterministic match and mismatch fixtures", async () => {
    expect(benchmarkTracks.length).toBeGreaterThanOrEqual(30);
    for (const { query: item } of benchmarkTracks) {
      const valid = { ...raw, title: item.title, artist: item.artist, album: item.album, durationMs: item.durationMs };
      const fixture = { id: "benchmark-fixture", search: async () => [{ ...valid, title: "Unrelated fixture" }, valid] };
      const found = await searchLyrics(item, { fresh: true, registry: [fixture], includeCandidates: true });
      expect(found.selected?.metadata.title).toBe(item.title);
      expect(found.candidates[1].reason).toBe("Different song title");
    }
  });
});

describe("word timing upgrades", () => {
  const lines = "[00:10.00]First line\n[00:30.00]Middle line\n[01:30.00]Last line";
  const timed = "[00:10.00]<00:10.00>First <00:11.00>line\n[00:30.00]<00:30.00>Middle <00:31.00>line\n[01:30.00]<01:30.00>Last <01:31.00>line";
  it("checks request-only word lyrics against independent recording cues", () => {
    const reference = {...raw, content:lines};
    const words = {...raw, provider:"better-kugou", durationMs:undefined, requestMatched:true, content:timed};
    expect(rankCandidates([reference,words],query)[0].quality).toBe("word");
    expect(rankCandidates([reference,{...words,content:timed.replace("Middle","Wrong")}],query)[0].quality).toBe("line");
  });

  it("rechecks line results after six hours and keeps a stronger word cache", async () => {
    const entries = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (key: string, value: string) => entries.set(key, value),
      getItem: (key: string) => entries.get(key) ?? null });
    const provider = { id:"upgrade-test", search:vi.fn().mockResolvedValueOnce([raw])
      .mockResolvedValueOnce([{...raw,content:timed,provider:"unison"}]).mockResolvedValue([raw]) };
    const registry = [provider];
    const now = Date.now();
    const clock = vi.spyOn(Date,"now").mockReturnValue(now);
    try {
      expect((await searchLyrics(query,{registry})).selected?.quality).toBe("line");
      clock.mockReturnValue(now + 7*3600000);
      expect((await searchLyrics(query,{registry})).selected?.quality).toBe("word");
      clock.mockReturnValue(now + 14*3600000);
      expect((await searchLyrics(query,{registry})).fromCache).toBe("fresh");
      expect((await searchLyrics(query,{registry,fresh:true})).selected?.quality).toBe("word");
      expect(provider.search).toHaveBeenCalledTimes(3);
    } finally { clock.mockRestore(); }
  });
});

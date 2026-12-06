import type { Candidate, LyricsFormat, LyricsProvider, LyricsQuery } from "./contracts";
import { rankCandidates } from "./scoring";

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const str = (value: unknown) => typeof value === "string" ? value.trim() : "";
const duration = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value > 0 ? value * 1000 : undefined;

function variants(base: Omit<Candidate, "format" | "content">, entries: [LyricsFormat, unknown][]): Candidate[] {
  return entries.flatMap(([format, content]) => str(content)
    ? [{ ...base, format, content: content as string }] : []);
}

export const lrclib: LyricsProvider = {
  id: "lrclib",
  async search(query, signal, request) {
    const params = new URLSearchParams({ track_name: query.title, artist_name: query.artist });
    const exact = new URLSearchParams(params);
    if (query.album) exact.set("album_name", query.album);
    if (query.durationMs > 0) exact.set("duration", String(Math.round(query.durationMs / 1000)));
    const convert = (value: unknown) => {
      const row = record(value);
      if (row.instrumental === true || typeof row.id !== "number" || !str(row.trackName) || !str(row.artistName)) return [];
      return variants({
        provider: "lrclib", attribution: "LRCLIB", providerTrackId: String(row.id),
        title: str(row.trackName), artist: str(row.artistName), album: str(row.albumName),
        durationMs: duration(row.duration), isrc: str(row.isrc), retrievedAt: Date.now(),
      }, [["lyricsfile", row.lyricsfile], ["lrc", row.syncedLyrics], ["plain", row.plainLyrics]]);
    };
    const primary = convert(await request("https://lrclib.net/api/get?" + exact, signal, true));
    const accepted = rankCandidates(primary, query).find(item => !item.reason && item.timeline);
    if (accepted?.quality === "line" || accepted?.quality === "word") return primary;
    try {
      const found = await request("https://lrclib.net/api/search?" + params, signal, true);
      return [...primary, ...(Array.isArray(found) ? found.slice(0, 20).flatMap(convert) : [])];
    } catch (error) {
      if (!accepted || signal.aborted) throw error;
      return primary;
    }
  },
};

export const unison: LyricsProvider = {
  id: "unison",
  async search(query, signal, request) {
    const params = new URLSearchParams({ song: query.title, artist: query.artist });
    if (query.album) params.set("album", query.album);
    if (query.durationMs) params.set("duration", String(Math.round(query.durationMs / 1000)));
    if (query.isrc) params.set("isrc", query.isrc);
    const response = record(await request("https://unison.betterlyrics.org/lyrics?" + params, signal));
    const row = record(response.data);
    if (response.success !== true || !str(row.song) || !str(row.artist)) return [];
    const format = str(row.format);
    if (format !== "ttml" && format !== "plain" && format !== "lrc") return [];
    return variants({
      provider: "unison", attribution: "Unison", providerTrackId: row.id == null ? undefined : String(row.id),
      title: str(row.song), artist: str(row.artist), album: str(row.album), durationMs: duration(row.duration),
      isrc: str(row.isrc), language: str(row.language), nativeSyllables: row.syncType === "richsync",
      retrievedAt: Date.now(),
    }, [[format, row.lyrics]]);
  },
};

function better(upstream: "qq" | "kugou", format: LyricsFormat, attribution: string): LyricsProvider {
  const id = "better-" + upstream;
  return {
    id,
    async search(query: LyricsQuery, signal, request) {
      // The response has no independent recording metadata. Require a fully specified query.
      if (!query.album || !query.durationMs) return [];
      const params = new URLSearchParams({
        s: query.title, a: query.artist, al: query.album, d: String(Math.round(query.durationMs / 1000)),
      });
      const row = record(await request("https://api.betterlyrics.org/" + upstream + "/getLyrics?" + params, signal));
      if (row.provider !== upstream) return [];
      return variants({
        provider: id, attribution, title: query.title, artist: query.artist, album: query.album,
        requestMatched: true, retrievedAt: Date.now(),
      }, [[format, row.lyrics]]);
    },
  };
}

export const providers = [lrclib, unison, better("qq", "qrc", "Better Lyrics · QQ Music"), better("kugou", "lrc", "Better Lyrics · KuGou")];

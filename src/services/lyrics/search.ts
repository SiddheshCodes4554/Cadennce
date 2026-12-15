import { buildLyricsCacheKey, getCachedLyrics, saveCachedLyrics } from "@/services/cache/lyricsCache";
import type { LyricsStatus, LyricsTimeline } from "@/types";
import type { JsonRequest, LyricsProvider, LyricsQuery, ScoredCandidate } from "./contracts";
import { providers } from "./providers";
import { rankCandidates, scoreCandidate } from "./scoring";
import { isLinuxDesktop, linuxRequest } from "@/services/linuxDesktop";

const CACHE_VERSION = 1;
const LINE_REFRESH_MS = 6 * 60 * 60 * 1000;
const FRESH_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY = 2_000_000;
const MAX_CONCURRENT = 3;
const queue: (() => void)[] = [];
const cooldown = new Map<string, { until: number; failures: number }>();
let active = 0;

async function withSlot<T>(signal: AbortSignal, operation: () => Promise<T>): Promise<T> {
  await new Promise<void>((resolve, reject) => {
    const enter = () => {
      signal.removeEventListener("abort", cancel);
      if (signal.aborted) { reject(signal.reason); return; }
      active++;
      resolve();
    };
    const cancel = () => {
      const index = queue.indexOf(enter);
      if (index >= 0) queue.splice(index, 1);
      reject(signal.reason);
    };
    if (signal.aborted) { reject(signal.reason); return; }
    if (active < MAX_CONCURRENT) enter();
    else {
      signal.addEventListener("abort", cancel, { once: true });
      queue.push(enter);
    }
  });
  try { return await operation(); }
  finally { active--; queue.shift()?.(); }
}

class HttpError extends Error {
  constructor(public status: number, public retryMs: number) { super("HTTP " + status); }
}

function httpError(status: number, retry?: string | null) {
  const delay = !retry ? 0 : /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
  return new HttpError(status, Number.isFinite(delay) ? Math.max(0, delay) : 0);
}

const linuxLyrics: JsonRequest = async (url, signal) => {
  const response = await linuxRequest<{status: number; body?: string; retryAfter?: string}>("lyrics", {url}, signal);
  if (response.status === 404) return null;
  if (response.status !== 200) throw httpError(response.status, response.retryAfter);
  if (!response.body) throw new Error("Provider returned an empty response");
  return JSON.parse(response.body);
};

function requestWith(fetchImpl: typeof fetch): JsonRequest {
  return async (url, signal, identify) => {
    const response = await fetchImpl(url, {
      signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
      headers: identify ? { "User-Agent": "Cadennce/0.1 (+https://github.com/SiddheshCodes4554/Cadennce)" } : undefined,
    });
    if (response.status === 404) return null;
    if (!response.ok) {
      throw httpError(response.status, response.headers.get("Retry-After"));
    }
    if (Number(response.headers.get("Content-Length")) > MAX_BODY) {
      await response.body?.cancel();
      throw new Error("Provider response exceeds the size limit");
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error("Provider returned an empty response");
    const decoder = new TextDecoder();
    let raw = "";
    let total = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BODY) throw new Error("Provider response exceeds the size limit");
        raw += decoder.decode(value, { stream: true });
      }
      return JSON.parse(raw + decoder.decode());
    } finally {
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
  };
}

export interface ProviderDiagnostic {
  provider: string;
  latencyMs: number;
  result: "ok" | "empty" | "error" | "cooldown" | "timeout";
  detail?: string;
}

export interface SearchResult {
  status: LyricsStatus;
  timeline: LyricsTimeline | null;
  selected?: ScoredCandidate;
  candidates: ScoredCandidate[];
  diagnostics: ProviderDiagnostic[];
  selectionReason?: string;
  fromCache?: "fresh" | "stale";
  errorMessage?: string;
}

const keyFor = (q: LyricsQuery) => "lyrics-engine:" + CACHE_VERSION + ":" +
  JSON.stringify([q.title, q.artist, q.album, q.durationMs, q.isrc, q.language].map(part =>
    typeof part === "string" ? part.normalize("NFKC").toLowerCase().trim() : part));

function fromSelection(selected: ScoredCandidate, query: LyricsQuery): LyricsTimeline | null {
  if (!selected.timeline) return null;
  const timeline = selected.timeline;
  const primary = timeline.lines.filter(line => !line.background);
  return { ...timeline, trackId: query.id, lines: primary.length ? primary : timeline.lines };
}

export async function searchLyrics(query: LyricsQuery, options: {
  signal?: AbortSignal;
  fresh?: boolean;
  maxAgeMs?: number;
  fetchImpl?: typeof fetch;
  registry?: LyricsProvider[];
  includeCandidates?: boolean;
} = {}): Promise<SearchResult> {
  const signal = options.signal ?? new AbortController().signal;
  const base = { candidates: [], diagnostics: [] };
  signal.throwIfAborted();
  if (!query.title.trim() || !query.artist.trim()) return { ...base, status: "unavailable", timeline: null };
  const key = keyFor(query);
  signal.throwIfAborted();
  const cached = await getCachedLyrics(key, true);
  signal.throwIfAborted();
  let saved: ScoredCandidate | undefined;
  if (cached?.syncedLyrics) {
    try {
      const envelope = JSON.parse(cached.syncedLyrics);
      if (envelope.version === CACHE_VERSION && Array.isArray(envelope.selected?.timeline?.lines)) saved = envelope.selected;
    } catch { /* re-fetch incompatible cache entries */ }
  }
  const native = (item?: ScoredCandidate) => item?.quality === "word" || item?.quality === "syllable";
  const maxAge = options.maxAgeMs ?? (native(saved) ? FRESH_MS : LINE_REFRESH_MS);
  if (!options.fresh && saved && cached && Date.now() - cached.updatedAt < maxAge) {
    return { ...base, status: "ready", selected: saved, timeline: fromSelection(saved, query), fromCache: "fresh", selectionReason: "Fresh cache for this recording" };
  }

  const request = isLinuxDesktop && !options.fetchImpl ? linuxLyrics : requestWith(options.fetchImpl ?? fetch);
  const results = await Promise.all((options.registry ?? providers).map(async provider => {
    const started = performance.now();
    const previous = cooldown.get(provider.id);
    const status = (result: ProviderDiagnostic["result"], detail?: string): ProviderDiagnostic =>
      ({ provider: provider.id, latencyMs: Math.round(performance.now() - started), result, detail });
    if (previous && previous.until > Date.now()) return { rows: [], diagnostic: status("cooldown") };
    // WebKitGTK builds without AbortSignal.any still support AbortController.
    const controller = new AbortController();
    const requestSignal = controller.signal;
    const cancel = () => controller.abort(signal.reason);
    signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const rows = await withSlot(requestSignal, () => provider.search(query, requestSignal, request));
      cooldown.delete(provider.id);
      return { rows, diagnostic: status(rows.length ? "ok" : "empty") };
    } catch (error) {
      if (signal.aborted) throw signal.reason;
      const failures = (previous?.failures ?? 0) + 1;
      const delay = error instanceof HttpError && error.retryMs > 0 ? error.retryMs : Math.min(60_000, 1000 * 2 ** Math.min(failures, 6));
      cooldown.set(provider.id, { failures, until: Date.now() + delay });
      return { rows: [], diagnostic: status(requestSignal.aborted ? "timeout" : "error", error instanceof Error ? error.message : "Provider failed") };
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }
  }));
  signal.throwIfAborted();
  const candidates = rankCandidates(results.flatMap(result => result.rows), query);
  const diagnostics = results.map(result => result.diagnostic);
  const selected = candidates.find(candidate => candidate.timeline && !candidate.reason);
  if (saved && native(saved) && selected && !native(selected) && saved.score >= selected.score) {
    return { status: "ready", timeline: fromSelection(saved, query), selected: saved, diagnostics,
      candidates: options.includeCandidates ? candidates : [], fromCache: "stale",
      selectionReason: "Kept a stronger cached word-timed recording" };
  }
  if (selected) {
    // Unison documents client caching. Preserve existing LRCLIB local-cache behavior.
    const persistable = candidates.find(candidate => candidate.timeline && !candidate.reason &&
      (candidate.metadata.provider === "unison" || candidate.metadata.provider === "lrclib"));
    if (persistable) {
      await saveCachedLyrics({
        cacheKey: key, trackName: query.title, artistName: query.artist, albumName: query.album,
        syncedLyrics: JSON.stringify({ version: CACHE_VERSION, selected: persistable }), plainLyrics: null,
        provider: persistable.metadata.provider, updatedAt: persistable === selected ? Date.now() : 0,
      });
    }
    signal.throwIfAborted();
    return { status: "ready", timeline: fromSelection(selected, query), selected, diagnostics,
      candidates: options.includeCandidates ? candidates : [],
      selectionReason: "Highest scoring eligible recording and timing match" };
  }
  if (!saved && /^[a-z\d\s.'’&-]+$/i.test(query.title) && /^[a-z\d\s.'’&-]+$/i.test(query.artist)) {
    const legacy = await getCachedLyrics(buildLyricsCacheKey(query.title, query.artist, query.album), true);
    signal.throwIfAborted();
    const raw = legacy?.syncedLyrics || legacy?.plainLyrics;
    if (legacy && raw && legacy.albumName === (query.album || undefined)) {
      const old = scoreCandidate({
        provider: "lrclib", attribution: "LRCLIB (legacy cache)",
        title: legacy.trackName, artist: legacy.artistName, album: legacy.albumName,
        format: legacy.syncedLyrics ? "lrc" : "plain", content: raw, retrievedAt: legacy.updatedAt,
      }, query);
      if (old.timeline && !old.reason) saved = old;
    }
  }
  if (saved) return { status: "ready", timeline: fromSelection(saved, query), selected: saved, candidates, diagnostics,
    fromCache: "stale", selectionReason: "No current provider result passed the recording checks" };
  const failed = diagnostics.some(item => ["error", "timeout", "cooldown"].includes(item.result));
  return { status: failed ? "error" : "unavailable", timeline: null, candidates, diagnostics,
    errorMessage: failed ? "Lyrics sources are temporarily unavailable or returned no match." : undefined };
}

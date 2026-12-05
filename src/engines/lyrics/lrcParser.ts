import type {
  LyricLine,
  LyricsTimeline,
  LyricWord,
  TimingPrecision,
} from "@/types";

const LINE_TAG_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?\]/g;
const WORD_TAG_RE = /<(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?>\s*([^<]+)/g;

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "in",
  "on",
  "at",
  "to",
  "of",
  "for",
  "is",
  "are",
  "and",
  "or",
  "but",
  "as",
  "by",
  "we",
  "it",
]);

function toMs(min: string, sec: string, frac?: string): number {
  const m = Number.parseInt(min, 10);
  const s = Number.parseInt(sec, 10);
  let ms = 0;
  if (frac) {
    ms =
      frac.length === 2
        ? Number.parseInt(frac, 10) * 10
        : Number.parseInt(frac, 10);
  }
  return m * 60_000 + s * 1_000 + ms;
}

export function computeWordEmphasis(text: string): number {
  const clean = text.toLowerCase().replace(/[^a-z0-9']/g, "");
  if (!clean) return 0.85;
  if (STOP_WORDS.has(clean)) return 0.72;
  if (clean.length >= 8) return 1.35;
  if (clean.length >= 6) return 1.18;
  return 1.0;
}

/**
 * Distributes line duration across words proportionally by character weight
 * when only line-level timestamps exist. Always marks `isEstimated: true`.
 */
export function buildEstimatedWords(
  lineId: string,
  text: string,
  startTime: number,
  endTime: number
): LyricWord[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const totalSpan = Math.max(200, endTime - startTime);
  const weights = tokens.map((t) => Math.max(2, t.length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cursor = startTime;
  return tokens.map((token, idx) => {
    const slice = (weights[idx] / totalWeight) * totalSpan;
    const wStart = Math.round(cursor);
    const wEnd =
      idx === tokens.length - 1 ? endTime : Math.round(cursor + slice);
    cursor += slice;

    return {
      id: `${lineId}-w-${idx}`,
      text: token,
      startTime: wStart,
      endTime: Math.max(wStart + 40, wEnd),
      isEstimated: true,
      emphasis: computeWordEmphasis(token),
    };
  });
}

export interface ParseLrcOptions {
  trackId: string;
  durationMs?: number;
  provider?: string;
}

/**
 * Parses Enhanced LRC, standard line-level LRC, or plain unsynchronized lyrics
 * into a unified LyricsTimeline with honest timingPrecision metadata.
 */
export function parseLrc(
  rawText: string,
  options: ParseLrcOptions
): LyricsTimeline {
  const { trackId, durationMs = 180_000, provider = "lrc-parser" } = options;
  const rawLines = rawText.split(/\r?\n/);

  interface ParsedEntry {
    startTime: number;
    text: string;
    explicitWords?: { startTime: number; text: string }[];
  }

  const syncedEntries: ParsedEntry[] = [];
  const plainLines: string[] = [];
  let hasWordTags = false;

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Skip metadata tags like [ar:...], [ti:...], [al:...]
    if (/^\[[a-zA-Z]+:.*\]$/.test(trimmed)) continue;

    LINE_TAG_RE.lastIndex = 0;
    const lineTimes: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = LINE_TAG_RE.exec(trimmed)) !== null) {
      lineTimes.push(toMs(match[1], match[2], match[3]));
    }

    const content = trimmed.replace(LINE_TAG_RE, "").trim();
    if (!content) continue;

    if (lineTimes.length === 0) {
      plainLines.push(content);
      continue;
    }

    // Check for Enhanced LRC inline word timestamps <mm:ss.xx>
    WORD_TAG_RE.lastIndex = 0;
    const explicitWords: { startTime: number; text: string }[] = [];
    let wMatch: RegExpExecArray | null;
    while ((wMatch = WORD_TAG_RE.exec(content)) !== null) {
      const wTime = toMs(wMatch[1], wMatch[2], wMatch[3]);
      const chunk = wMatch[4].trim();
      if (chunk) {
        // Handle multiple space-separated words after one tag if present
        const subTokens = chunk.split(/\s+/).filter(Boolean);
        subTokens.forEach((tok) => {
          explicitWords.push({ startTime: wTime, text: tok });
        });
      }
    }

    if (explicitWords.length > 0) {
      hasWordTags = true;
      for (const lineStart of lineTimes) {
        syncedEntries.push({
          startTime: lineStart,
          text: explicitWords.map((w) => w.text).join(" "),
          explicitWords,
        });
      }
    } else {
      for (const lineStart of lineTimes) {
        syncedEntries.push({
          startTime: lineStart,
          text: content,
        });
      }
    }
  }

  // Unsynchronized fallback
  if (syncedEntries.length === 0) {
    const fallbackLines: LyricLine[] = plainLines.map((text, idx) => {
      const id = `${trackId}-u-${idx}`;
      return {
        id,
        startTime: 0,
        endTime: durationMs,
        text,
        words: buildEstimatedWords(id, text, 0, durationMs),
      };
    });

    return {
      trackId,
      lines: fallbackLines,
      duration: durationMs,
      timingPrecision: "unsynchronized",
      provider,
    };
  }

  syncedEntries.sort((a, b) => a.startTime - b.startTime);

  const computedDuration = Math.max(
    durationMs,
    syncedEntries[syncedEntries.length - 1].startTime + 4000
  );

  const lines: LyricLine[] = syncedEntries.map((entry, idx) => {
    const id = `${trackId}-l-${idx}`;
    const nextStart = syncedEntries[idx + 1]?.startTime ?? computedDuration;
    const endTime = Math.max(entry.startTime + 300, nextStart);

    let words: LyricWord[];
    if (entry.explicitWords && entry.explicitWords.length > 0) {
      words = entry.explicitWords.map((ew, wIdx) => {
        const nextWordStart =
          entry.explicitWords![wIdx + 1]?.startTime ?? endTime;
        return {
          id: `${id}-w-${wIdx}`,
          text: ew.text,
          startTime: ew.startTime,
          endTime: Math.max(ew.startTime + 50, nextWordStart),
          isEstimated: false,
          emphasis: computeWordEmphasis(ew.text),
        };
      });
    } else {
      words = buildEstimatedWords(id, entry.text, entry.startTime, endTime);
    }

    return {
      id,
      startTime: entry.startTime,
      endTime,
      text: entry.text,
      words,
    };
  });

  const timingPrecision: TimingPrecision = hasWordTags ? "word" : "estimated";

  return {
    trackId,
    lines,
    duration: computedDuration,
    timingPrecision,
    provider,
  };
}

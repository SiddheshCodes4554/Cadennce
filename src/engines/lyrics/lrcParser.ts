import type {
  LyricLine,
  LyricsTimeline,
  LyricTranslation,
  LyricWord,
  TimingPrecision,
} from "@/types";
import { computeWordEmphasis, tokenizeLyricText } from "@/engines/lyrics/tokenizer";
import { isInstrumentalMarker } from "@/engines/lyrics/instrumental";

const LINE_TAG_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?\]/g;
const WORD_TAG_RE = /<(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?>\s*([^<]+)/g;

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

/**
 * Distributes line duration across Unicode-safe tokens proportionally by visual character weight.
 * Always marks `isEstimated: true`. Supports rapid rap words down to 20ms without drift.
 */
export function buildEstimatedWords(
  lineId: string,
  text: string,
  startTime: number,
  endTime: number
): LyricWord[] {
  const tokens = tokenizeLyricText(text);
  if (tokens.length === 0 || endTime <= startTime) return [];

  const totalSpan = Math.max(0, endTime - startTime);
  const average = totalSpan / tokens.length;
  const minimum = Math.min(95, average);
  const maximum = Math.max(1500, average);
  const weights = tokens.map(token =>
    Math.min(10, Math.max(1.5, Array.from(token.replace(/[^\p{L}\p{N}\p{M}]/gu, "")).length)) +
    (/[.!?।…]$/.test(token) ? 2.5 : /[,;:]$/.test(token) ? 1 : 0)
  );
  const bounded = (weight: number, scale: number) => Math.min(maximum, Math.max(minimum, weight * scale));
  let low = 0;
  let high = maximum / weights.reduce((smallest, weight) => Math.min(smallest, weight), Infinity);
  for (let pass = 0; pass < 24; pass++) {
    const middle = (low + high) / 2;
    const duration = weights.reduce((sum, weight) => sum + bounded(weight, middle), 0);
    if (duration > totalSpan) high = middle;
    else low = middle;
  }

  let cursor = startTime;
  return tokens.map((token, idx) => {
    const wStart = Math.min(endTime, cursor);
    cursor += bounded(weights[idx], low);
    const wEnd = idx === tokens.length - 1 ? endTime : Math.min(endTime, cursor);

    return {
      id: `${lineId}-w-${idx}`,
      text: token,
      startTime: wStart,
      endTime: wEnd,
      isEstimated: true,
      emphasis: computeWordEmphasis(token),
    };
  });
}

function buildExplicitWords(
  lineId: string,
  explicitWords: { startTime: number; text: string }[],
  lineEndTime: number
): LyricWord[] {
  return explicitWords.map((ew, wIdx) => {
    const nextWordStart = explicitWords[wIdx + 1]?.startTime ?? lineEndTime;
    const safeEnd = Math.max(ew.startTime + 20, nextWordStart);
    return {
      id: `${lineId}-w-${wIdx}`,
      text: ew.text,
      startTime: ew.startTime,
      endTime: safeEnd,
      isEstimated: false,
      emphasis: computeWordEmphasis(ew.text),
    };
  });
}

export interface ParseLrcOptions {
  trackId: string;
  durationMs?: number;
  provider?: string;
}

/**
 * Parses Enhanced LRC, standard line-level LRC, bilingual dual-timestamp LRC,
 * inline `//` / `||` translations, and plain unsynchronized lyrics.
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
    inlineTranslation?: string;
  }

  const syncedEntries: ParsedEntry[] = [];
  const plainLines: string[] = [];
  let hasWordTags = false;

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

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
        const subTokens = tokenizeLyricText(chunk);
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
      // Support inline bilingual separator `//` or `||`
      const sepMatch = content.split(/\s*(?:\|\||\/\/)\s*/);
      const primaryText = sepMatch[0].trim();
      const inlineTranslation =
        sepMatch.length > 1 && sepMatch[1].trim() ? sepMatch[1].trim() : undefined;

      for (const lineStart of lineTimes) {
        syncedEntries.push({
          startTime: lineStart,
          text: primaryText,
          inlineTranslation,
        });
      }
    }
  }

  if (syncedEntries.length === 0) {
    // Keep the source precision, but give plain lyrics a seekable presentation clock.
    const weights = plainLines.map(text => Math.max(1, tokenizeLyricText(text).length));
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let elapsedWeight = 0;
    const fallbackLines: LyricLine[] = plainLines.map((text, idx) => {
      const id = `${trackId}-u-${idx}`;
      const startTime = Math.round(durationMs * elapsedWeight / totalWeight);
      elapsedWeight += weights[idx];
      const endTime = Math.round(durationMs * elapsedWeight / totalWeight);
      return {
        id,
        startTime,
        endTime,
        text,
        isInstrumental: isInstrumentalMarker(text),
        words: buildEstimatedWords(id, text, startTime, endTime),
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

  // Stable sort preserving order for identical timestamps (bilingual pairs)
  syncedEntries.sort((a, b) => a.startTime - b.startTime);

  // Group identical timestamps (within 30ms) as primary + translation
  interface GroupedEntry {
    primary: ParsedEntry;
    secondary?: ParsedEntry;
  }
  const grouped: GroupedEntry[] = [];
  for (const entry of syncedEntries) {
    const prev = grouped[grouped.length - 1];
    if (
      prev &&
      !prev.secondary &&
      Math.abs(prev.primary.startTime - entry.startTime) <= 30 &&
      !isInstrumentalMarker(prev.primary.text) &&
      !isInstrumentalMarker(entry.text)
    ) {
      prev.secondary = entry;
    } else {
      grouped.push({ primary: entry });
    }
  }

  const computedDuration = Math.max(
    durationMs,
    grouped[grouped.length - 1].primary.startTime + 4000
  );

  let hasTranslations = false;

  const lines: LyricLine[] = grouped.map((group, idx) => {
    const id = `${trackId}-l-${idx}`;
    const entry = group.primary;
    const nextStart = grouped[idx + 1]?.primary.startTime ?? computedDuration;
    const maxSungSpan = Math.min(nextStart, entry.startTime + 8000);
    const endTime = Math.max(
      entry.startTime + 250,
      nextStart - entry.startTime > 9500 ? maxSungSpan : nextStart
    );

    const words =
      entry.explicitWords && entry.explicitWords.length > 0
        ? buildExplicitWords(id, entry.explicitWords, endTime)
        : buildEstimatedWords(id, entry.text, entry.startTime, endTime);

    let translation: LyricTranslation | undefined;
    if (group.secondary) {
      hasTranslations = true;
      const sec = group.secondary;
      const secWords =
        sec.explicitWords && sec.explicitWords.length > 0
          ? buildExplicitWords(`${id}-tr`, sec.explicitWords, endTime)
          : buildEstimatedWords(`${id}-tr`, sec.text, entry.startTime, endTime);
      translation = {
        text: sec.text,
        words: secWords,
        timingPrecision:
          sec.explicitWords && sec.explicitWords.length > 0 ? "word" : "estimated",
      };
    } else if (entry.inlineTranslation) {
      hasTranslations = true;
      translation = {
        text: entry.inlineTranslation,
        words: buildEstimatedWords(
          `${id}-tr`,
          entry.inlineTranslation,
          entry.startTime,
          endTime
        ),
        timingPrecision: "estimated",
      };
    }

    return {
      id,
      startTime: entry.startTime,
      endTime,
      text: entry.text,
      isInstrumental: isInstrumentalMarker(entry.text),
      words,
      translation,
    };
  });

  const timingPrecision: TimingPrecision = hasWordTags ? "word" : "estimated";

  return {
    trackId,
    lines,
    duration: computedDuration,
    timingPrecision,
    hasTranslations,
    provider,
  };
}

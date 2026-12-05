import {
  detectInstrumentalState,
  type InstrumentalDetectionOptions,
  type InstrumentalState,
} from "@/engines/lyrics/instrumental";
import type {
  LyricLine,
  LyricsTimeline,
  LyricWord,
  TimingPrecision,
} from "@/types";

export interface TimelineSnapshot {
  activeLineIndex: number;
  activeLine: LyricLine | null;
  activeWordIndex: number;
  activeWord: LyricWord | null;
  lineProgress: number;
  wordProgress: number;
  previousLines: LyricLine[];
  upcomingLines: LyricLine[];
  timingPrecision: TimingPrecision;
  instrumental: InstrumentalState;
}

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function formatTimeMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Binary-search active line resolution in O(log n).
 */
export function getActiveLineIndex(
  lines: LyricLine[],
  positionMs: number
): number {
  if (lines.length === 0) return -1;
  if (positionMs < lines[0].startTime) return 0;
  if (positionMs >= lines[lines.length - 1].startTime) return lines.length - 1;

  let low = 0;
  let high = lines.length - 1;
  let result = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].startTime <= positionMs) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return result;
}

/**
 * Binary-search active word resolution in O(log n) for fast rap & dense lyrics.
 */
export function getActiveWordIndex(
  line: LyricLine | null | undefined,
  positionMs: number
): number {
  if (!line || line.words.length === 0) return -1;
  const words = line.words;
  if (positionMs < words[0].startTime) return -1;
  if (positionMs >= words[words.length - 1].startTime) return words.length - 1;

  let low = 0;
  let high = words.length - 1;
  let result = -1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (words[mid].startTime <= positionMs) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return result;
}

export function getWordProgress(word: LyricWord, positionMs: number): number {
  if (positionMs <= word.startTime) return 0;
  if (positionMs >= word.endTime) return 1;
  const duration = Math.max(1, word.endTime - word.startTime);
  return clamp01((positionMs - word.startTime) / duration);
}

export function getLineProgress(line: LyricLine, positionMs: number): number {
  if (positionMs <= line.startTime) return 0;
  if (positionMs >= line.endTime) return 1;
  const duration = Math.max(1, line.endTime - line.startTime);
  return clamp01((positionMs - line.startTime) / duration);
}

const DEFAULT_INSTRUMENTAL_OPTS: InstrumentalDetectionOptions = {
  enabled: true,
  gapThresholdMs: 5500,
};

/**
 * Computes a complete, deterministic snapshot of the shared playback timeline.
 * Every animation component consumes this snapshot rather than computing time independently.
 */
export function getTimelineSnapshot(
  timeline: LyricsTimeline,
  positionMs: number,
  contextLines = 2,
  instrumentalOpts: InstrumentalDetectionOptions = DEFAULT_INSTRUMENTAL_OPTS
): TimelineSnapshot {
  const { lines, timingPrecision, duration } = timeline;
  if (lines.length === 0 || timingPrecision === "unsynchronized") {
    return {
      activeLineIndex: lines.length > 0 ? 0 : -1,
      activeLine: lines[0] ?? null,
      activeWordIndex: -1,
      activeWord: null,
      lineProgress: 0,
      wordProgress: 0,
      previousLines: [],
      upcomingLines: lines.slice(1, 1 + contextLines),
      timingPrecision,
      instrumental: { isInstrumental: false },
    };
  }

  const activeLineIndex = getActiveLineIndex(lines, positionMs);
  const activeLine = lines[activeLineIndex] ?? null;
  const activeWordIndex = getActiveWordIndex(activeLine, positionMs);
  const activeWord =
    activeLine && activeWordIndex >= 0
      ? activeLine.words[activeWordIndex]
      : null;

  const instrumental = detectInstrumentalState(
    lines,
    activeLineIndex,
    positionMs,
    duration,
    instrumentalOpts
  );

  return {
    activeLineIndex,
    activeLine,
    activeWordIndex,
    activeWord,
    lineProgress: activeLine ? getLineProgress(activeLine, positionMs) : 0,
    wordProgress: activeWord ? getWordProgress(activeWord, positionMs) : 0,
    previousLines: lines.slice(
      Math.max(0, activeLineIndex - contextLines),
      activeLineIndex
    ),
    upcomingLines: lines.slice(
      activeLineIndex + 1,
      activeLineIndex + 1 + contextLines
    ),
    timingPrecision,
    instrumental,
  };
}

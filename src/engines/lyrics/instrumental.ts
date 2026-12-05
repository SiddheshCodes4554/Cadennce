import type { LyricLine } from "@/types";

export interface InstrumentalState {
  isInstrumental: boolean;
  reason?: "marker" | "intro" | "break" | "outro";
}

export interface InstrumentalDetectionOptions {
  enabled: boolean;
  gapThresholdMs: number;
}

const EXPLICIT_INSTRUMENTAL_RE =
  /^(?:[\[\(]?\s*(?:instrumental|music|interlude|solo|intro|outro|break)\s*[\]\)]?|[♪♫🎵🎶\s~•·\-_]+)$/i;

export function isInstrumentalMarker(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return EXPLICIT_INSTRUMENTAL_RE.test(trimmed);
}

/**
 * Determines whether the current playback position is in an instrumental section
 * using explicit lyric markers and hysteresis-protected inter-line gap analysis.
 * Short vocal pauses (< gapThresholdMs) never trigger instrumental hiding.
 */
export function detectInstrumentalState(
  lines: LyricLine[],
  activeLineIndex: number,
  positionMs: number,
  durationMs: number,
  options: InstrumentalDetectionOptions
): InstrumentalState {
  if (!options.enabled || lines.length === 0) {
    return { isInstrumental: false };
  }

  const first = lines[0];
  // Intro before first sung line (only if intro is substantial >= 3.5s)
  if (
    positionMs < first.startTime &&
    first.startTime >= 3500 &&
    first.startTime - positionMs > 1200
  ) {
    return { isInstrumental: true, reason: "intro" };
  }

  const active = lines[activeLineIndex];
  if (!active) return { isInstrumental: false };

  if (active.isInstrumental) {
    return { isInstrumental: true, reason: "marker" };
  }

  const next = lines[activeLineIndex + 1];
  if (next) {
    const gap = next.startTime - active.endTime;
    // Hysteresis buffer (600ms after line end, 500ms before next line) avoids flicker
    if (
      gap >= options.gapThresholdMs &&
      positionMs > active.endTime + 600 &&
      positionMs < next.startTime - 500
    ) {
      return { isInstrumental: true, reason: "break" };
    }
  } else if (
    durationMs > active.endTime + 4000 &&
    positionMs > active.endTime + 2500
  ) {
    return { isInstrumental: true, reason: "outro" };
  }

  return { isInstrumental: false };
}

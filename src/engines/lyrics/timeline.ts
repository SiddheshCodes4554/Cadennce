import type { LyricLine, LyricWord } from "@/types";

export function formatTimeMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function getActiveLineIndex(lines: LyricLine[], positionMs: number): number {
  if (lines.length === 0) return -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (positionMs >= line.startMs && positionMs < line.endMs) {
      return i;
    }
  }
  return positionMs >= lines[lines.length - 1].endMs ? lines.length - 1 : 0;
}

export function getWordProgress(word: LyricWord, positionMs: number): number {
  if (positionMs <= word.startMs) return 0;
  if (positionMs >= word.endMs) return 1;
  const duration = Math.max(1, word.endMs - word.startMs);
  return (positionMs - word.startMs) / duration;
}

import { useMemo } from "react";
import { clamp01, getActiveWordIndex, getWordProgress } from "@/engines/lyrics/timeline";
import { buildEstimatedWords } from "@/engines/lyrics/lrcParser";
import type { LyricRendererProps } from "./types";

export function useCinematicCue({ snapshot, positionMs, config }: LyricRendererProps) {
  const line = snapshot.activeLine;
  const nextLine = snapshot.upcomingLines[0];
  const previousLine = snapshot.previousLines.at(-1);
  const timed = snapshot.timingPrecision !== "unsynchronized";
  const end = line ? Math.min(line.endTime, nextLine?.startTime ?? Infinity) : undefined;
  const words = useMemo(() => {
    if (!line || !timed) return [];
    if (line.words.some(word => !word.isEstimated)) return line.words;
    if (end === undefined || end <= line.startTime) return [];
    return buildEstimatedWords(line.id, line.text, line.startTime, end);
  }, [line, timed, end]);
  if (!line) return null;

  const wordIndex = getActiveWordIndex({ ...line, words }, positionMs);
  const word = words[wordIndex];
  const start = word?.startTime ?? line.startTime;
  const cueEnd = word?.endTime ?? (words[0]?.startTime ?? end ?? line.endTime);
  const duration = Math.min(Math.max(1, config.transitionDurationMs / Math.max(.1, config.speed)), Math.max(1, (cueEnd - start) * .78));
  const blend = clamp01((positionMs - start) / duration);
  const progress = word ? getWordProgress(word, positionMs) : clamp01((positionMs - start) / Math.max(1, cueEnd - start));
  const toCard = (value: {id: string; text: string} | undefined) => value && { id: value.id, text: value.text.trim() };
  const active = { id: word?.id ?? line.id, text: (word?.text ?? line.text).trim() };

  return {
    active, wordIndex, progress, rest: (1 - blend) ** 3,
    precision: word ? word.isEstimated ? "estimated" : "word" : "line",
    previous: toCard(words[wordIndex - 1] ?? (timed ? previousLine?.words.at(-1) : undefined) ?? previousLine),
    next: toCard(words[wordIndex + 1] ?? (timed ? nextLine?.words[0] : undefined) ?? nextLine),
    intensity: Math.max(0, Math.min(config.intensity, 1.6)),
    finalWord: wordIndex >= 0 && wordIndex === words.length - 1 && words.length > 1,
  };
}

export function editorialLayout(text: string, ordinal: number, finalWord = false) {
  const length = Array.from(text.trim()).length;
  if (/\s/.test(text.trim()) || length > 10) return "layered";
  if (length < 3) return "isolated";
  if (/^(the|and|of|to|a|you)$/i.test(text)) return "connector";
  if (finalWord || length <= 5 && ordinal % 2 === 0) return "monument";
  if (ordinal % 3 === 0) return "assembly";
  return length <= 5 ? "split" : "horizontal";
}

export function isCinematicStyle(style: string) {
  return style === "kinetic-editorial" || style === "floating-glass";
}

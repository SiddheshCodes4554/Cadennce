import type { LyricWord, MotionDirection } from "@/types";
import { clamp01 } from "@/engines/lyrics/timeline";

/**
 * Deterministic pseudo-random in [-1, 1] seeded by word index + id
 * so layout & motion vectors stay stable across re-renders and seeks.
 */
export function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeOutBack(t: number): number {
  const c = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export function getDirectionVector(
  direction: MotionDirection,
  index: number
): { dx: number; dy: number } {
  switch (direction) {
    case "down":
      return { dx: 0, dy: -1 };
    case "radial": {
      const angle = (index * 2.39996) % (Math.PI * 2);
      return { dx: Math.cos(angle), dy: Math.sin(angle) };
    }
    case "alternating":
      return { dx: index % 2 === 0 ? -0.6 : 0.6, dy: index % 2 === 0 ? 1 : -1 };
    case "up":
    default:
      return { dx: 0, dy: 1 };
  }
}

export function getWordEmphasisScale(word: LyricWord, intensity: number): number {
  const base = word.emphasis ?? 1;
  return 1 + (base - 1) * 0.45 * intensity;
}

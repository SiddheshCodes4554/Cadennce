import { useEffect } from "react";
import { usePlayerStore } from "@/stores/playerStore";

/**
 * Drives the development playback simulator using requestAnimationFrame
 * so word-level and line-level lyric animations stay at 60fps with minimal overhead.
 */
export function usePlaybackTimer(): void {
  const status = usePlayerStore((s) => s.status);
  const advanceBy = usePlayerStore((s) => s.advanceBy);

  useEffect(() => {
    if (status !== "playing") return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(100, now - lastTime);
      lastTime = now;
      advanceBy(delta);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, advanceBy]);
}

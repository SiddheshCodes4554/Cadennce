import { useEffect } from "react";
import { usePlayerStore } from "@/stores/playerStore";

/**
 * Drives playback presentation at 60fps using an anchor-based clock
 * (no relative delta accumulation drift) and stops when paused.
 */
export function usePlaybackTimer(): void {
  const status = usePlayerStore((s) => s.status);
  const tickClock = usePlayerStore((s) => s.tickClock);

  useEffect(() => {
    if (status !== "playing") return;

    let rafId = 0;
    const tick = (now: number) => {
      tickClock(now);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, tickClock]);
}

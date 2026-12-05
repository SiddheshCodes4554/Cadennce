import React from "react";
import { formatTimeMs } from "@/engines/lyrics/timeline";

interface PlaybackProgressProps {
  positionMs: number;
  durationMs: number;
  canSeek: boolean;
  accentColor: string;
  onSeek: (ms: number) => void;
}

export const PlaybackProgress: React.FC<PlaybackProgressProps> = ({
  positionMs,
  durationMs,
  canSeek,
  accentColor,
  onSeek,
}) => {
  const safeDuration = Math.max(1, durationMs);
  const clamped = Math.min(positionMs, durationMs);
  const progressPct =
    durationMs > 0 ? Math.min(100, (clamped / safeDuration) * 100) : 0;
  const remainingMs = Math.max(0, durationMs - clamped);

  return (
    <div className="w-full max-w-md flex items-center gap-3">
      <span className="font-mono-time text-[11px] text-zinc-400 w-10 text-right">
        {formatTimeMs(clamped)}
      </span>
      <input
        type="range"
        min={0}
        max={durationMs > 0 ? durationMs : 100}
        value={durationMs > 0 ? Math.round(clamped) : 0}
        disabled={!canSeek || durationMs <= 0}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Immersive playback position"
        className={`cadennce-slider flex-1 ${
          canSeek && durationMs > 0
            ? "cursor-pointer"
            : "opacity-50 cursor-not-allowed"
        }`}
        style={{
          background: `linear-gradient(to right, ${accentColor} ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
        }}
      />
      <span className="font-mono-time text-[11px] text-zinc-500 w-11">
        -{formatTimeMs(remainingMs)}
      </span>
    </div>
  );
};

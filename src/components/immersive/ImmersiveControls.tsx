import React from "react";
import { Play, Pause, SkipBack, SkipForward, Sparkles } from "lucide-react";
import { PlaybackProgress } from "@/components/immersive/PlaybackProgress";
import type { PlaybackStatus, SupportedControls } from "@/types";

interface ImmersiveControlsProps {
  visible: boolean;
  status: PlaybackStatus;
  positionMs: number;
  durationMs: number;
  accentColor: string;
  controls: SupportedControls;
  activeStyleName: string;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (ms: number) => void;
  onNextStyle: () => void;
  onInteractStart: () => void;
  onInteractEnd: () => void;
}

export const ImmersiveControls: React.FC<ImmersiveControlsProps> = ({
  visible,
  status,
  positionMs,
  durationMs,
  accentColor,
  controls,
  activeStyleName,
  onTogglePlay,
  onPrevious,
  onNext,
  onSeek,
  onNextStyle,
  onInteractStart,
  onInteractEnd,
}) => {
  return (
    <div
      onMouseEnter={onInteractStart}
      onMouseLeave={onInteractEnd}
      className={`relative z-20 flex flex-col items-center gap-3 transition-all duration-300 ${
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-3 pointer-events-none"
      }`}
    >
      <PlaybackProgress
        positionMs={positionMs}
        durationMs={durationMs}
        canSeek={controls.seek}
        accentColor={accentColor}
        onSeek={onSeek}
      />

      <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full glass-island">
        <button
          type="button"
          onClick={onPrevious}
          disabled={!controls.previous}
          aria-label="Previous track"
          className={`p-1.5 rounded-full transition-colors ${
            controls.previous
              ? "text-zinc-300 hover:text-white cursor-pointer"
              : "text-zinc-600 cursor-not-allowed"
          }`}
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={status === "playing" ? "Pause" : "Play"}
          className="w-9 h-9 rounded-full bg-white text-zinc-950 flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          {status === "playing" ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!controls.next}
          aria-label="Next track"
          className={`p-1.5 rounded-full transition-colors ${
            controls.next
              ? "text-zinc-300 hover:text-white cursor-pointer"
              : "text-zinc-600 cursor-not-allowed"
          }`}
        >
          <SkipForward className="w-4 h-4" />
        </button>

        <span className="h-4 w-[1px] bg-white/10 mx-1" />

        <button
          type="button"
          onClick={onNextStyle}
          title="Cycle animation style (S)"
          className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-medium text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>{activeStyleName}</span>
        </button>
      </div>
    </div>
  );
};

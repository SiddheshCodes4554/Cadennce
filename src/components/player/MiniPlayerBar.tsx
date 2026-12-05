import React from "react";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { formatTimeMs } from "@/engines/lyrics/timeline";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";

export const MiniPlayerBar: React.FC = () => {
  const track = usePlayerStore((s) => s.track);
  const status = usePlayerStore((s) => s.status);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const seek = usePlayerStore((s) => s.seek);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const setPlaybackSpeed = usePlayerStore((s) => s.setPlaybackSpeed);
  const activeRoute = useNavigationStore((s) => s.activeRoute);
  const setRoute = useNavigationStore((s) => s.setRoute);

  // Immersive mode renders its own minimal embedded transport
  if (activeRoute === "immersive") return null;

  const progressPct =
    track.durationMs > 0 ? Math.min(100, (positionMs / track.durationMs) * 100) : 0;

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  return (
    <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 flex justify-center px-6">
      <footer className="pointer-events-auto glass-island rounded-2xl px-4 py-2.5 w-full max-w-[780px] flex items-center justify-between gap-5">
        {/* Track identity */}
        <button
          type="button"
          onClick={() => setRoute("home")}
          className="flex items-center gap-3 min-w-0 w-[200px] text-left group cursor-pointer"
        >
          <AlbumArtwork track={track} size="sm" isPlaying={status === "playing"} />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-zinc-100 truncate group-hover:text-white transition-colors">
              {track.title}
            </p>
            <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
          </div>
        </button>

        {/* Transport & Scrubber */}
        <div className="flex-1 flex flex-col items-center gap-1.5 max-w-[360px]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous track"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={status === "playing" ? "Pause" : "Play"}
              className="w-8 h-8 rounded-full bg-white text-zinc-950 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-md cursor-pointer"
            >
              {status === "playing" ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="w-full flex items-center gap-2">
            <span className="font-mono-time text-[10px] text-zinc-500 w-8 text-right">
              {formatTimeMs(positionMs)}
            </span>
            <input
              type="range"
              min={0}
              max={track.durationMs}
              value={Math.round(positionMs)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Playback position"
              className="cadennce-slider flex-1 cursor-pointer"
              style={{
                background: `linear-gradient(to right, ${track.accentColor} ${progressPct}%, rgba(255,255,255,0.12) ${progressPct}%)`,
              }}
            />
            <span className="font-mono-time text-[10px] text-zinc-500 w-8">
              {formatTimeMs(track.durationMs)}
            </span>
          </div>
        </div>

        {/* Speed pill */}
        <div className="flex items-center justify-end w-[90px]">
          <button
            type="button"
            onClick={cycleSpeed}
            className="px-2.5 py-1 rounded-lg glass-pill text-[11px] font-mono-time text-zinc-300 hover:text-white cursor-pointer"
            title="Playback speed"
          >
            {playbackSpeed}x
          </button>
        </div>
      </footer>
    </div>
  );
};

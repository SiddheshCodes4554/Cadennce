import React from "react";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { formatTimeMs } from "@/engines/lyrics/timeline";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";

export const MiniPlayerBar: React.FC = () => {
  const track = usePlayerStore((s) => s.track);
  const connected = usePlayerStore((s) => s.connectionStatus === "connected");
  const status = usePlayerStore((s) => s.status);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed);
  const controls = usePlayerStore((s) => s.controls);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const seek = usePlayerStore((s) => s.seek);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const setPlaybackSpeed = usePlayerStore((s) => s.setPlaybackSpeed);
  const activeRoute = useNavigationStore((s) => s.activeRoute);
  const setRoute = useNavigationStore((s) => s.setRoute);

  if (activeRoute === "immersive" || !connected) return null;

  const progressPct =
    track.durationMs > 0
      ? Math.min(100, (positionMs / track.durationMs) * 100)
      : 0;

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIdx]);
  };

  return (
    <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-30 flex justify-center px-6">
      <footer className="pointer-events-auto glass-island rounded-2xl px-4 py-2.5 w-full max-w-[780px] flex items-center justify-between gap-5">
        <button
          type="button"
          onClick={() => setRoute("now-playing")}
          className="flex items-center gap-3 min-w-0 w-[200px] text-left group cursor-pointer"
        >
          <AlbumArtwork
            track={track}
            size="sm"
            isPlaying={status === "playing"}
          />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--cad-text)] truncate">
              {track.title}
            </p>
            <p className="text-[11px] text-[var(--cad-muted)] truncate">
              {track.artist}
            </p>
          </div>
        </button>

        <div className="flex-1 flex flex-col items-center gap-1.5 max-w-[360px]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={prevTrack}
              disabled={!controls.previous}
              aria-label="Previous track"
              className={`p-1.5 rounded-lg transition-colors ${
                controls.previous
                  ? "text-[var(--cad-muted)] hover:text-[var(--cad-text)] hover:bg-[var(--cad-pill)] cursor-pointer"
                  : "text-[var(--cad-muted)]/35 cursor-not-allowed"
              }`}
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={status === "playing" ? !controls.pause : !controls.play}
              aria-label={status === "playing" ? "Pause" : "Play"}
              className="w-8 h-8 rounded-full bg-[var(--cad-text)] text-[var(--cad-ink)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-sm cursor-pointer"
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
              disabled={!controls.next}
              aria-label="Next track"
              className={`p-1.5 rounded-lg transition-colors ${
                controls.next
                  ? "text-[var(--cad-muted)] hover:text-[var(--cad-text)] hover:bg-[var(--cad-pill)] cursor-pointer"
                  : "text-[var(--cad-muted)]/35 cursor-not-allowed"
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="w-full flex items-center gap-2">
            <span className="font-mono-time text-[10px] text-[var(--cad-muted)] w-8 text-right">
              {formatTimeMs(positionMs)}
            </span>
            <input
              type="range"
              min={0}
              max={track.durationMs > 0 ? track.durationMs : 100}
              value={track.durationMs > 0 ? Math.round(positionMs) : 0}
              disabled={!controls.seek || track.durationMs <= 0}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Playback position"
              className={`cadennce-slider flex-1 ${
                controls.seek && track.durationMs > 0
                  ? "cursor-pointer"
                  : "opacity-50 cursor-not-allowed"
              }`}
              style={{
                background: `linear-gradient(to right, var(--cad-accent) ${progressPct}%, var(--cad-border-strong) ${progressPct}%)`,
              }}
            />
            <span className="font-mono-time text-[10px] text-[var(--cad-muted)] w-8">
              {formatTimeMs(track.durationMs)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end w-[90px]">
          <button
            type="button"
            onClick={cycleSpeed}
            className="px-2.5 py-1 rounded-lg glass-pill text-[11px] font-mono-time text-[var(--cad-muted)] hover:text-[var(--cad-text)] cursor-pointer"
            title="Playback speed"
          >
            {playbackSpeed}x
          </button>
        </div>
      </footer>
    </div>
  );
};

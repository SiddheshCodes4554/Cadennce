import React, { useEffect, useState } from "react";
import { ArrowLeft, Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { LyricStage } from "@/components/lyrics/LyricStage";
import type { ImmersiveComposition } from "@/types";

export const ImmersiveModePage: React.FC = () => {
  const track = usePlayerStore((s) => s.track);
  const status = usePlayerStore((s) => s.status);
  const lyrics = usePlayerStore((s) => s.lyrics);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seek = usePlayerStore((s) => s.seek);

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const composition = useSettingsStore((s) => s.immersiveComposition);
  const setComposition = useSettingsStore((s) => s.setImmersiveComposition);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeString = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateString = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="relative h-full w-full overflow-y-auto flex flex-col justify-between p-6 sm:p-8 lg:p-12">
      {/* Dynamic album-art-driven atmospheric background */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-[720px] h-[720px] rounded-full opacity-30 blur-[150px] transition-all duration-1000"
        style={{ background: track.accentColor }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-[680px] h-[680px] rounded-full opacity-25 blur-[150px] transition-all duration-1000"
        style={{ background: track.secondaryColor }}
      />

      {/* Top Bar: Exit + Composition Switcher + Clock */}
      <div className="relative z-20 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRoute("home")}
            className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit
          </button>

          <div className="hidden sm:flex items-center gap-1 p-1 rounded-full glass-pill">
            {(
              [
                { id: "split", label: "Editorial Split" },
                { id: "centered", label: "Centered Cover" },
                { id: "minimal", label: "Pure Atmosphere" },
              ] as { id: ImmersiveComposition; label: string }[]
            ).map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => setComposition(comp.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                  composition === comp.id
                    ? "bg-white text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {comp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-right">
          <p className="font-mono-time text-3xl sm:text-4xl font-light tracking-tight text-white">
            {timeString}
          </p>
          <p className="text-xs text-zinc-400 mt-0.5">{dateString}</p>
        </div>
      </div>

      {/* Main Composition */}
      <div className="relative z-10 flex-1 flex items-center justify-center my-4">
        {composition === "split" && (
          <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
              <div className="mb-6 pr-6">
                <AlbumArtwork
                  track={track}
                  size="lg"
                  isPlaying={status === "playing"}
                  showVinyl
                />
              </div>
              <h2 className="text-2xl lg:text-3xl font-display font-bold text-white">
                {track.title}
              </h2>
              <p className="text-sm lg:text-base text-zinc-400 mt-1">
                {track.artist} · {track.album}
              </p>
            </div>
            <div className="md:col-span-7">
              <LyricStage
                lyrics={lyrics}
                positionMs={positionMs}
                isPlaying={status === "playing"}
                config={{
                  ...animationConfig,
                  fontSizePx: Math.min(46, animationConfig.fontSizePx + 4),
                  alignment: "left",
                }}
                onSeekLine={seek}
              />
            </div>
          </div>
        )}

        {composition === "centered" && (
          <div className="w-full max-w-4xl flex flex-col items-center text-center gap-8">
            <AlbumArtwork
              track={track}
              size="lg"
              isPlaying={status === "playing"}
            />
            <div>
              <h2 className="text-2xl font-display font-bold text-white">
                {track.title}
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">{track.artist}</p>
            </div>
            <LyricStage
              lyrics={lyrics}
              positionMs={positionMs}
              config={{
                ...animationConfig,
                fontSizePx: Math.min(44, animationConfig.fontSizePx + 4),
                alignment: "center",
              }}
              onSeekLine={seek}
            />
          </div>
        )}

        {composition === "minimal" && (
          <div className="w-full max-w-4xl flex flex-col items-center text-center gap-8">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-zinc-400">
              {track.title} — {track.artist}
            </p>
            <LyricStage
              lyrics={lyrics}
              positionMs={positionMs}
              config={{
                ...animationConfig,
                fontSizePx: Math.min(54, animationConfig.fontSizePx + 10),
                alignment: "center",
              }}
              onSeekLine={seek}
            />
          </div>
        )}
      </div>

      {/* Minimal Bottom Controls */}
      <div className="relative z-20 flex justify-center">
        <div className="inline-flex items-center gap-4 px-5 py-2.5 rounded-full glass-island">
          <button
            type="button"
            onClick={prevTrack}
            aria-label="Previous track"
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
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
            onClick={nextTrack}
            aria-label="Next track"
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

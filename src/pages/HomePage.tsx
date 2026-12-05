import React from "react";
import { Sparkles, Maximize2, ArrowUpRight } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { AlbumArtwork } from "@/components/ui/AlbumArtwork";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";

export const HomePage: React.FC = () => {
  const track = usePlayerStore((s) => s.track);
  const status = usePlayerStore((s) => s.status);
  const lyrics = usePlayerStore((s) => s.lyrics);
  const lyricsStatus = usePlayerStore((s) => s.lyricsStatus);
  const lyricsError = usePlayerStore((s) => s.lyricsError);
  const connectionStatus = usePlayerStore((s) => s.connectionStatus);
  const connectionReason = usePlayerStore((s) => s.connectionReason);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const seek = usePlayerStore((s) => s.seek);
  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const activeStyleMeta = ANIMATION_STYLE_META.find(
    (s) => s.id === animationConfig.style
  );

  return (
    <div className="relative h-full w-full overflow-y-auto px-8 lg:px-14 pt-8 pb-32 flex flex-col">
      {/* Album-art-derived atmospheric backdrop */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/4 -translate-y-1/2 w-[520px] h-[520px] rounded-full opacity-[0.18] blur-[140px] transition-all duration-1000"
        style={{ background: track.artworkGradient }}
      />

      {/* Main Hero Composition: Artwork + Metadata on left, Live Lyrics on right */}
      <div className="relative z-10 lg:my-auto grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center max-w-6xl mx-auto w-full">
        {/* Left: Artwork Hero & Track Identity */}
        <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left">
          <div className="mb-8 pr-6">
            <AlbumArtwork
              track={track}
              size="hero"
              isPlaying={status === "playing"}
              showVinyl
            />
          </div>

          <div className="space-y-1.5 max-w-sm">
            <div className="flex items-center justify-center lg:justify-start gap-2 text-[11px] font-medium tracking-wider uppercase text-zinc-400">
              <span>{track.album}</span>
              <span className="text-zinc-600">·</span>
              <span>{track.year}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
              {track.title}
            </h1>

            <p className="text-base text-zinc-400 font-medium">{track.artist}</p>
          </div>

          {/* Subtle Action Links */}
          <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
            <button
              type="button"
              onClick={() => setRoute("studio")}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{activeStyleMeta?.name ?? "Karaoke Glow"}</span>
              <ArrowUpRight className="w-3 h-3 text-zinc-400" />
            </button>

            <button
              type="button"
              onClick={() => setRoute("immersive")}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-zinc-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Immersive</span>
            </button>
          </div>
        </div>

        {/* Right: Floating Synchronized Lyrics Preview */}
        <div className="md:col-span-7 flex items-center justify-center py-4">
          {connectionStatus !== "connected" ? (
            <div className="text-center max-w-sm space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                {connectionStatus === "unavailable"
                  ? "Native Windows Runtime Required"
                  : "Waiting for Music Playback"}
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {connectionReason}
              </p>
            </div>
          ) : lyricsStatus === "loading" ? (
            <p className="text-sm text-zinc-400 animate-pulse">
              Searching LRCLIB for synchronized lyrics...
            </p>
          ) : lyricsStatus === "error" ? (
            <p className="text-sm text-rose-300/90">
              {lyricsError ?? "Unable to retrieve lyrics."}
            </p>
          ) : (
            <LyricStage
              lyrics={lyrics}
              positionMs={positionMs}
              isPlaying={status === "playing"}
              config={{
                ...animationConfig,
                fontSizePx: Math.min(36, animationConfig.fontSizePx),
                alignment: "left",
              }}
              onSeekLine={seek}
            />
          )}
        </div>
      </div>
    </div>
  );
};

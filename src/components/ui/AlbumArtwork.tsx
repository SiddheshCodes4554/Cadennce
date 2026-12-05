import React from "react";
import type { TrackMetadata } from "@/types";

interface AlbumArtworkProps {
  track: TrackMetadata;
  size?: "sm" | "md" | "lg" | "hero";
  isPlaying?: boolean;
  showVinyl?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AlbumArtworkProps["size"]>, string> = {
  sm: "w-10 h-10 rounded-xl",
  md: "w-16 h-16 rounded-2xl",
  lg: "w-44 h-44 rounded-[22px]",
  hero: "w-64 h-64 sm:w-72 sm:h-72 rounded-[28px]",
};

export const AlbumArtwork: React.FC<AlbumArtworkProps> = ({
  track,
  size = "hero",
  isPlaying = false,
  showVinyl = false,
  className = "",
}) => {
  const isLarge = size === "lg" || size === "hero";

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {showVinyl && isLarge && (
        <div
          className={`absolute -right-10 top-1/2 -translate-y-1/2 rounded-full bg-zinc-950 border border-white/10 shadow-2xl transition-transform duration-700 ${
            size === "hero" ? "w-60 h-60" : "w-36 h-36"
          } ${isPlaying ? "translate-x-2" : "-translate-x-6"}`}
          style={{
            backgroundImage:
              "repeating-radial-gradient(circle at center, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 2px, transparent 5px)",
          }}
        >
          <div
            className="absolute inset-0 rounded-full animate-spin"
            style={{
              animationDuration: "18s",
              animationPlayState: isPlaying ? "running" : "paused",
            }}
          >
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border border-white/20"
              style={{ background: track.artworkGradient }}
            />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-zinc-950 border border-white/30" />
          </div>
        </div>
      )}

      <div
        className={`relative z-10 overflow-hidden border border-white/15 shadow-[0_28px_70px_rgba(0,0,0,0.65)] ${SIZE_CLASSES[size]}`}
        style={{ background: track.artworkGradient }}
      >
        {track.artworkDataUrl ? (
          <img
            src={track.artworkDataUrl}
            alt={`${track.title} album artwork`}
            className="w-full h-full object-cover"
          />
        ) : (
          <>
            <div
              className="absolute -top-1/4 -left-1/4 w-3/4 h-3/4 rounded-full blur-2xl opacity-75 mix-blend-screen"
              style={{ background: track.accentColor }}
            />
            <div
              className="absolute -bottom-1/4 -right-1/4 w-3/4 h-3/4 rounded-full blur-2xl opacity-60 mix-blend-screen"
              style={{ background: track.secondaryColor }}
            />
            {isLarge && (
              <div className="absolute inset-0 flex flex-col justify-between p-6 bg-gradient-to-t from-black/55 via-transparent to-white/[0.06]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-white/70">
                  <span>{track.year || "LIVE"}</span>
                  <span>Cadennce</span>
                </div>
                <div>
                  <div className="w-8 h-[2px] bg-white/60 mb-2.5" />
                  <p className="font-editorial italic text-xl text-white/90 leading-tight">
                    {track.album || track.title}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/30" />
      </div>
    </div>
  );
};

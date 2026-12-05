import React, { useEffect, useState } from "react";
import {
  extractArtworkPalette,
  type ArtworkPalette,
} from "@/services/immersive/immersiveService";
import type { TrackMetadata } from "@/types";

interface ImmersiveBackgroundProps {
  track: TrackMetadata;
  isPlaying: boolean;
}

export const ImmersiveBackground: React.FC<ImmersiveBackgroundProps> = ({
  track,
  isPlaying,
}) => {
  const [palette, setPalette] = useState<ArtworkPalette>({
    primary: track.accentColor,
    secondary: track.secondaryColor,
  });

  useEffect(() => {
    let active = true;
    void extractArtworkPalette(
      track.artworkDataUrl,
      track.accentColor,
      track.secondaryColor
    ).then((res) => {
      if (active) setPalette(res);
    });
    return () => {
      active = false;
    };
  }, [track.artworkDataUrl, track.accentColor, track.secondaryColor]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#050508]">
      <div
        className={`absolute -top-28 -left-24 w-[760px] h-[760px] rounded-full opacity-35 blur-[150px] transition-all duration-1000 ${
          isPlaying ? "motion-safe:animate-pulse" : ""
        }`}
        style={{
          background: palette.primary,
          animationDuration: "9s",
        }}
      />
      <div
        className="absolute -bottom-28 -right-24 w-[700px] h-[700px] rounded-full opacity-28 blur-[150px] transition-all duration-1000"
        style={{ background: palette.secondary }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45" />
    </div>
  );
};

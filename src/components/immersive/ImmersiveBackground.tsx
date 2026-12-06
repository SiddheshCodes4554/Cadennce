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
      <div className="immersive-print" style={{
        "--sleeve-ink": palette.primary, "--sleeve-paper": palette.secondary,
        animationPlayState: isPlaying ? "running" : "paused"
      } as React.CSSProperties} />
      {track.artworkDataUrl && <img className="immersive-cover" src={track.artworkDataUrl} alt="" />}
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/35 to-black/60" />
    </div>
  );
};

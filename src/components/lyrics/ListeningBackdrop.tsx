import type { CSSProperties } from "react";
import type { TrackMetadata } from "@/types";

export function listeningColors(track: TrackMetadata): CSSProperties {
  return { "--track-accent": track.accentColor, "--track-secondary": track.secondaryColor } as CSSProperties;
}

export function ListeningBackdrop({ track }: { track: TrackMetadata }) {
  return <div className="listening-backdrop" aria-hidden="true">
    {track.artworkDataUrl && <img src={track.artworkDataUrl} alt="" draggable={false} />}
  </div>;
}

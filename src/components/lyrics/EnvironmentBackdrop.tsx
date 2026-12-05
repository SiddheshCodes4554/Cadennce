import React from "react";
import type { EnvironmentPreset, TrackMetadata } from "@/types";

interface EnvironmentBackdropProps {
  environment: EnvironmentPreset;
  track: TrackMetadata;
  blurAmount: number;
  backgroundOpacity: number;
}

export const EnvironmentBackdrop: React.FC<EnvironmentBackdropProps> = ({
  environment,
  track,
  blurAmount,
  backgroundOpacity,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {environment === "album-ambient" && (
        <>
          <div
            className="absolute -top-24 left-1/4 w-[520px] h-[520px] rounded-full opacity-25 blur-[130px] transition-all duration-1000"
            style={{ background: track.accentColor }}
          />
          <div
            className="absolute -bottom-24 right-1/4 w-[480px] h-[480px] rounded-full opacity-20 blur-[130px] transition-all duration-1000"
            style={{ background: track.secondaryColor }}
          />
        </>
      )}

      {environment === "aurora-depth" && (
        <div
          className="absolute inset-0 opacity-30 transition-all duration-1000"
          style={{
            background: `radial-gradient(ellipse at 20% 20%, ${track.accentColor}44, transparent 55%), radial-gradient(ellipse at 80% 80%, ${track.secondaryColor}44, transparent 55%)`,
            filter: `blur(${Math.max(20, blurAmount * 3)}px)`,
          }}
        />
      )}

      {environment === "spotlight-noir" && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.65) 70%)",
          }}
        />
      )}

      {environment === "obsidian-grain" && (
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "18px 18px",
          }}
        />
      )}

      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{ backgroundColor: `rgba(0, 0, 0, ${backgroundOpacity})` }}
      />
    </div>
  );
};

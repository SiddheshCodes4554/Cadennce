import React from "react";
import type { AnimationConfig, LyricsTimeline } from "@/types";
import { getTimelineSnapshot } from "@/engines/lyrics/timeline";
import { WordExplosion } from "@/components/lyrics/WordExplosion/WordExplosion";
import { FloatingWords } from "@/components/lyrics/FloatingWords/FloatingWords";
import { DepthShift } from "@/components/lyrics/DepthShift/DepthShift";
import { VerticalCascade } from "@/components/lyrics/VerticalCascade/VerticalCascade";
import { SplitComposition } from "@/components/lyrics/SplitComposition/SplitComposition";
import { ParticleTrail } from "@/components/lyrics/ParticleTrail/ParticleTrail";
import { FluidMotion } from "@/components/lyrics/FluidMotion/FluidMotion";
import { Spotlight } from "@/components/lyrics/Spotlight/Spotlight";
import { KaraokePro } from "@/components/lyrics/KaraokePro/KaraokePro";
import { CinematicChoreography } from "@/components/lyrics/CinematicChoreography/CinematicChoreography";
import { Orbit } from "@/components/lyrics/Orbit/Orbit";
import { MinimalType } from "@/components/lyrics/MinimalType/MinimalType";

interface LyricStageProps {
  lyrics: LyricsTimeline | null;
  positionMs: number;
  isPlaying?: boolean;
  config: AnimationConfig;
  onSeekLine?: (startTime: number) => void;
}

export const LyricStage: React.FC<LyricStageProps> = ({
  lyrics,
  positionMs,
  isPlaying = true,
  config,
  onSeekLine,
}) => {
  if (!lyrics || lyrics.lines.length === 0) {
    return (
      <div className="text-center text-sm text-zinc-500 select-none">
        No synchronized lyrics available for this track.
      </div>
    );
  }
  const snapshot = getTimelineSnapshot(lyrics, positionMs, 2);
  const props = {
    snapshot,
    positionMs,
    isPlaying,
    config,
    onSeekLine,
  };

  switch (config.style) {
    case "word-explosion":
      return <WordExplosion {...props} />;
    case "floating-words":
      return <FloatingWords {...props} />;
    case "depth-shift":
      return <DepthShift {...props} />;
    case "vertical-cascade":
      return <VerticalCascade {...props} />;
    case "split-composition":
      return <SplitComposition {...props} />;
    case "particle-trail":
      return <ParticleTrail {...props} />;
    case "fluid-motion":
      return <FluidMotion {...props} />;
    case "spotlight":
      return <Spotlight {...props} />;
    case "karaoke-pro":
      return <KaraokePro {...props} />;
    case "cinematic-choreography":
      return <CinematicChoreography {...props} />;
    case "orbit":
      return <Orbit {...props} />;
    case "minimal-type":
      return <MinimalType {...props} />;
    default:
      return <WordExplosion {...props} />;
  }
};

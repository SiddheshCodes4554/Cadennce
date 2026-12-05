import React from "react";
import type { AnimationConfig, LyricsDocument } from "@/types";
import { getActiveLineIndex } from "@/engines/lyrics/timeline";
import { KaraokeGlow } from "@/components/lyrics/KaraokeGlow/KaraokeGlow";
import { KineticTypography } from "@/components/lyrics/KineticTypography/KineticTypography";
import { CinematicFade } from "@/components/lyrics/CinematicFade/CinematicFade";
import { WordBounce } from "@/components/lyrics/WordBounce/WordBounce";
import { LiquidGlass } from "@/components/lyrics/LiquidGlass/LiquidGlass";
import { Typewriter } from "@/components/lyrics/Typewriter/Typewriter";

interface LyricStageProps {
  lyrics: LyricsDocument;
  positionMs: number;
  config: AnimationConfig;
  onSeekLine?: (startMs: number) => void;
}

export const LyricStage: React.FC<LyricStageProps> = ({
  lyrics,
  positionMs,
  config,
  onSeekLine,
}) => {
  const activeIndex = getActiveLineIndex(lyrics.lines, positionMs);
  const props = {
    lines: lyrics.lines,
    activeIndex,
    positionMs,
    config,
    onSeekLine,
  };

  switch (config.style) {
    case "karaoke-glow":
      return <KaraokeGlow {...props} />;
    case "kinetic-typography":
      return <KineticTypography {...props} />;
    case "cinematic-fade":
      return <CinematicFade {...props} />;
    case "word-bounce":
      return <WordBounce {...props} />;
    case "liquid-glass":
      return <LiquidGlass {...props} />;
    case "typewriter":
      return <Typewriter {...props} />;
    default:
      return <KaraokeGlow {...props} />;
  }
};

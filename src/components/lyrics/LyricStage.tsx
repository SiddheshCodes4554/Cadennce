import React from "react";
import type { AnimationConfig, LyricsTimeline } from "@/types";
import {
  getTimelineSnapshot,
  getWordProgress,
  type TimelineSnapshot,
} from "@/engines/lyrics/timeline";
import { useSettingsStore } from "@/stores/settingsStore";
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

function buildTranslatedSnapshot(snapshot: TimelineSnapshot): TimelineSnapshot {
  if (!snapshot.activeLine?.translation) return snapshot;
  const tr = snapshot.activeLine.translation;
  return {
    ...snapshot,
    activeLine: {
      ...snapshot.activeLine,
      text: tr.text,
      words: tr.words,
    },
  };
}

export const LyricStage: React.FC<LyricStageProps> = ({
  lyrics,
  positionMs,
  isPlaying = true,
  config,
  onSeekLine,
}) => {
  const instrumentalSettings = useSettingsStore(
    (s) => s.general.instrumental
  );
  const languageMode = useSettingsStore((s) => s.general.languageMode);

  if (!lyrics || lyrics.lines.length === 0) {
    return (
      <div className="text-center text-sm text-zinc-500 select-none">
        No synchronized lyrics available for this track.
      </div>
    );
  }

  const rawSnapshot = getTimelineSnapshot(
    lyrics,
    positionMs,
    2,
    instrumentalSettings
  );

  // Instrumental section handling
  if (rawSnapshot.instrumental.isInstrumental) {
    if (instrumentalSettings.behavior === "hide") {
      return null;
    }
    if (instrumentalSettings.behavior === "indicator") {
      return (
        <div className="flex flex-col items-center justify-center gap-2 py-8 select-none">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--cad-pill)] border border-[var(--cad-border)] text-xs tracking-widest uppercase text-[var(--cad-muted)]">
            <span
              className={`w-1.5 h-1.5 rounded-full bg-[var(--cad-accent)] ${
                isPlaying ? "animate-pulse" : ""
              }`}
            />
            <span>Instrumental</span>
          </div>
        </div>
      );
    }
  }

  const snapshot =
    languageMode === "translation"
      ? buildTranslatedSnapshot(rawSnapshot)
      : rawSnapshot;

  const props = {
    snapshot,
    positionMs,
    isPlaying,
    config,
    onSeekLine,
  };

  const renderStyle = () => {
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

  const translation = rawSnapshot.activeLine?.translation;
  const showBilingualSubline =
    languageMode === "bilingual" &&
    translation &&
    !rawSnapshot.instrumental.isInstrumental;

  const isDimmedInstrumental =
    rawSnapshot.instrumental.isInstrumental &&
    instrumentalSettings.behavior === "dim";

  return (
    <div
      className={`w-full transition-opacity duration-500 ${
        isDimmedInstrumental ? "opacity-25" : "opacity-100"
      }`}
    >
      {renderStyle()}

      {showBilingualSubline && translation && (
        <div
          className={`mt-4 flex flex-wrap gap-x-2 max-w-3xl mx-auto px-4 select-none ${
            config.alignment === "left"
              ? "justify-start"
              : config.alignment === "right"
              ? "justify-end"
              : "justify-center"
          }`}
        >
          {translation.words.map((w) => {
            const p = getWordProgress(w, positionMs);
            return (
              <span
                key={w.id}
                className="text-sm sm:text-base transition-colors duration-100"
                style={{
                  color: p > 0 ? "var(--cad-text)" : "var(--cad-muted)",
                  opacity: p > 0 ? 0.92 : 0.55,
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

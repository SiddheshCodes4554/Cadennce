import React from "react";
import type { AnimationConfig, LanguageDisplayMode, LyricLine, LyricsTimeline } from "@/types";
import {
  getTimelineSnapshot,
  getWordProgress,
  type TimelineSnapshot,
} from "@/engines/lyrics/timeline";
import { useSettingsStore } from "@/stores/settingsStore";
import { isListeningStyle, resolveStyleId } from "@/components/lyrics/types";
import { ListeningLyrics } from "./ListeningLyrics";
import { Spindle } from "./Spindle";
import { Cinema } from "@/components/lyrics/Cinema/Cinema";
import { KineticPoster } from "@/components/lyrics/KineticPoster/KineticPoster";
import { InkBloom } from "@/components/lyrics/InkBloom/InkBloom";
import { Afterimage } from "@/components/lyrics/Afterimage/Afterimage";
import { Flow } from "@/components/lyrics/Flow/Flow";
import { Cascade } from "@/components/lyrics/Cascade/Cascade";
import { KaraokePro } from "@/components/lyrics/KaraokePro/KaraokePro";
import { DepthShift } from "@/components/lyrics/DepthShift/DepthShift";
import { Spotlight } from "@/components/lyrics/Spotlight/Spotlight";
import { MinimalType } from "@/components/lyrics/MinimalType/MinimalType";
import { KineticEditorial } from "./KineticEditorial";
import { FloatingGlass } from "./FloatingGlass";
import "./cinematic.css";
import "./listening.css";

interface LyricStageProps {
  lyrics: LyricsTimeline | null;
  positionMs: number;
  isPlaying?: boolean;
  config: AnimationConfig;
  onSeekLine?: (startTime: number) => void;
  compact?: boolean;
  transparent?: boolean;
  languageMode?: LanguageDisplayMode;
}

function translateLine(line: LyricLine): LyricLine {
  const tr = line.translation;
  return tr ? { ...line, text: tr.text, words: tr.words, language: tr.language } : line;
}

function buildTranslatedSnapshot(snapshot: TimelineSnapshot): TimelineSnapshot {
  const line = snapshot.activeLine;
  if (!line) return snapshot;
  return {
    ...snapshot,
    activeLine: translateLine(line),
    previousLines: snapshot.previousLines.map(translateLine),
    upcomingLines: snapshot.upcomingLines.map(translateLine),
    timingPrecision: line.translation?.timingPrecision ?? snapshot.timingPrecision,
  };
}

export const LyricStage: React.FC<LyricStageProps> = ({
  lyrics,
  positionMs,
  isPlaying = true,
  config,
  onSeekLine,
  compact = false,
  transparent = false,
  languageMode: preferredLanguageMode,
}) => {
  const instrumentalSettings = useSettingsStore(
    (s) => s.general.instrumental
  );
  const defaultLanguageMode = useSettingsStore((s) => s.general.languageMode);
  const languageMode = preferredLanguageMode ?? defaultLanguageMode;
  const styleId = resolveStyleId(config.style);
  const listeningStyle = isListeningStyle(styleId);

  if (!lyrics || lyrics.lines.length === 0) {
    return (
      <div className="text-center text-sm text-[var(--cad-muted)] select-none">
        Lyrics are unavailable for this track.
      </div>
    );
  }

  if (listeningStyle && lyrics.timingPrecision === "unsynchronized") {
    return <div className="listening-sheet" data-style={styleId} data-compact={compact || undefined}>
      <p className="listening-sheet-label">Unsynced lyrics</p>
      {(compact ? lyrics.lines.slice(0, 2) : lyrics.lines).map(line => (
        <div key={line.id}>
          <p dir="auto">{languageMode === "translation" ? line.translation?.text ?? line.text : line.text}</p>
          {languageMode === "bilingual" && line.translation && <p dir="auto" className="listening-translation">{line.translation.text}</p>}
        </div>
      ))}
    </div>;
  }

  const rawSnapshot = getTimelineSnapshot(
    lyrics,
    positionMs,
    2,
    instrumentalSettings
  );

  if (rawSnapshot.instrumental.isInstrumental) {
    if (instrumentalSettings.behavior === "hide") {
      return null;
    }
    if (instrumentalSettings.behavior === "indicator") {
      return (
        <div className="flex flex-col items-center justify-center gap-2 py-8 select-none">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--cad-pill)] border border-[var(--cad-border)] text-xs tracking-widest uppercase text-[var(--cad-muted)]">
            <span
              className={`w-1.5 h-1.5 rounded-full bg-[var(--cad-accent)] motion-reduce:animate-none ${
                isPlaying ? "animate-pulse" : ""
              }`}
            />
            <span>Instrumental</span>
            <i aria-hidden="true" className="interlude-mark" data-style={resolveStyleId(config.style)} />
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
    compact,
  };

  const translation = languageMode === "bilingual" && !rawSnapshot.instrumental.isInstrumental
    ? rawSnapshot.activeLine?.translation : undefined;

  const renderStyle = () => {
    switch (styleId) {
      case "line-focus":
      case "karaoke":
      case "editorial":
        return <ListeningLyrics {...props} translation={translation} />;
      case "kinetic-editorial":
        return <KineticEditorial {...props} />;
      case "floating-glass":
        return <FloatingGlass {...props} />;
      case "spindle":
        return <Spindle {...props} />;
      case "cinema":
        return <Cinema {...props} />;
      case "kinetic-poster":
        return <KineticPoster {...props} />;
      case "ink-bloom":
        return <InkBloom {...props} />;
      case "afterimage":
        return <Afterimage {...props} />;
      case "flow":
        return <Flow {...props} />;
      case "cascade":
        return <Cascade {...props} />;
      case "karaoke-pro":
        return <KaraokePro {...props} />;
      case "depth-shift":
        return <DepthShift {...props} />;
      case "spotlight":
        return <Spotlight {...props} />;
      case "minimal-type":
        return <MinimalType {...props} />;
      default:
        return <Cinema {...props} />;
    }
  };

  const isDimmedInstrumental =
    rawSnapshot.instrumental.isInstrumental &&
    instrumentalSettings.behavior === "dim";

  return (
    <div
      data-style={styleId}
      data-compact={compact || undefined}
      data-listening-style={listeningStyle || undefined}
      data-transparent={transparent || undefined}
      dir="auto"
      className={`lyric-stage @container w-full ${
        isDimmedInstrumental ? "opacity-25" : "opacity-100"
      }`}
    >
      {renderStyle()}
      {lyrics.timingPrecision === "unsynchronized" && (
        <p className="mt-2 text-center text-xs text-[var(--cad-muted)]">Estimated lyric timing</p>
      )}

      {!listeningStyle && translation && (
        <div
          className={`mt-4 flex flex-wrap gap-x-2 max-w-3xl mx-auto px-4 select-none ${
            config.alignment === "left"
              ? "justify-start"
              : config.alignment === "right"
              ? "justify-end"
              : "justify-center"
          }`}
        >
          {translation.words.length === 0 ? (
            <p lang={translation.language} dir="auto" className="text-sm sm:text-base text-[var(--cad-text)] opacity-90">
              {translation.text}
              {translation.machineTranslated && <span className="ml-2 text-xs text-[var(--cad-muted)]">· Google Translate</span>}
            </p>
          ) : translation.words.map((w) => {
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

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, ListMusic } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { EnvironmentBackdrop } from "@/components/lyrics/EnvironmentBackdrop";
import { StudioCustomizer } from "@/components/lyrics/StudioCustomizer";
import { formatTimeMs, getActiveLineIndex } from "@/engines/lyrics/timeline";
import type { LyricStyleId } from "@/types";

const STUDIO_PRESETS = [
  { name: "Acoustic session", config: { style: "ink-bloom", fontFamily: "editorial", intensity: .55, alignment: "left", environment: "obsidian-grain" } },
  { name: "Club poster", config: { style: "kinetic-poster", fontFamily: "sans", intensity: 1.15, alignment: "left", environment: "spotlight-noir" } },
  { name: "Late-night LP", config: { style: "spindle", fontFamily: "editorial", intensity: .75, alignment: "center", environment: "album-ambient" } },
] as const;

export const LyricsStudioPage: React.FC = () => {
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  const trackIndex = usePlayerStore((s) => s.trackIndex);
  const track = usePlayerStore((s) => s.track);
  const lyrics = usePlayerStore((s) => s.lyrics);
  const status = usePlayerStore((s) => s.status);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const seek = usePlayerStore((s) => s.seek);
  const selectSampleTrack = usePlayerStore((s) => s.selectSampleTrack);

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const updateConfig = useSettingsStore((s) => s.updateAnimationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);

  const activeLineIndex = lyrics ? getActiveLineIndex(lyrics.lines, positionMs) : -1;
  const isPlaying = status === "playing";
  const canSeek = usePlayerStore((s) => s.controls.seek);

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden pb-28">
      <EnvironmentBackdrop
        environment={animationConfig.environment}
        track={track}
        blurAmount={animationConfig.blurAmount}
        backgroundOpacity={animationConfig.backgroundOpacity}
      />

      <header className="studio-heading relative z-10"><h1>Lyrics Studio</h1><span>{track.title} · {track.artist}</span></header>
      <div className="relative z-20 px-7 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-full glass-pill">
            {SAMPLE_TRACKS.map((item, idx) => (
              <button
                key={item.track.id}
                type="button"
                onClick={() => selectSampleTrack(idx)}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  trackIndex === idx
                    ? "bg-[var(--cad-text)] text-[var(--cad-ink)]"
                    : "text-[var(--cad-muted)] hover:text-[var(--cad-text)]"
                }`}
              >
                {item.track.title}
              </button>
            ))}
          </div>

          <span className="hidden md:inline-block px-2.5 py-1 rounded-full text-[10px] font-mono-time uppercase tracking-wider bg-[var(--cad-pill)] text-[var(--cad-muted)] border border-[var(--cad-border)]">
            {lyrics ? `${lyrics.timingPrecision} sync` : "no lyrics"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select aria-label="Apply a studio preset" className="studio-preset" value="" onChange={e => {
            const preset = STUDIO_PRESETS.find(p => p.name === e.target.value);
            if (preset) updateConfig(preset.config);
          }}><option value="">Presets</option>{STUDIO_PRESETS.map(p => <option key={p.name}>{p.name}</option>)}</select>
          <button
            type="button"
            onClick={() => {
              setShowTimeline((v) => !v);
              setShowCustomizer(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showTimeline
                ? "bg-[var(--cad-text)] text-[var(--cad-ink)]"
                : "glass-pill text-[var(--cad-text)]"
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            Timeline
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCustomizer((v) => !v);
              setShowTimeline(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showCustomizer
                ? "bg-[var(--cad-accent)] text-[var(--cad-ink)] font-semibold"
                : "glass-pill text-[var(--cad-text)]"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize
          </button>
        </div>
      </div>

      {/* Central Hero Lyric Stage */}
      <div
        className={`relative z-10 flex-1 flex items-center justify-center px-6 overflow-hidden transition-[padding] duration-300 ${
          showCustomizer || showTimeline ? "lg:pr-[336px]" : ""
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={animationConfig.style}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full motion-reduce:!transform-none motion-reduce:!opacity-100"
          >
            <LyricStage
              lyrics={lyrics}
              positionMs={positionMs}
              isPlaying={isPlaying}
              config={animationConfig}
              onSeekLine={seek}
            />
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {showCustomizer && (
            <motion.div
              initial={{ opacity: 0, x: 16, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 16, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-7 top-4 z-30"
            >
              <StudioCustomizer onClose={() => setShowCustomizer(false)} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showTimeline && (
            <motion.div
              initial={{ opacity: 0, x: 16, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 16, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-7 top-4 z-30 w-[300px] max-h-[380px] glass-island rounded-2xl p-3 overflow-y-auto space-y-1"
            >
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                Synced Lines
              </p>
              {lyrics?.lines.map((line, idx) => {
                const active = idx === activeLineIndex;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => seek(line.startTime)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      active
                        ? "bg-amber-400/15 text-amber-200"
                        : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="font-mono-time text-[10px] text-zinc-500 pt-0.5 shrink-0">
                      {formatTimeMs(line.startTime)}
                    </span>
                    <span className="leading-snug">{line.text}</span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Animation style selector */}
      {lyrics && canSeek && track.durationMs > 0 && (
        <label className="relative z-20 mx-auto mb-2 flex w-2/3 items-center gap-3 text-xs text-[var(--cad-muted)]">
          <span>{formatTimeMs(positionMs)}</span>
          <input type="range" aria-label="Scrub Studio lyrics" min={0} max={track.durationMs} step={20}
            value={Math.min(positionMs, track.durationMs)} onChange={event => seek(event.currentTarget.valueAsNumber)}
            className="min-w-0 flex-1 accent-[var(--cad-accent)]" />
          <span>{formatTimeMs(track.durationMs)}</span>
        </label>
      )}
      <div className="relative z-20 flex justify-center px-6">
        <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-2xl glass-surface max-w-full">
          {ANIMATION_STYLE_META.map((style) => {
            const active = animationConfig.style === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setStyle(style.id as LyricStyleId)}
                className={`relative shrink-0 px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--cad-ink)] font-semibold"
                    : "text-[var(--cad-muted)] hover:text-[var(--cad-text)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="studio-style-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--cad-text)]"
                  />
                )}
                <span className="relative z-10">{style.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, ListMusic } from "lucide-react";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { StudioCustomizer } from "@/components/lyrics/StudioCustomizer";
import { formatTimeMs, getActiveLineIndex } from "@/engines/lyrics/timeline";
import type { LyricStyleId } from "@/types";

export const LyricsStudioPage: React.FC = () => {
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  const trackIndex = usePlayerStore((s) => s.trackIndex);
  const track = usePlayerStore((s) => s.track);
  const lyrics = usePlayerStore((s) => s.lyrics);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const seek = usePlayerStore((s) => s.seek);
  const selectSampleTrack = usePlayerStore((s) => s.selectSampleTrack);

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);

  const activeLineIndex = getActiveLineIndex(lyrics.lines, positionMs);

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden pb-28">
      {/* Dynamic Ambient Stage Glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25 blur-[130px] transition-all duration-1000"
        style={{ background: track.artworkGradient }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          backgroundColor: `rgba(0, 0, 0, ${animationConfig.backgroundOpacity})`,
        }}
      />

      {/* Minimal Floating Top Controls */}
      <div className="relative z-20 px-7 pt-5 flex flex-wrap items-center justify-between gap-3">
        {/* Sample Track Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-full glass-pill">
          {SAMPLE_TRACKS.map((item, idx) => (
            <button
              key={item.track.id}
              type="button"
              onClick={() => selectSampleTrack(idx)}
              className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                trackIndex === idx
                  ? "bg-white/[0.14] text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {item.track.title}
            </button>
          ))}
        </div>

        {/* Contextual Toggles (Progressive Disclosure) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowTimeline((v) => !v);
              setShowCustomizer(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showTimeline
                ? "bg-white text-zinc-950"
                : "glass-pill text-zinc-300 hover:text-white"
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
                ? "bg-amber-400 text-zinc-950 font-semibold"
                : "glass-pill text-zinc-300 hover:text-white"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize
          </button>
        </div>
      </div>

      {/* Central Hero Lyric Stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={animationConfig.style}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            <LyricStage
              lyrics={lyrics}
              positionMs={positionMs}
              config={animationConfig}
              onSeekLine={seek}
            />
          </motion.div>
        </AnimatePresence>

        {/* Contextual Floating Customizer */}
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

        {/* Contextual Floating Timeline Drawer */}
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
              {lyrics.lines.map((line, idx) => {
                const active = idx === activeLineIndex;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => seek(line.startMs)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      active
                        ? "bg-amber-400/15 text-amber-200"
                        : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="font-mono-time text-[10px] text-zinc-500 pt-0.5 shrink-0">
                      {formatTimeMs(line.startMs)}
                    </span>
                    <span className="leading-snug">{line.text}</span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Compact Effect Selector Pill Strip */}
      <div className="relative z-20 flex justify-center px-6">
        <div className="inline-flex items-center gap-1 p-1.5 rounded-full glass-surface overflow-x-auto max-w-full">
          {ANIMATION_STYLE_META.map((style) => {
            const active = animationConfig.style === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setStyle(style.id as LyricStyleId)}
                className={`relative shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active ? "text-zinc-950 font-semibold" : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="studio-style-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white"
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

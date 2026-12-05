import React, { useState } from "react";
import { Check, Maximize2, SlidersHorizontal, X } from "lucide-react";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { LyricStage } from "@/components/lyrics/LyricStage";
import type { LyricStyleId } from "@/types";

export const AnimationGalleryPage: React.FC = () => {
  const [fullscreenStyle, setFullscreenStyle] = useState<LyricStyleId | null>(
    null
  );

  const lyrics = usePlayerStore((s) => s.lyrics);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const status = usePlayerStore((s) => s.status);
  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const isPlaying = status === "playing";

  const handleCustomize = (id: LyricStyleId) => {
    setStyle(id);
    setRoute("studio");
  };

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-32">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono-time uppercase tracking-[0.18em] text-[var(--cad-muted)]">
              Motion Editions
            </p>
            <h1 className="text-3xl font-editorial tracking-tight text-[var(--cad-text)] mt-1">
              Animation Gallery
            </h1>
            <p className="text-sm text-[var(--cad-muted)] mt-1">
              Twelve word-level typographic compositions powered by Cadennce&apos;s shared timeline.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-mono-time glass-pill text-[var(--cad-muted)]">
            Timing: {lyrics?.timingPrecision ?? "none"}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {ANIMATION_STYLE_META.map((style) => {
            const isActive = animationConfig.style === style.id;
            return (
              <div
                key={style.id}
                onClick={() => setStyle(style.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setStyle(style.id);
                }}
                className={`group relative rounded-3xl overflow-hidden border transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[290px] ${
                  isActive
                    ? "border-amber-400/55 bg-zinc-900/65 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                    : "border-white/[0.08] bg-zinc-950/60 hover:border-white/[0.16]"
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-85 group-hover:opacity-100 transition-opacity"
                  style={{ background: style.atmosphere }}
                />

                {/* Top index badge & fullscreen preview button */}
                <div className="relative z-10 px-5 pt-4 flex items-center justify-between">
                  <span className="font-mono-time text-[10px] tracking-widest text-zinc-400">
                    {style.code} · {style.tag.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    aria-label={`Fullscreen preview ${style.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setFullscreenStyle(style.id);
                    }}
                    className="p-1.5 rounded-full glass-pill text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Live Word-Level Animated Preview */}
                <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-6 min-h-[180px]">
                  <LyricStage
                    lyrics={lyrics}
                    positionMs={positionMs}
                    isPlaying={isPlaying}
                    config={{
                      ...animationConfig,
                      style: style.id,
                      fontSizePx: 22,
                      alignment: "center",
                    }}
                  />
                </div>

                {/* Minimal Footer */}
                <div className="relative z-10 px-5 py-3.5 border-t border-white/[0.06] bg-black/35 backdrop-blur-md flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-white">
                        {style.name}
                      </h2>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-400/15 text-amber-300">
                          <Check className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {style.shortDesc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCustomize(style.id);
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-full glass-pill text-[11px] font-medium text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Studio
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Style Preview Modal */}
      {fullscreenStyle && (
        <div className="fixed inset-0 z-50 bg-[#050508]/95 backdrop-blur-2xl flex flex-col justify-between p-8 pb-28">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">
              {ANIMATION_STYLE_META.find((s) => s.id === fullscreenStyle)?.name}
            </span>
            <button
              type="button"
              onClick={() => setFullscreenStyle(null)}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>
          <div className="my-auto">
            <LyricStage
              lyrics={lyrics}
              positionMs={positionMs}
              isPlaying={isPlaying}
              config={{
                ...animationConfig,
                style: fullscreenStyle,
                fontSizePx: 46,
                alignment: "center",
              }}
            />
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                handleCustomize(fullscreenStyle);
                setFullscreenStyle(null);
              }}
              className="px-5 py-2 rounded-full bg-white text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              Use &amp; Customize in Studio
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

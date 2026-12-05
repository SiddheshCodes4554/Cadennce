import React from "react";
import { Check, SlidersHorizontal } from "lucide-react";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { LyricStage } from "@/components/lyrics/LyricStage";
import type { LyricStyleId } from "@/types";

const STYLE_ATMOSPHERE: Record<LyricStyleId, string> = {
  "karaoke-glow":
    "radial-gradient(circle at 30% 30%, rgba(245,158,11,0.22), transparent 65%)",
  "kinetic-typography":
    "radial-gradient(circle at 70% 30%, rgba(251,113,133,0.22), transparent 65%)",
  "cinematic-fade":
    "radial-gradient(circle at 50% 40%, rgba(161,161,170,0.16), transparent 70%)",
  "word-bounce":
    "radial-gradient(circle at 30% 70%, rgba(56,189,248,0.2), transparent 65%)",
  "liquid-glass":
    "radial-gradient(circle at 70% 60%, rgba(129,140,248,0.24), transparent 65%)",
  typewriter:
    "radial-gradient(circle at 50% 50%, rgba(52,211,153,0.16), transparent 68%)",
};

export const AnimationGalleryPage: React.FC = () => {
  const lyrics = usePlayerStore((s) => s.lyrics);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const handleCustomize = (id: LyricStyleId) => {
    setStyle(id);
    setRoute("studio");
  };

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-12 pt-8 pb-28">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Animation Gallery
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Live synchronized previews of all six lyric engines. Select a style or refine it in the Studio.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {ANIMATION_STYLE_META.map((style) => {
            const id = style.id as LyricStyleId;
            const isActive = animationConfig.style === id;

            return (
              <div
                key={id}
                onClick={() => setStyle(id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setStyle(id);
                }}
                className={`group relative rounded-3xl overflow-hidden border transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[270px] ${
                  isActive
                    ? "border-amber-400/50 bg-zinc-900/60 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                    : "border-white/[0.08] bg-zinc-950/60 hover:border-white/[0.16]"
                }`}
              >
                {/* Distinct per-style ambient backdrop */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-80 group-hover:opacity-100 transition-opacity"
                  style={{ background: STYLE_ATMOSPHERE[id] }}
                />

                {/* Live Animated Preview Stage */}
                <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-8 min-h-[175px]">
                  <LyricStage
                    lyrics={lyrics}
                    positionMs={positionMs}
                    config={{
                      ...animationConfig,
                      style: id,
                      fontSizePx: 23,
                      alignment: "center",
                    }}
                  />
                </div>

                {/* Minimal Footer */}
                <div className="relative z-10 px-5 py-4 border-t border-white/[0.06] bg-black/30 backdrop-blur-md flex items-center justify-between gap-4">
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
                      handleCustomize(id);
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-full glass-pill text-[11px] font-medium text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Customize
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

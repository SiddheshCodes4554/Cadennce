import React, { useMemo, useState } from "react";
import { Check, Maximize2, SlidersHorizontal, X } from "lucide-react";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { usePlayerStore } from "@/stores/playerStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { parseLrc } from "@/engines/lyrics/lrcParser";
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
  // Shared 5.2s looping preview clock derived directly from playback positionMs
  const sharedPreviewPosMs = positionMs % 5200;

  const previewTimelines = useMemo(() => {
    const map = new Map<LyricStyleId, ReturnType<typeof parseLrc>>();
    for (const style of ANIMATION_STYLE_META) {
      map.set(
        style.id,
        parseLrc(`[00:00.20] ${style.sampleLyric}`, {
          trackId: `preview-${style.id}`,
          durationMs: 5200,
          provider: "gallery-preview",
        })
      );
    }
    return map;
  }, []);

  const handleCustomize = (id: LyricStyleId) => {
    setStyle(id);
    setRoute("studio");
  };

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-14 pt-8 pb-32">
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
              Six new kinetic typography directions alongside four retained classics, driven by a shared timeline.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-mono-time glass-pill text-[var(--cad-muted)]">
            Timing: {lyrics?.timingPrecision ?? "none"}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {ANIMATION_STYLE_META.map((style) => {
            const isActive = animationConfig.style === style.id;
            const previewLyrics = previewTimelines.get(style.id) ?? lyrics;

            return (
              <div
                key={style.id}
                onClick={() => setStyle(style.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setStyle(style.id);
                }}
                className={`group relative rounded-3xl overflow-hidden border transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[300px] bg-[var(--cad-surface)] ${
                  isActive
                    ? "border-[var(--cad-accent)] ring-1 ring-[var(--cad-accent)]"
                    : "border-[var(--cad-border)] hover:border-[var(--cad-border-strong)]"
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-80 group-hover:opacity-100 transition-opacity"
                  style={{ background: style.atmosphere }}
                />

                {/* Top index badge & fullscreen preview button */}
                <div className="relative z-10 px-5 pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-time text-[10px] tracking-widest text-[var(--cad-muted)]">
                      {style.code} · {style.subtitle.toUpperCase()}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono-time uppercase bg-[var(--cad-pill)] text-[var(--cad-muted)]">
                      {style.tag}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Fullscreen preview ${style.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setFullscreenStyle(style.id);
                    }}
                    className="p-1.5 rounded-full glass-pill text-[var(--cad-muted)] hover:text-[var(--cad-text)] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Live Word-Level Animated Preview */}
                <div className="relative z-10 flex-1 flex items-center justify-center px-5 py-6 min-h-[180px]">
                  <LyricStage
                    lyrics={previewLyrics}
                    positionMs={sharedPreviewPosMs}
                    isPlaying={isPlaying}
                    config={{
                      ...animationConfig,
                      style: style.id,
                      fontSizePx: 22,
                      alignment: "center",
                    }}
                  />
                </div>

                {/* Editorial Footer */}
                <div className="relative z-10 px-5 py-3.5 border-t border-[var(--cad-border)] bg-[var(--cad-ink)]/45 backdrop-blur-md flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-editorial text-[var(--cad-text)]">
                        {style.name}
                      </h2>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-time bg-[var(--cad-pill-hover)] text-[var(--cad-accent)]">
                          <Check className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--cad-muted)] truncate mt-0.5">
                      {style.shortDesc}
                    </p>
                    <p className="text-[10px] font-mono-time text-[var(--cad-muted)]/80 mt-1">
                      Mood: {style.mood}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCustomize(style.id);
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-full glass-pill text-[11px] font-medium text-[var(--cad-text)] flex items-center gap-1.5 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[var(--cad-ink)]/95 backdrop-blur-2xl flex flex-col justify-between p-8 pb-28">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-mono-time uppercase tracking-widest text-[var(--cad-muted)]">
                {ANIMATION_STYLE_META.find((s) => s.id === fullscreenStyle)?.subtitle}
              </span>
              <h3 className="text-2xl font-editorial text-[var(--cad-text)]">
                {ANIMATION_STYLE_META.find((s) => s.id === fullscreenStyle)?.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFullscreenStyle(null)}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs text-[var(--cad-text)] flex items-center gap-1.5 cursor-pointer"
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
              className="px-5 py-2 rounded-full bg-[var(--cad-text)] text-[var(--cad-ink)] text-xs font-semibold cursor-pointer"
            >
              Use &amp; Customize in Studio
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

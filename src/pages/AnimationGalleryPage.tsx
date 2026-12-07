import React, { useEffect, useRef, useState } from "react";
import { Check, Maximize2, SlidersHorizontal, X } from "lucide-react";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import type { LyricStyleId } from "@/types";
import { CINEMATIC_SAMPLE, CINEMATIC_SAMPLE_DURATION_MS } from "@/services/music/cinematicSample";
import { isCinematicStyle } from "@/components/lyrics/cinematicCue";

const PREVIEW_TIMELINE = SAMPLE_TRACKS[0].lyrics;
const PREVIEW_DURATION_MS = CINEMATIC_SAMPLE_DURATION_MS;
const previewFor = (style: LyricStyleId) => isCinematicStyle(style) ? CINEMATIC_SAMPLE : PREVIEW_TIMELINE;

export const AnimationGalleryPage: React.FC = () => {
  const [fullscreenStyle, setFullscreenStyle] = useState<LyricStyleId | null>(
    null
  );
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [previewPositionMs, setPreviewPositionMs] = useState(0);
  const previewAnchor = useRef({ positionMs: 0, timeMs: 0 });

  const animationConfig = useSettingsStore((s) => s.animationConfig);
  const setStyle = useSettingsStore((s) => s.setStyle);
  const setRoute = useNavigationStore((s) => s.setRoute);

  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!fullscreenStyle) return;
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [fullscreenStyle]);

  useEffect(() => {
    if (!previewPlaying) return;
    previewAnchor.current.timeMs = performance.now();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const anchor = previewAnchor.current;
      setPreviewPositionMs((anchor.positionMs + performance.now() - anchor.timeMs) % PREVIEW_DURATION_MS);
    }, 1000 / 30);
    return () => {
      window.clearInterval(timer);
      const anchor = previewAnchor.current;
      anchor.positionMs = (anchor.positionMs + performance.now() - anchor.timeMs) % PREVIEW_DURATION_MS;
    };
  }, [previewPlaying]);

  const seekPreview = (position: number) => {
    previewAnchor.current = { positionMs: position, timeMs: performance.now() };
    setPreviewPositionMs(position);
  };

  const handleCustomize = (id: LyricStyleId) => {
    setStyle(id);
    setRoute("studio");
  };

  return (
    <div className="h-full overflow-y-auto px-8 lg:px-14 pt-8 pb-32">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-editorial tracking-tight text-[var(--cad-text)] mt-1">
              Animation Gallery
            </h1>
            <p className="text-sm text-[var(--cad-muted)] mt-1">
              Preview each style with timed lyrics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="glass-pill rounded-full px-3 py-1.5 text-sm"
              onClick={() => {
                if (previewPlaying) seekPreview(previewPositionMs);
                setPreviewPlaying(!previewPlaying);
              }}>
              {previewPlaying ? "Pause previews" : "Play previews"}
            </button>
            <input type="range" aria-label="Seek sample lyrics" className="w-32 accent-[var(--cad-accent)]"
              min={0} max={PREVIEW_DURATION_MS - 1} value={previewPositionMs}
              onChange={(e) => seekPreview(e.currentTarget.valueAsNumber)} />
          </div>
        </div>

        <div className="proof-gallery grid grid-cols-1 lg:grid-cols-2 gap-6">
          {ANIMATION_STYLE_META.map((style) => {
            const isActive = animationConfig.style === style.id;

            return (
              <div
                key={style.id}
                data-proof={style.id}
                onClick={() => setStyle(style.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setStyle(style.id); }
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
                    lyrics={previewFor(style.id)}
                    positionMs={previewPositionMs}
                    isPlaying={previewPlaying}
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
                    <p className="text-xs text-[var(--cad-muted)] mt-0.5">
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
        <dialog ref={dialogRef} onCancel={() => setFullscreenStyle(null)} aria-label="Style preview" className="gallery-dialog">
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
              lyrics={previewFor(fullscreenStyle)}
              positionMs={previewPositionMs}
              isPlaying={previewPlaying}
              config={{
                ...animationConfig,
                style: fullscreenStyle,
                fontSizePx: 46,
                alignment: "center",
              }}
            />
          </div>
          <div className="flex flex-wrap gap-4 items-center justify-center">
            <button type="button" className="glass-pill rounded-full px-4 py-2 text-xs" onClick={() => setPreviewPlaying(v => !v)}>{previewPlaying ? "Pause" : "Play"}</button>
            <input type="range" aria-label="Seek enlarged preview" min={0} max={PREVIEW_DURATION_MS - 1} value={previewPositionMs} onChange={e => seekPreview(e.currentTarget.valueAsNumber)} />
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
        </dialog>
      )}
    </div>
  );
};

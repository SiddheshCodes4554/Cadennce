import React, { useEffect, useRef, useState } from "react";
import { Check, Maximize2, SlidersHorizontal, X } from "lucide-react";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { LyricStage } from "@/components/lyrics/LyricStage";
import type { LyricStyleId } from "@/types";
import { CINEMATIC_SAMPLE, CINEMATIC_SAMPLE_DURATION_MS } from "@/services/music/cinematicSample";
const PREVIEW_DURATION_MS = CINEMATIC_SAMPLE_DURATION_MS;

export const AnimationGalleryPage: React.FC = () => {
  const [fullscreenStyle, setFullscreenStyle] = useState<LyricStyleId | null>(
    null
  );
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [previewPositionMs, setPreviewPositionMs] = useState(0);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange",change);
    return () => document.removeEventListener("visibilitychange",change);
  }, []);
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
    if (!previewPlaying || !visible) return;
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
  }, [previewPlaying, visible]);

  const seekPreview = (position: number) => {
    previewAnchor.current = { positionMs: position, timeMs: performance.now() };
    setPreviewPositionMs(position);
  };

  const handleCustomize = (id: LyricStyleId) => {
    setStyle(id);
    setRoute("studio");
  };

  return (
    <div className="workspace-scroll">
      <div className="workspace-content">
        <div className="workspace-heading">
          <div>
            <h1 className="text-3xl font-editorial tracking-tight text-[var(--cad-text)] mt-1">
              Style gallery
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

        <div className="style-gallery">
          {ANIMATION_STYLE_META.map(style => {
            const isActive = animationConfig.style === style.id;
            return (
              <article className="style-preview" data-active={isActive} key={style.id}>
                <header className="style-preview-header">
                  <h2><small>{style.code}</small>{style.name}</h2>
                  <button type="button" className="listening-icon" aria-label={'Fullscreen preview ' + style.name}
                    onClick={() => setFullscreenStyle(style.id)}><Maximize2 size={16} aria-hidden="true" /></button>
                </header>
                <div className="style-preview-lyric">
                  <LyricStage lyrics={CINEMATIC_SAMPLE} positionMs={previewPositionMs} isPlaying={previewPlaying}
                    config={{ ...animationConfig, style: style.id, fontSizePx: 24, alignment: "center" }} />
                </div>
                <div className="style-preview-footer">
                  <p>{style.shortDesc}</p>
                  <div>
                    <button type="button" className="listening-action" aria-label={'Customize ' + style.name}
                      onClick={() => handleCustomize(style.id)}><SlidersHorizontal size={14} aria-hidden="true" />Edit</button>
                    <button type="button" className="listening-action" aria-pressed={isActive}
                      aria-label={'Use ' + style.name} onClick={() => setStyle(style.id)}>
                      {isActive ? <><Check size={14} aria-hidden="true" />In use</> : "Use style"}
                    </button>
                  </div>
                </div>
              </article>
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
          <div className="my-auto exhibit">
            <LyricStage
              lyrics={CINEMATIC_SAMPLE}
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

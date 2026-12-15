import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pin, Play, Pause, Maximize2, SlidersHorizontal, X } from "lucide-react";
import { ANIMATION_STYLE_META } from "@/components/lyrics/types";
import { useSettingsStore } from "@/stores/settingsStore";
import { useNavigationStore } from "@/stores/navigationStore";
import { LyricStage } from "@/components/lyrics/LyricStage";
import type { LyricStyleId } from "@/types";
import { CINEMATIC_SAMPLE, CINEMATIC_SAMPLE_DURATION_MS } from "@/services/music/cinematicSample";
const PREVIEW_DURATION_MS = CINEMATIC_SAMPLE_DURATION_MS;

// Static thumbnails should not re-render at the preview clock's frame rate.
const StyleTile = React.memo(function StyleTile({ style }: { style: LyricStyleId }) {
  const config = useSettingsStore(s => s.animationConfig);
  return <div aria-hidden="true" className="look-tile exhibit">
    <LyricStage lyrics={CINEMATIC_SAMPLE} positionMs={1600} isPlaying={false}
      config={{ ...config, style, fontSizePx: 22, timingMode: "word", alignment: "center" }} />
  </div>;
});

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
  const pins = useSettingsStore(s => s.pins);
  const togglePin = useSettingsStore(s => s.togglePin);
  const [preview, setPreview] = useState(animationConfig.style);
  const [onlyPins, setOnlyPins] = useState(false);
  const styles = onlyPins && pins.length ? ANIMATION_STYLE_META.filter(s => pins.includes(s.id)) : ANIMATION_STYLE_META;
  const current = styles.find(s => s.id === preview) ?? styles[0];
  const step = (delta: number) => setPreview(styles[(styles.indexOf(current) + delta + styles.length) % styles.length].id);
  const selected = current.id === animationConfig.style;
  const pinned = pins.includes(current.id);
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
      <div className="workspace-content look-page">
        <div className="workspace-heading">
          <h1>Style gallery</h1>
          <div className="look-filters">
            <button aria-pressed={!onlyPins || !pins.length} onClick={() => setOnlyPins(false)}>All styles · {ANIMATION_STYLE_META.length}</button>
            <button aria-pressed={onlyPins && !!pins.length} disabled={!pins.length}
              onClick={() => setOnlyPins(true)}>Pinned · {pins.length}</button>
          </div>
        </div>
        <section className="look-book" aria-label="Preview styles">
          <div className="look-stage exhibit" id="style-stage">
            <LyricStage lyrics={CINEMATIC_SAMPLE} positionMs={previewPositionMs} isPlaying={previewPlaying}
              config={{ ...animationConfig, style: current.id, timingMode: "word", alignment: "center" }} />
            <button className="look-prev" aria-label="Previous style" onClick={() => step(-1)}><ChevronLeft /></button>
            <button className="look-next" aria-label="Next style" onClick={() => step(1)}><ChevronRight /></button>
            <button className="look-expand" aria-label="Fullscreen preview" onClick={() => setFullscreenStyle(current.id)}><Maximize2 size={17}/></button>
            <div className="look-scrub">
              <button aria-label={previewPlaying ? "Pause preview" : "Play preview"} onClick={() => setPreviewPlaying(v => !v)}>
                {previewPlaying ? <Pause size={15}/> : <Play size={15}/>}
              </button>
              <input type="range" aria-label="Seek sample lyrics" min={0} max={PREVIEW_DURATION_MS - 1}
                value={previewPositionMs} onChange={e => seekPreview(e.currentTarget.valueAsNumber)} />
            </div>
          </div>
          <div className="look-caption">
            <div aria-live="polite"><h2>{current.name}</h2><p>{current.shortDesc}</p></div>
            <div className="listening-actions">
              <button className="listening-icon" aria-label="Pin style" title={pinned ? "Unpin" : "Pin for quick access"}
                aria-pressed={pinned} onClick={() => { if (pinned && pins.length === 1) setOnlyPins(false); togglePin(current.id); }}>
                <Pin size={16} fill={pinned ? "currentColor" : "none"}/>
              </button>
              <button className="listening-action" onClick={() => handleCustomize(current.id)}><SlidersHorizontal size={15}/>Use & edit</button>
              <button className="look-use" disabled={selected} onClick={() => setStyle(current.id)}>
                {selected ? <><Check size={16}/>In use</> : "Use style"}
              </button>
            </div>
          </div>
          <div className="look-grid">
            {styles.map(style => <button key={style.id} aria-pressed={style.id === current.id}
              onClick={() => { setPreview(style.id); document.getElementById("style-stage")?.scrollIntoView({block:"nearest"}); }} title={style.name}>
              <StyleTile style={style.id} />
              <span>{style.name}{style.id === animationConfig.style && <Check size={14} aria-label="In use" />}
                {pins.includes(style.id) && <Pin size={12} aria-label="Pinned"/>}</span>
            </button>)}
          </div>
        </section>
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
                style: fullscreenStyle, timingMode: "word",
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

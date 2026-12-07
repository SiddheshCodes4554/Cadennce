import type { CSSProperties } from "react";
import { useCinematicCue, editorialLayout } from "./cinematicCue";
import type { LyricRendererProps } from "./types";

export function KineticEditorial(props: LyricRendererProps) {
  const cue = useCinematicCue(props);
  if (!cue) return null;
  const { compact, config, snapshot } = props;
  const { text, id } = cue.active;
  const ordinal = snapshot.activeLineIndex + Math.max(0, cue.wordIndex);
  const layout = editorialLayout(text, ordinal, cue.finalWord);
  const length = Array.from(text).length;
  const isLatin = /^[\p{Script=Latin}\p{N}\p{P}\s]+$/u.test(text);
  const letters = layout === "assembly" && isLatin && /^[A-Za-z]+$/.test(text) ? Array.from(text) : null;
  const motion = cue.rest * cue.intensity;
  const style = {
    "--entry": motion,
    "--cue-progress": cue.progress,
    "--kinetic-size": compact ? `min(${Math.min(45, config.fontSizePx * 1.5)}px, ${Math.max(2.8, 174 / Math.max(6, length))}cqi)`
      : Math.min(21, 139 / Math.max(6, length)) * Math.max(.72, Math.min(1.3, config.fontSizePx / 38)) + "cqi",
  } as CSSProperties;

  return (
    <div className="kinetic-editorial cinematic-scene" data-layout={layout} data-precision={cue.precision}
      data-cue={id} data-script={isLatin ? "latin" : "any"} style={style}>
      <div className="kinetic-light cinematic-decoration" aria-hidden="true" />
      <div className="kinetic-rule cinematic-decoration" aria-hidden="true" />
      {cue.previous && <span className="kinetic-echo cinematic-decoration cinematic-motion" aria-hidden="true" dir="auto">{cue.previous.text}</span>}
      <div className="kinetic-typeset" data-align={config.alignment}>
        <p className="kinetic-hero cinematic-motion" dir="auto" aria-label={letters ? text : undefined}>
          {letters ? letters.map((letter, index) => (
            <span key={index} aria-hidden="true" className="kinetic-fragment cinematic-motion" style={{ "--letter": index } as CSSProperties}>{letter}</span>
          )) : text}
        </p>
        {cue.next && <p className="kinetic-next cinematic-decoration cinematic-motion" dir="auto" aria-hidden="true">{cue.next.text}</p>}
      </div>
    </div>
  );
}

import type { CSSProperties } from "react";
import { useCinematicCue } from "./cinematicCue";
import type { LyricRendererProps } from "./types";

export function FloatingGlass(props: LyricRendererProps) {
  const cue = useCinematicCue(props);
  if (!cue) return null;
  const { config, compact } = props;
  const { text, id } = cue.active;
  const length = Array.from(text).length;
  const style = {
    "--approach": cue.rest * Math.min(1, cue.intensity),
    "--glass-size": `min(${config.fontSizePx * (compact ? 1.25 : 2.3)}px, ${Math.max(4, Math.min(17, 117 / Math.sqrt(length || 1)))}cqi)`,
  } as CSSProperties;

  return (
    <div className="floating-glass cinematic-scene" data-cue={id} data-precision={cue.precision}
      data-align={config.alignment} style={style}>
      {!compact && <p className="floating-context floating-previous" dir="auto" aria-hidden="true">{cue.previous?.text}</p>}
      <p className="floating-lyric cinematic-motion" dir="auto">{text}</p>
      {!compact && <p className="floating-context floating-next" dir="auto" aria-hidden="true">{cue.next?.text}</p>}
    </div>
  );
}

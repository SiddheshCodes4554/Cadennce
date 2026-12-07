import type { CSSProperties } from "react";
import { useCinematicCue } from "./cinematicCue";
import type { LyricRendererProps } from "./types";

type Pose = [number, number, number, number, number, number];
// Scene coordinates in percentages, followed by depth, yaw, roll and scale.
const DISTANT: Pose = [24, -30, -105, -19, 11, .65];
const FOCAL: Pose = [0, 0, 12, -4, -2, 1];
const OUTGOING: Pose = [-34, 27, -82, 24, -12, .58];
const CONNECTOR: Pose = [-8, 12, 8, 5, 3, .92];
const isConnector = (text: string) => /^(the|and|of|to|a|you)$/i.test(text);

function tween(from: Pose, to: Pose, weight: number) {
  const [x, y, z, yaw, roll, scale] = from.map((value, index) => value + (to[index] - value) * weight);
  return `translate(-50%, -50%) translate3d(${x}%, ${y}%, ${z}px) rotateY(${yaw}deg) rotateZ(${roll}deg) scale(${scale})`;
}

export function FloatingGlass(props: LyricRendererProps) {
  const cue = useCinematicCue(props);
  if (!cue) return null;
  const { positionMs, config, compact } = props;
  const { text, id } = cue.active;
  const connector = isConnector(text);
  const layout = cue.wordIndex < 0 ? "horizon" : connector ? "connector" : cue.finalWord ? "horizon" : "hero";
  const focal = connector ? CONNECTOR : FOCAL;
  const previousFocal = cue.previous && isConnector(cue.previous.text) ? CONNECTOR : FOCAL;
  const angle = positionMs / 6200;
  const entrance = 1 - cue.rest * Math.min(1, cue.intensity);
  const size = Array.from(text).length;
  const style = {
    "--drift": Math.sin(angle) * 2,
    "--sway": Math.cos(angle * .71) * 2,
    "--approach": 1 - entrance,
    "--glass-size": compact ? `min(${Math.min(44, config.fontSizePx * 1.35)}px, ${Math.max(2.8, 160 / Math.max(6, size))}cqi)`
      : Math.max(3, Math.min(10.5, 91 / Math.max(8, size * .67))) * Math.max(.72, Math.min(1.3, config.fontSizePx / 38)) + "cqi",
  } as CSSProperties;

  const frames = [
    { role: "previous", card: cue.previous, pose: tween(previousFocal, OUTGOING, entrance) },
    { role: "next", card: cue.next, pose: tween(DISTANT, [42, -28, -115, -21, 12, .52], 1 - entrance) },
    { role: "active", card: cue.active, pose: tween(DISTANT, focal, entrance) },
  ] as const;
  return (
    <div className="floating-glass cinematic-scene" data-layout={layout}
      data-cue={id} data-precision={cue.precision} style={style}>
      <div className="glass-sky cinematic-decoration cinematic-motion" aria-hidden="true" />
      <div className="glass-world">
        <div className="glass-frame glass-frame-side cinematic-decoration cinematic-motion" aria-hidden="true" />
        <div className="glass-frame glass-frame-distant cinematic-decoration cinematic-motion" aria-hidden="true" />
        {frames.map(({ role, card, pose }) => card && (role === "active" || !compact) && (
          <div key={card.id} className="glass-frame glass-word-panel cinematic-motion" data-role={role}
            data-align={config.alignment} aria-hidden={role !== "active" || undefined}
            style={{ "--panel-pose": pose } as CSSProperties}>
            <p className="glass-lyric cinematic-motion" dir="auto">{card.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

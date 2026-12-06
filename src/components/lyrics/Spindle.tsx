import type { CSSProperties } from "react";
import type { LyricRendererProps } from "./types";
import { getFontFamilyClass, getAlignmentClasses } from "./styleHelpers";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";

export function Spindle({ snapshot, config, positionMs }: LyricRendererProps) {
  const line = snapshot.activeLine;
  if (!line) return null;

  const entrance = clamp01((positionMs - line.startTime) * config.speed / Math.max(1, config.transitionDurationMs));
  const release = clamp01((line.endTime - positionMs) / 180);
  const { flexJustify } = getAlignmentClasses(config.alignment);
  return (
    <div className="spindle-score" style={{
      "--record-angle": snapshot.lineProgress * 360 + "deg",
      "--record-color": config.glowColor,
      color: config.primaryColor,
    } as CSSProperties}>
      <div className="score-disc lyric-motion-decoration" aria-hidden="true"><i /></div>
      <div className={getFontFamilyClass(config.fontFamily)}>
        <div className={"score-words flex flex-wrap " + flexJustify} style={{
          fontSize: "min(" + config.fontSizePx * 1.18 + "px, 10cqi)",
          fontWeight: config.fontWeight,
          lineHeight: Math.max(1.12, config.lineSpacing),
          gap: "0.12em " + config.wordSpacing + "em",
          opacity: 0.72 + 0.28 * Math.min(entrance, release),
          transform: "translateY(" + (1 - entrance) * 8 * config.intensity + "px)",
        }}>
          {line.words.map(word => {
            const progress = getWordProgress(word, positionMs);
            return <span className="score-word lyric-motion-word" key={word.id}
              style={{ color: progress > 0 ? config.primaryColor : "color-mix(in srgb, currentColor 65%, " + config.inactiveColor + ")" }}>
              {word.text}<i aria-hidden="true" style={{ transform: "scaleX(" + progress + ")" }} />
            </span>;
          })}
        </div>
      </div>
    </div>
  );
}

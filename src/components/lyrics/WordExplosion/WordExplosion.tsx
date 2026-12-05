import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import {
  easeOutBack,
  getDirectionVector,
  getWordEmphasisScale,
  seededUnit,
} from "@/engines/animation/wordMotion";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const WordExplosion: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
  onSeekLine,
}) => {
  const { activeLine, previousLines, upcomingLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      {previousLines.slice(-1).map((line) => (
        <button
          key={line.id}
          type="button"
          onClick={() => onSeekLine?.(line.startTime)}
          className="text-sm opacity-25 hover:opacity-55 transition-opacity cursor-pointer"
          style={{ color: config.inactiveColor }}
        >
          {line.text}
        </button>
      ))}

      {activeLine && (
        <div
          className={`flex flex-wrap items-baseline ${align.flexJustify}`}
          style={{
            gap: `${Math.max(0.38, config.wordSpacing * 1.35)}em`,
            lineHeight: config.lineSpacing,
          }}
        >
          {activeLine.words.map((word, idx) => {
            const p = getWordProgress(word, positionMs);
            const hasStarted = positionMs >= word.startTime;
            const entrance = hasStarted ? easeOutBack(clamp01(p * 2.2)) : 0;
            const dir = getDirectionVector(config.motionDirection, idx);
            const rx = seededUnit(idx + 11) * 10 * config.intensity;
            const ox = seededUnit(idx + 3) * 10 * config.intensity + dir.dx * 12;
            const oy = seededUnit(idx + 7) * 18 * config.intensity + dir.dy * 24;
            const emp = Math.min(1.14, getWordEmphasisScale(word, config.intensity));
            const isActive = p > 0 && p < 1;

            const tx = (1 - entrance) * ox;
            const ty = (1 - entrance) * oy;
            const rot = (1 - entrance) * rx;
            const sc = hasStarted
              ? (0.65 + 0.35 * entrance) * emp * (isActive ? 1.04 : 1)
              : 0.78;

            return (
              <span
                key={word.id}
                className={`${fontClass} inline-block will-change-transform`}
                style={{
                  fontSize: `${config.fontSizePx * (word.emphasis && word.emphasis > 1.1 ? 1.16 : 1)}px`,
                  fontWeight:
                    word.emphasis && word.emphasis > 1.1
                      ? 800
                      : config.fontWeight,
                  opacity: hasStarted ? clamp01(0.35 + entrance * 0.65) : 0.16,
                  transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
                  color:
                    isActive
                      ? config.glowColor
                      : hasStarted
                      ? config.primaryColor
                      : config.inactiveColor,
                  textShadow: isActive
                    ? `0 0 ${Math.round(28 * config.intensity)}px ${config.glowColor}`
                    : "none",
                }}
              >
                {word.text}
              </span>
            );
          })}
        </div>
      )}

      {upcomingLines.slice(0, 1).map((line) => (
        <button
          key={line.id}
          type="button"
          onClick={() => onSeekLine?.(line.startTime)}
          className="text-sm opacity-30 hover:opacity-60 transition-opacity cursor-pointer"
          style={{ color: config.inactiveColor }}
        >
          {line.text}
        </button>
      ))}
    </div>
  );
};

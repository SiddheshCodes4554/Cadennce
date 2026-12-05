import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const KaraokePro: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
  onSeekLine,
}) => {
  const { previousLines, activeLine, upcomingLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  return (
    <div
      className={`flex flex-col justify-center gap-5 w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      {previousLines.slice(-1).map((line) => (
        <button
          key={line.id}
          type="button"
          onClick={() => onSeekLine?.(line.startTime)}
          className={`${fontClass} text-lg opacity-30 hover:opacity-60 transition-opacity cursor-pointer`}
          style={{ color: config.inactiveColor }}
        >
          {line.text}
        </button>
      ))}

      {activeLine && (
        <div
          className={`flex flex-wrap items-baseline ${align.flexJustify}`}
          style={{
            gap: `${config.wordSpacing}em`,
            lineHeight: config.lineSpacing,
            fontSize: `${config.fontSizePx}px`,
            fontWeight: config.fontWeight,
          }}
        >
          {activeLine.words.map((word) => {
            const p = getWordProgress(word, positionMs);
            const pct = Math.round(p * 100);
            const isActive = p > 0 && p < 1;

            return (
              <span
                key={word.id}
                className={`${fontClass} inline-block bg-clip-text text-transparent transition-transform duration-150`}
                style={{
                  backgroundImage: `linear-gradient(90deg, ${config.glowColor} 0%, ${config.primaryColor} ${pct}%, ${config.inactiveColor} ${pct}%)`,
                  transform: isActive
                    ? `translateY(${-2.5 * config.intensity}px) scale(${1 + 0.04 * config.intensity})`
                    : "translateY(0) scale(1)",
                  filter:
                    p > 0.05
                      ? `drop-shadow(0 0 ${Math.round(12 * config.intensity * p)}px ${config.glowColor})`
                      : "none",
                }}
              >
                {word.text}
              </span>
            );
          })}
        </div>
      )}

      {upcomingLines.slice(0, 2).map((line, i) => (
        <button
          key={line.id}
          type="button"
          onClick={() => onSeekLine?.(line.startTime)}
          className={`${fontClass} text-lg transition-opacity cursor-pointer`}
          style={{
            color: config.inactiveColor,
            opacity: i === 0 ? 0.35 : 0.18,
          }}
        >
          {line.text}
        </button>
      ))}
    </div>
  );
};

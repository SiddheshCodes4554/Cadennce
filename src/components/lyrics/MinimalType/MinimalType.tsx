import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const MinimalType: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
  onSeekLine,
}) => {
  const { activeLine, upcomingLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-3xl mx-auto px-6 select-none ${align.container}`}
    >
      <div
        className={`flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          gap: `${config.wordSpacing * 1.15}em`,
          lineHeight: config.lineSpacing,
          fontSize: `${config.fontSizePx * 0.9}px`,
          fontWeight: Math.min(600, config.fontWeight),
          letterSpacing: "-0.02em",
        }}
      >
        {activeLine.words.map((word) => {
          const p = getWordProgress(word, positionMs);
          const lit = p > 0;

          return (
            <span
              key={word.id}
              className={`${fontClass} transition-opacity duration-300`}
              style={{
                color: config.primaryColor,
                opacity: lit ? 1 : 0.24,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>

      {upcomingLines[0] && (
        <button
          type="button"
          onClick={() => onSeekLine?.(upcomingLines[0].startTime)}
          className="text-xs font-mono tracking-wide opacity-30 hover:opacity-65 transition-opacity cursor-pointer"
          style={{ color: config.inactiveColor }}
        >
          {upcomingLines[0].text}
        </button>
      )}
    </div>
  );
};

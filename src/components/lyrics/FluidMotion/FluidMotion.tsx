import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const FluidMotion: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
}) => {
  const { activeLine } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  return (
    <div
      className={`flex flex-col justify-center w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        className={`flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          gap: `${config.wordSpacing * 1.15}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word) => {
          const p = getWordProgress(word, positionMs);
          const isActive = p > 0 && p < 1;
          const wave = isActive ? Math.sin(p * Math.PI) : 0;
          const stretchX = 1 + wave * 0.14 * config.intensity;
          const skew = wave * -6 * config.intensity;
          const tracking = wave * 0.08 * config.intensity;

          return (
            <span
              key={word.id}
              className={`${fontClass} inline-block will-change-transform transition-[color,opacity] duration-200`}
              style={{
                fontSize: `${config.fontSizePx}px`,
                fontWeight: config.fontWeight,
                letterSpacing: `${tracking}em`,
                transform: `scaleX(${stretchX}) skewX(${skew}deg)`,
                color: isActive
                  ? config.glowColor
                  : p >= 1
                  ? config.primaryColor
                  : config.inactiveColor,
                opacity: p > 0 ? 1 : 0.35,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

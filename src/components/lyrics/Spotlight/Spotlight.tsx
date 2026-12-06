import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const Spotlight: React.FC<LyricRendererProps> = ({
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
      className={`relative flex flex-col justify-center w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        className={`flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          gap: `${config.wordSpacing * 1.1}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word) => {
          const p = getWordProgress(word, positionMs);
          const isActive = p > 0 && p < 1;

          return (
            <span
              key={word.id}
              className={`${fontClass} relative inline-block transition-all duration-100`}
              style={{
                fontSize: `${config.fontSizePx}px`,
                fontWeight: config.fontWeight,
                opacity: isActive ? 1 : 0.78,
                filter: isActive ? "blur(0px)" : "blur(0.45px)",
                transform: isActive ? "scale(1.08)" : "scale(0.98)",
                color: isActive ? config.primaryColor : `color-mix(in srgb, ${config.primaryColor} 62%, ${config.inactiveColor})`,
                textShadow: isActive
                  ? `0 0 ${Math.round(32 * config.intensity)}px ${config.glowColor}`
                  : "none",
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

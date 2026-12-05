import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/KaraokeGlow/KaraokeGlow";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const WordBounce: React.FC<LyricRendererProps> = ({
  lines,
  activeIndex,
  positionMs,
  config,
}) => {
  const activeLine = lines[activeIndex];
  const nextLine = lines[activeIndex + 1];
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  if (!activeLine) return null;

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-3xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        style={{
          fontSize: `${config.fontSizePx}px`,
          lineHeight: config.lineSpacing,
          fontWeight: config.fontWeight,
        }}
        className={`${fontClass} flex flex-wrap gap-x-[0.3em] ${align.flexJustify}`}
      >
        {activeLine.words ? (
          activeLine.words.map((word, idx) => {
            const p = getWordProgress(word, positionMs);
            const active = p > 0 && p < 1;
            const bounceY = active
              ? -Math.sin(p * Math.PI) * 15 * config.intensity
              : 0;
            return (
              <span
                key={`${activeLine.id}-${idx}`}
                style={{
                  transform: `translateY(${bounceY}px) scale(${active ? 1 + 0.08 * config.intensity : 1})`,
                  color: p > 0 ? config.primaryColor : config.inactiveColor,
                  transition: "color 140ms ease",
                }}
                className="inline-block will-change-transform"
              >
                {word.text}
              </span>
            );
          })
        ) : (
          <span style={{ color: config.primaryColor }}>{activeLine.text}</span>
        )}
      </div>

      {nextLine && (
        <p className="text-sm opacity-45" style={{ color: config.inactiveColor }}>
          {nextLine.text}
        </p>
      )}
    </div>
  );
};

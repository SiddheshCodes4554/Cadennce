import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import { easeOutCubic } from "@/engines/animation/wordMotion";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

/**
 * C. INK BLOOM — Organic Reveal
 * Words emerge smoothly from a soft diffused tracking state, settling gently
 * into crisp editorial focus without heavy GPU blur filters.
 */
export const InkBloom: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
  onSeekLine,
}) => {
  const { activeLine, upcomingLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(
    config.fontFamily === "sans" ? "editorial" : config.fontFamily
  );

  if (!activeLine) return null;

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        className={`flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          gap: `${Math.max(0.32, config.wordSpacing * 1.15)}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word) => {
          const p = getWordProgress(word, positionMs);
          const started = positionMs >= word.startTime;
          const bloom = started ? easeOutCubic(clamp01(p * 1.7)) : 0;
          const trackingEm = (1 - bloom) * 0.14 * config.intensity;
          const scale = started ? 0.93 + 0.07 * bloom : 0.93;

          return (
            <span
              key={word.id}
              className={`${fontClass} inline-block will-change-transform transition-[color] duration-200`}
              style={{
                fontSize: `${Math.round(config.fontSizePx * 1.08)}px`,
                fontWeight: config.fontWeight,
                letterSpacing: `${trackingEm.toFixed(3)}em`,
                transform: `scale(${scale.toFixed(3)})`,
                opacity: started ? 0.25 + 0.75 * bloom : 0.2,
                color:
                  p > 0 && p < 1
                    ? config.glowColor
                    : started
                    ? config.primaryColor
                    : config.inactiveColor,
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
          className={`${fontClass} italic text-base opacity-30 hover:opacity-60 transition-opacity cursor-pointer`}
          style={{ color: config.inactiveColor }}
        >
          {upcomingLines[0].text}
        </button>
      )}
    </div>
  );
};

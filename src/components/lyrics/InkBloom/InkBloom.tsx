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
          columnGap: config.fontSizePx * config.wordSpacing,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word, index) => {
          const p = getWordProgress(word, positionMs);
          const started = positionMs >= word.startTime;
          const bloom = started ? easeOutCubic(clamp01(p * 1.7)) : 0;
          const trackingEm = (1 - bloom) * 0.07 * config.intensity;
          const scale = started ? 0.93 + 0.07 * bloom : 0.93;

          return (
            <span
              key={word.id}
              className={`${fontClass} lyric-motion-word relative inline-block`}
              style={{
                fontSize: `min(${Math.round(config.fontSizePx * (index === 0 ? 1.75 : 1.08))}px, 14cqi)`,
                fontStyle: index === 0 ? "italic" : "normal",
                fontWeight: config.fontWeight,
                letterSpacing: "0.01em",
                transform: `scale(${scale.toFixed(3)}) skewX(${trackingEm * -30}deg)`,
                opacity: started ? 0.55 + 0.45 * bloom : .86,
                filter: `blur(${started ? (1 - bloom) * 2.6 * config.intensity : 0}px)`,
                color:
                  p > 0 && p < 1
                    ? config.glowColor
                    : started
                    ? config.primaryColor
                    : `color-mix(in srgb, ${config.primaryColor} 52%, ${config.inactiveColor})`,
              }}
            >
              {word.text}
              {p > 0 && p < 1 && (
                <span aria-hidden className="lyric-motion-decoration pointer-events-none absolute inset-0" style={{
                  color: config.glowColor,
                  opacity: (1 - bloom) * 0.65,
                  transform: `scale(${1 + bloom * 0.22 * config.intensity})`,
                  filter: `blur(${1 + bloom * 5}px)`,
                }}>{word.text}</span>
              )}
            </span>
          );
        })}
      </div>

      {upcomingLines[0] && (
        <button
          type="button"
          onClick={() => onSeekLine?.(upcomingLines[0].startTime)}
          className={`${fontClass} italic text-base opacity-75 hover:opacity-60 transition-opacity cursor-pointer`}
          style={{ color: config.inactiveColor }}
        >
          {upcomingLines[0].text}
        </button>
      )}
    </div>
  );
};

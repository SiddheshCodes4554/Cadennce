import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import { easeOutCubic } from "@/engines/animation/wordMotion";
import { getAlignmentClasses, getFontFamilyClass } from "@/components/lyrics/styleHelpers";

/**
 * F. CASCADE — Vertical Word Architecture
 * Structured staggered vertical word sequence that scales cleanly across
 * short and long lyric lines without clipping or overlap.
 */
export const Cascade: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
}) => {
  const { activeLine } = snapshot;
  const { flexJustify } = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  const dense = activeLine.words.length > 7;

  return (
    <div className={`w-full max-w-4xl mx-auto px-3 flex flex-wrap items-start gap-x-3 @lg:gap-x-5 gap-y-2 select-none ${flexJustify}`}>
      {activeLine.words.map((word, idx) => {
        const p = getWordProgress(word, positionMs);
        const started = positionMs >= word.startTime;
        const enter = started ? easeOutCubic(clamp01(p * 2.4)) : 0;
        const isActive = p > 0 && p < 1;
        const stepOffset = (idx % (dense ? 2 : 3)) * (dense ? 12 : 16) * config.intensity;
        const sign = config.motionDirection === "down" ||
          (config.motionDirection === "alternating" && idx % 2 === 1) ? -1 : 1;
        const travel = (1 - enter) * 21 * sign * config.intensity;

        return (
          <div
            key={word.id}
            style={{ marginTop: `${stepOffset}px` }}
            className="flex max-w-full flex-col items-center border-s border-current/20 ps-2"
          >
            <span
              className={`${fontClass} lyric-motion-word inline-block wrap-anywhere`}
              style={{
                fontSize: `min(${Math.round(config.fontSizePx * (dense ? 0.86 : 1.04))}px, 10cqi)`,
                fontWeight: config.fontWeight,
                opacity: started ? 0.4 + 0.6 * enter : 0.18,
                transform: `translate3d(0, ${travel.toFixed(1)}px, 0)`,
                color: isActive ? config.glowColor : config.primaryColor,
              }}
            >
              {word.text}
            </span>
            <span
              aria-hidden
              className="lyric-motion-decoration mt-1.5 h-[2px] w-full origin-left rounded-full"
              style={{
                transform: `scaleX(${p})`,
                backgroundColor: config.glowColor,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

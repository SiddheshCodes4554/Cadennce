import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import { easeOutCubic } from "@/engines/animation/wordMotion";
import { getFontFamilyClass } from "@/components/lyrics/styleHelpers";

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
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  const sign = config.motionDirection === "down" ? -1 : 1;
  const dense = activeLine.words.length > 7;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 flex flex-wrap items-start justify-center gap-x-5 gap-y-3 select-none">
      {activeLine.words.map((word, idx) => {
        const p = getWordProgress(word, positionMs);
        const started = positionMs >= word.startTime;
        const enter = started ? easeOutCubic(clamp01(p * 2.4)) : 0;
        const isActive = p > 0 && p < 1;
        const stepOffset = (idx % (dense ? 2 : 3)) * (dense ? 12 : 16) * config.intensity;
        const travel = (1 - enter) * 26 * sign * config.intensity;

        return (
          <div
            key={word.id}
            style={{ marginTop: `${stepOffset}px` }}
            className="flex flex-col items-center"
          >
            <span
              className={`${fontClass} inline-block will-change-transform motion-reduce:!transform-none transition-colors duration-100`}
              style={{
                fontSize: `${Math.round(config.fontSizePx * (dense ? 0.86 : 0.96))}px`,
                fontWeight: isActive ? 800 : config.fontWeight,
                opacity: started ? 0.4 + 0.6 * enter : 0.18,
                transform: `translate3d(0, ${travel.toFixed(1)}px, 0)`,
                color: isActive ? config.glowColor : config.primaryColor,
              }}
            >
              {word.text}
            </span>
            <span
              className="mt-1.5 h-[2px] rounded-full transition-all duration-150"
              style={{
                width: isActive ? "100%" : "0%",
                backgroundColor: config.glowColor,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import { easeOutCubic } from "@/engines/animation/wordMotion";
import { getFontFamilyClass } from "@/components/lyrics/styleHelpers";

export const VerticalCascade: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
}) => {
  const { activeLine } = snapshot;
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  const sign = config.motionDirection === "down" ? -1 : 1;

  return (
    <div className="w-full max-w-4xl mx-auto px-6 flex flex-wrap items-start justify-center gap-x-6 gap-y-4 select-none">
      {activeLine.words.map((word, idx) => {
        const p = getWordProgress(word, positionMs);
        const started = positionMs >= word.startTime;
        const enter = started ? easeOutCubic(clamp01(p * 2.4)) : 0;
        const isActive = p > 0 && p < 1;
        const stepOffset = (idx % 3) * 18 * config.intensity;
        const travel = (1 - enter) * 34 * sign * config.intensity;

        return (
          <div
            key={word.id}
            style={{ marginTop: `${stepOffset}px` }}
            className="flex flex-col items-center"
          >
            <span
              className={`${fontClass} inline-block will-change-transform`}
              style={{
                fontSize: `${config.fontSizePx * 0.96}px`,
                fontWeight: config.fontWeight,
                opacity: started ? 0.4 + 0.6 * enter : 0.16,
                transform: `translate3d(0, ${travel}px, 0)`,
                color: isActive ? config.glowColor : config.primaryColor,
              }}
            >
              {word.text}
            </span>
            <span
              className="mt-1.5 h-[2px] rounded-full transition-all duration-300"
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

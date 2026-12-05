import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import { getFontFamilyClass } from "@/components/lyrics/styleHelpers";

export const Orbit: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  isPlaying,
  config,
}) => {
  const { activeLine, activeWordIndex } = snapshot;
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  const words = activeLine.words;
  const total = Math.max(1, words.length);
  const drift = isPlaying ? positionMs * 0.0005 * config.speed : 0;

  return (
    <div className="relative w-full max-w-4xl mx-auto min-h-[240px] flex items-center justify-center px-6 select-none">
      <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-5">
        {words.map((word, idx) => {
          const p = getWordProgress(word, positionMs);
          const isActive = idx === activeWordIndex || (p > 0 && p < 1);
          const norm = total > 1 ? idx / (total - 1) - 0.5 : 0;
          const arcY =
            Math.cos(norm * Math.PI + drift * 0.4) * -24 * config.intensity;
          const arcRot = norm * 8 * config.intensity;

          return (
            <span
              key={word.id}
              className={`${fontClass} inline-block will-change-transform transition-all duration-150`}
              style={{
                fontSize: `${config.fontSizePx * (isActive ? 1.08 : 0.9)}px`,
                fontWeight: config.fontWeight,
                transform: `translate3d(0, ${arcY}px, 0) rotate(${isActive ? 0 : arcRot}deg) scale(${isActive ? 1.06 : 0.94})`,
                color: isActive
                  ? config.glowColor
                  : p >= 1
                  ? config.primaryColor
                  : config.inactiveColor,
                opacity: isActive ? 1 : p >= 1 ? 0.72 : 0.32,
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

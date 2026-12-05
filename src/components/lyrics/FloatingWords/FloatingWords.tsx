import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import { seededUnit } from "@/engines/animation/wordMotion";
import { getFontFamilyClass } from "@/components/lyrics/styleHelpers";

export const FloatingWords: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  isPlaying,
  config,
}) => {
  const { activeLine } = snapshot;
  const fontClass = getFontFamilyClass(config.fontFamily);

  if (!activeLine) return null;

  const words = activeLine.words;
  const phase = isPlaying ? positionMs * 0.0014 * config.speed : 0;

  return (
    <div className="relative w-full max-w-4xl mx-auto min-h-[250px] flex flex-wrap items-center justify-center gap-x-6 gap-y-5 px-6 select-none">
      {words.map((word, idx) => {
        const p = getWordProgress(word, positionMs);
        const isActive = p > 0 && p < 1;
        const isPast = p >= 1;

        const baseOffsetY = seededUnit(idx + 5) * 26 * config.intensity;
        const baseOffsetX = seededUnit(idx + 17) * 14 * config.intensity;
        const floatY = Math.sin(phase + idx * 1.3) * 8 * config.intensity;
        const floatX = Math.cos(phase * 0.8 + idx * 0.9) * 5 * config.intensity;
        const scale = isActive
          ? 1.18 + 0.06 * config.intensity
          : isPast
          ? 0.96
          : 0.88;

        return (
          <span
            key={word.id}
            className={`${fontClass} inline-block will-change-transform transition-[color,opacity,filter] duration-300`}
            style={{
              fontSize: `${config.fontSizePx * (word.emphasis && word.emphasis > 1.15 ? 1.2 : 0.96)}px`,
              fontWeight: config.fontWeight,
              transform: `translate3d(${baseOffsetX + floatX}px, ${baseOffsetY + floatY}px, 0) scale(${scale})`,
              opacity: isActive ? 1 : isPast ? 0.72 : 0.28,
              filter: !isActive && !isPast ? "blur(1.2px)" : "blur(0px)",
              color: isActive
                ? config.glowColor
                : isPast
                ? config.primaryColor
                : config.inactiveColor,
              textShadow: isActive
                ? `0 0 ${Math.round(24 * config.intensity)}px ${config.glowColor}`
                : "none",
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};

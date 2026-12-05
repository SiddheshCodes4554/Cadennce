import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

/**
 * E. FLOW — Fluid Typography
 * Continuous wave cadence driven directly by playback position, with subtle
 * abstract ribbon contours behind the typography.
 */
export const Flow: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  isPlaying,
  config,
}) => {
  const { activeLine } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  const phase = isPlaying ? positionMs * 0.0022 * config.speed : 0;

  return (
    <div
      className={`relative flex flex-col justify-center w-full max-w-4xl mx-auto px-4 py-6 select-none ${align.container}`}
    >
      {/* Subtle abstract fluid contour */}
      <svg
        aria-hidden
        viewBox="0 0 600 140"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20 motion-reduce:hidden"
        preserveAspectRatio="none"
      >
        <path
          d={`M 0 75 Q 150 ${40 + Math.sin(phase) * 18} 300 72 T 600 ${70 + Math.cos(phase * 0.8) * 16}`}
          fill="none"
          stroke={config.glowColor}
          strokeWidth="1.2"
        />
        <path
          d={`M 0 88 Q 180 ${110 - Math.cos(phase * 0.9) * 16} 340 84 T 600 ${86 - Math.sin(phase) * 14}`}
          fill="none"
          stroke={config.primaryColor}
          strokeWidth="0.8"
          strokeOpacity="0.45"
        />
      </svg>

      <div
        className={`relative z-10 flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          gap: `${Math.max(0.36, config.wordSpacing * 1.25)}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word, idx) => {
          const p = getWordProgress(word, positionMs);
          const isActive = p > 0 && p < 1;
          const waveY = Math.sin(phase + idx * 0.7) * 5 * config.intensity;
          const stretchX = isActive
            ? 1 + Math.sin(p * Math.PI) * 0.09 * config.intensity
            : 1;

          return (
            <span
              key={word.id}
              className={`${fontClass} inline-block will-change-transform motion-reduce:!transform-none transition-[color,opacity] duration-150`}
              style={{
                fontSize: `${config.fontSizePx}px`,
                fontWeight: config.fontWeight,
                transform: `translate3d(0, ${waveY.toFixed(1)}px, 0) scaleX(${stretchX.toFixed(3)})`,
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

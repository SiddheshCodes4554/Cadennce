import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import { seededUnit } from "@/engines/animation/wordMotion";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const ParticleTrail: React.FC<LyricRendererProps> = ({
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
      className={`flex flex-col justify-center w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        className={`flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          gap: `${config.wordSpacing * 1.15}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word, idx) => {
          const p = getWordProgress(word, positionMs);
          const isActive = p > 0 && p < 1;
          const isPast = p >= 1;

          return (
            <span
              key={word.id}
              className={`${fontClass} relative inline-block transition-transform duration-200`}
              style={{
                fontSize: `${config.fontSizePx}px`,
                fontWeight: config.fontWeight,
                color: isActive
                  ? config.primaryColor
                  : isPast
                  ? config.primaryColor
                  : config.inactiveColor,
                opacity: isActive ? 1 : isPast ? 0.78 : 0.3,
                transform: isActive ? "translateY(-3px)" : "translateY(0)",
                textShadow: isActive
                  ? `0 0 ${Math.round(22 * config.intensity)}px ${config.glowColor}`
                  : "none",
              }}
            >
              {word.text}
              {/* Lightweight deterministic spark trail on active word */}
              {isActive &&
                [0, 1, 2].map((spark) => {
                  const sx = seededUnit(idx * 7 + spark) * 18 * config.intensity;
                  const sy = -12 - spark * 9 * (1 - p * 0.5);
                  return (
                    <span
                      key={spark}
                      aria-hidden
                      className="pointer-events-none absolute left-1/2 top-0 w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: config.glowColor,
                        opacity: Math.max(0, 0.85 - p * 0.7),
                        transform: `translate(${sx}px, ${sy}px) scale(${1 - spark * 0.22})`,
                        boxShadow: `0 0 8px ${config.glowColor}`,
                      }}
                    />
                  );
                })}
            </span>
          );
        })}
      </div>
    </div>
  );
};

import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

/**
 * A. CINEMA — Cinematic Focus
 * Large editorial serif active lyric with previous and upcoming lines receding
 * into gentle depth, opacity, and soft blur.
 */
export const Cinema: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
  onSeekLine,
}) => {
  const { previousLines, activeLine, upcomingLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(
    config.fontFamily === "sans" ? "editorial" : config.fontFamily
  );

  const reveal = activeLine ? clamp01((positionMs - activeLine.startTime) /
    Math.max(1, config.transitionDurationMs / config.speed)) : 0;
  const depth = (1 - reveal) ** 2 * config.intensity;

  return (
    <div
      className={`flex flex-col justify-center gap-2 @lg:gap-4 w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      {/* Previous line receding into background */}
      <div className="flex items-center">
        {previousLines.slice(-1).map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() => onSeekLine?.(line.startTime)}
            className={`${fontClass} italic text-lg opacity-60 blur-[0.6px] hover:opacity-70 transition-opacity duration-300 cursor-pointer`}
            style={{ color: config.primaryColor }}
          >
            {line.text}
          </button>
        ))}
      </div>

      {/* Active Cinematic Line */}
        {activeLine && (
          <div
            key={activeLine.id}
            className={`flex flex-wrap items-baseline ${align.flexJustify}`}
            style={{
              gap: `${config.wordSpacing}em`,
              lineHeight: config.lineSpacing * 0.92,
              fontSize: `min(${Math.round(config.fontSizePx * 1.34)}px, 11cqi)`,
              transform: `perspective(520px) translate3d(0, ${depth * 13}px, ${-depth * 44}px) rotateX(${depth * 6}deg)`,

              fontWeight: config.fontWeight,
            }}
          >
            {activeLine.words.map((word) => {
              const p = getWordProgress(word, positionMs);
              const lit = p > 0;
              const isActive = p > 0 && p < 1;

              return (
                <span
                  key={word.id}
                  className={`${fontClass} lyric-motion-word inline-block`}
                  style={{
                    color: lit ? config.primaryColor : `color-mix(in srgb, ${config.primaryColor} 55%, ${config.inactiveColor})`,
                    opacity: lit ? 1 : 0.88,
                    textShadow: isActive
                      ? `0 0 ${Math.round(16 * config.intensity)}px ${config.glowColor}`
                      : "none",
                  }}
                >
                  {word.text}
                </span>
              );
            })}
          </div>
        )}

      {/* Upcoming context line */}
      <div className="flex items-center">
        {upcomingLines.slice(0, 1).map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() => onSeekLine?.(line.startTime)}
            className={`${fontClass} italic text-lg opacity-50 blur-[0.4px] hover:opacity-65 transition-opacity duration-300 cursor-pointer`}
            style={{ color: config.primaryColor }}
          >
            {line.text}
          </button>
        ))}
      </div>
    </div>
  );
};

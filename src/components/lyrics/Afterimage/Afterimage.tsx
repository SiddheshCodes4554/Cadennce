import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

/**
 * D. AFTERIMAGE — Echo Typography
 * Active & sustained words cast fading typographic echoes whose trail length
 * scales proportionally with each word's actual duration.
 */
export const Afterimage: React.FC<LyricRendererProps> = ({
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
          gap: `${Math.max(0.36, config.wordSpacing * 1.25)}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word) => {
          const p = getWordProgress(word, positionMs);
          const wordDur = Math.max(120, word.endTime - word.startTime);
          // Sustained words (>650ms) leave longer echoes; short words leave crisp brief echoes
          const sustainFactor = clamp01((wordDur - 150) / 900);
          const echoLifetimeMs = 260 + sustainFactor * 750;
          const timeSinceEnd = positionMs - word.endTime;
          const echoStrength =
            p > 0 && p < 1
              ? 1
              : timeSinceEnd >= 0 && timeSinceEnd < echoLifetimeMs
              ? 1 - timeSinceEnd / echoLifetimeMs
              : 0;

          const travelX = (6 + sustainFactor * 14) * config.intensity;
          const travelY = (-4 - sustainFactor * 8) * config.intensity;

          return (
            <span
              key={word.id}
              className={`${fontClass} relative inline-block`}
              style={{
                fontSize: `${config.fontSizePx}px`,
                fontWeight: config.fontWeight,
              }}
            >
              {/* Primary crisp glyph */}
              <span
                className="relative z-10 inline-block transition-colors duration-100"
                style={{
                  color:
                    p > 0 && p < 1
                      ? config.glowColor
                      : p >= 1
                      ? config.primaryColor
                      : config.inactiveColor,
                  opacity: p > 0 ? 1 : 0.32,
                }}
              >
                {word.text}
              </span>

              {/* Echo layer 1 */}
              {echoStrength > 0.04 && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-0 select-none"
                  style={{
                    color: config.glowColor,
                    opacity: echoStrength * 0.34,
                    transform: `translate3d(${(travelX * echoStrength).toFixed(1)}px, ${(travelY * echoStrength).toFixed(1)}px, 0)`,
                  }}
                >
                  {word.text}
                </span>
              )}

              {/* Echo layer 2 for sustained notes */}
              {echoStrength > 0.15 && sustainFactor > 0.2 && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-0 select-none"
                  style={{
                    color: config.primaryColor,
                    opacity: echoStrength * 0.16 * sustainFactor,
                    transform: `translate3d(${(travelX * 1.85 * echoStrength).toFixed(1)}px, ${(travelY * 1.85 * echoStrength).toFixed(1)}px, 0)`,
                  }}
                >
                  {word.text}
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
};

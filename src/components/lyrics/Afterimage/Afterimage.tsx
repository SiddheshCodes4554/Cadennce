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
  const { activeLine, previousLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine) return null;

  const previous = previousLines.at(-1);
  const carriedEcho = previous ? clamp01(1 - (positionMs - previous.endTime) / 700) : 0;

  return (
    <div
      className={`relative isolate flex flex-col justify-center w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      {snapshot.activeWord && <div className="echo-imprint lyric-motion-decoration" aria-hidden="true" style={{ color: config.glowColor, transform: "translateY(" + (1 - snapshot.wordProgress) * 6 * config.intensity + "px)" }}>{snapshot.activeWord.text}</div>}
      {previous && carriedEcho > 0 && (
        <div aria-hidden className="lyric-motion-decoration pointer-events-none absolute inset-x-2 top-0 truncate text-center italic" style={{
          color: config.glowColor,
          opacity: carriedEcho * 0.33,
          transform: `translateY(${-14 - (1 - carriedEcho) * 24 * config.intensity}px)`,
          filter: `blur(${(1 - carriedEcho) * 3}px)`,
        }}>{previous.text}</div>
      )}
      <div
        className={`flex flex-wrap items-baseline ${align.flexJustify}`}
        style={{
          columnGap: config.fontSizePx * config.wordSpacing,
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

          const drift = 0.35 + p * 0.65 + clamp01(timeSinceEnd / echoLifetimeMs) * 0.55;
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
                className="lyric-motion-word relative z-10 inline-block"
                style={{
                  color:
                    p > 0 && p < 1
                      ? config.glowColor
                      : p >= 1
                      ? config.primaryColor
                      : `color-mix(in srgb, ${config.primaryColor} 52%, ${config.inactiveColor})`,
                  opacity: p > 0 ? 1 : .86,
                }}
              >
                {word.text}
              </span>

              {/* Echo layer 1 */}
              {echoStrength > 0.04 && (
                <span
                  aria-hidden
                  className="lyric-motion-decoration pointer-events-none absolute inset-0 z-0 select-none"
                  style={{
                    color: config.glowColor,
                    opacity: echoStrength * 0.34,
                    transform: `translate3d(${(travelX * drift).toFixed(1)}px, ${(travelY * drift).toFixed(1)}px, 0)`,
                  }}
                >
                  {word.text}
                </span>
              )}

              {/* Echo layer 2 for sustained notes */}
              {echoStrength > 0.15 && sustainFactor > 0.2 && (
                <span
                  aria-hidden
                  className="lyric-motion-decoration pointer-events-none absolute inset-0 z-0 select-none"
                  style={{
                    color: config.primaryColor,
                    opacity: echoStrength * 0.16 * sustainFactor,
                    transform: `translate3d(${(travelX * 1.85 * drift).toFixed(1)}px, ${(travelY * 1.85 * drift).toFixed(1)}px, 0)`,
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

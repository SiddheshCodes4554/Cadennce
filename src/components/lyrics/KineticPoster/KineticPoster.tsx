import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { clamp01, getWordProgress } from "@/engines/lyrics/timeline";
import { easeOutCubic } from "@/engines/animation/wordMotion";
import { getAlignmentClasses, getFontFamilyClass } from "@/components/lyrics/styleHelpers";

/**
 * B. KINETIC POSTER — Expressive Typography
 * Inspired by Swiss editorial posters: composes each lyric line with an
 * oversized focal centerpiece word, crisp contrast weights, and structured framing.
 */
export const KineticPoster: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
}) => {
  const { activeLine, activeLineIndex } = snapshot;
  const { flexJustify } = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine || activeLine.words.length === 0) return null;

  // Pick the highest-emphasis word as the poster centerpiece
  let heroIdx = 0;
  let maxScore = -1;
  activeLine.words.forEach((w, idx) => {
    const score = (w.emphasis ?? 1) + Array.from(w.text).length * 0.05;
    if (score > maxScore) {
      maxScore = score;
      heroIdx = idx;
    }
  });

  const beforeWords = activeLine.words.slice(0, heroIdx);
  const heroWord = activeLine.words[heroIdx];
  const afterWords = activeLine.words.slice(heroIdx + 1);
  const heroProgress = getWordProgress(heroWord, positionMs);
  const heroActive = heroProgress > 0 && heroProgress < 1;
  const heroEnter =
    positionMs >= heroWord.startTime ? easeOutCubic(clamp01(heroProgress * 2.5)) : 0;

  // Alternate poster composition archetypes across lines
  const archetype = activeLineIndex % 2 === 0 ? "asymmetric" : "monolith";

  return (
    <div className="w-full min-w-0 max-w-4xl mx-auto px-3 @lg:px-6 flex flex-col gap-1 @lg:gap-2.5 select-none">
      {/* Top supporting row */}
      {beforeWords.length > 0 && (
        <div
          className={`flex flex-wrap gap-x-3 items-baseline ${
            archetype === "asymmetric" ? config.alignment === "right" ? "justify-end" : "justify-start" : flexJustify
          }`}
        >
          {beforeWords.map((w) => {
            const p = getWordProgress(w, positionMs);
            const lit = p > 0;
            return (
              <span
                key={w.id}
                className="lyric-motion-word font-mono uppercase tracking-[0.14em] text-xs @lg:text-sm"
                style={{
                  color: lit ? config.primaryColor : config.inactiveColor,
                  opacity: lit ? 0.95 : .9,
                  transform:
                    p > 0 && p < 1
                      ? `translateY(${-2 * config.intensity}px)`
                      : "translateY(0)",
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      )}

      {/* Oversized Poster Centerpiece */}
      <div
        className={`py-1 flex ${
          archetype === "asymmetric" && config.alignment !== "right" ? "justify-start @lg:pl-6" : flexJustify
        }`}
      >
        <span
          className={`${fontClass} lyric-motion-word min-w-0 wrap-anywhere uppercase tracking-tighter leading-[0.96]`}
          style={{
            fontSize: `min(${Math.round(config.fontSizePx * 1.95)}px, 14cqi)`,
            fontWeight: 800,
            color:
              heroActive || heroProgress >= 1
                ? config.glowColor
                : config.primaryColor,
            opacity: positionMs >= heroWord.startTime ? 1 : 0.38,
            transform: `translateY(${(1 - heroEnter) * 9 * config.intensity}px) skewX(${(1 - heroEnter) * -8 * config.intensity}deg) scaleY(${0.87 + 0.13 * heroEnter})`,
            clipPath: `inset(0 0 ${(1 - heroEnter) * 20 * config.intensity}% 0)`,
          }}
        >
          {heroWord.text}
        </span>
      </div>

      {/* Bottom supporting row */}
      {afterWords.length > 0 && (
        <div
          className={`flex flex-wrap gap-x-3 items-baseline ${
            archetype === "asymmetric" && config.alignment !== "left" ? "justify-end" : flexJustify
          }`}
        >
          {afterWords.map((w) => {
            const p = getWordProgress(w, positionMs);
            const lit = p > 0;
            return (
              <span
                key={w.id}
                className="lyric-motion-word font-editorial italic text-base @lg:text-xl"
                style={{
                  color: lit ? config.primaryColor : config.inactiveColor,
                  opacity: lit ? 0.95 : .9,
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

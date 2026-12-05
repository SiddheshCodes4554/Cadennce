import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import { getFontFamilyClass } from "@/components/lyrics/styleHelpers";

export const SplitComposition: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
}) => {
  const { activeLine } = snapshot;
  const fontClass = getFontFamilyClass(config.fontFamily);
  if (!activeLine || activeLine.words.length === 0) return null;

  // Pick the highest-emphasis word as the editorial centerpiece
  let heroIdx = 0;
  let maxEmp = -1;
  activeLine.words.forEach((w, idx) => {
    const score = (w.emphasis ?? 1) + w.text.length * 0.04;
    if (score > maxEmp) {
      maxEmp = score;
      heroIdx = idx;
    }
  });

  const beforeWords = activeLine.words.slice(0, heroIdx);
  const heroWord = activeLine.words[heroIdx];
  const afterWords = activeLine.words.slice(heroIdx + 1);
  const heroProgress = getWordProgress(heroWord, positionMs);

  return (
    <div className="w-full max-w-4xl mx-auto px-6 flex flex-col gap-3 select-none">
      {/* Top-left supporting phrase */}
      {beforeWords.length > 0 && (
        <div className="flex flex-wrap gap-x-3 items-baseline justify-start">
          {beforeWords.map((w) => {
            const p = getWordProgress(w, positionMs);
            return (
              <span
                key={w.id}
                className="font-editorial italic text-xl sm:text-2xl transition-colors duration-200"
                style={{
                  color: p > 0 ? config.primaryColor : config.inactiveColor,
                  opacity: p > 0 ? 0.95 : 0.4,
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      )}

      {/* Oversized asymmetric centerpiece word */}
      <div className="py-1 flex justify-center">
        <span
          className={`${fontClass} uppercase tracking-tighter leading-none transition-all duration-300`}
          style={{
            fontSize: `${Math.round(config.fontSizePx * 1.75)}px`,
            fontWeight: 800,
            color: heroProgress > 0 ? config.glowColor : config.primaryColor,
            opacity: heroProgress > 0 ? 1 : 0.45,
            transform:
              heroProgress > 0 && heroProgress < 1
                ? `scale(${1 + 0.05 * config.intensity})`
                : "scale(1)",
          }}
        >
          {heroWord.text}
        </span>
      </div>

      {/* Bottom-right supporting phrase */}
      {afterWords.length > 0 && (
        <div className="flex flex-wrap gap-x-3 items-baseline justify-end">
          {afterWords.map((w) => {
            const p = getWordProgress(w, positionMs);
            return (
              <span
                key={w.id}
                className="font-mono text-sm sm:text-base tracking-widest uppercase transition-colors duration-200"
                style={{
                  color: p > 0 ? config.primaryColor : config.inactiveColor,
                  opacity: p > 0 ? 0.92 : 0.38,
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

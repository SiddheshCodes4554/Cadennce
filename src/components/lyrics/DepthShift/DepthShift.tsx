import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import { easeOutCubic } from "@/engines/animation/wordMotion";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const DepthShift: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  config,
}) => {
  const { activeLine, upcomingLines } = snapshot;
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  if (!activeLine) return null;

  return (
    <div
      className={`flex flex-col justify-center gap-7 w-full max-w-4xl mx-auto px-4 select-none [perspective:900px] ${align.container}`}
    >
      <div
        className={`flex flex-wrap items-center ${align.flexJustify}`}
        style={{
          gap: `${config.wordSpacing * 1.05}em`,
          lineHeight: config.lineSpacing,
        }}
      >
        {activeLine.words.map((word) => {
          const p = getWordProgress(word, positionMs);
          const isActive = p > 0 && p < 1;
          const isPast = p >= 1;

          let blurPx = 1.5 * config.intensity;
          let scale = 0.78;
          let opacity = 0.78;
          let z = -60;

          if (isActive) {
            const focus = easeOutCubic(Math.min(1, p * 2));
            blurPx = (1 - focus) * 3;
            scale = 0.95 + 0.17 * focus * config.intensity;
            opacity = 1;
            z = 30 * focus;
          } else if (isPast) {
            blurPx = 0.45;
            scale = 0.92;
            opacity = 0.82;
            z = -15;
          }

          return (
            <span
              key={word.id}
              className={`${fontClass} inline-block lyric-motion-word`}
              style={{
                fontSize: `${config.fontSizePx}px`,
                fontWeight: config.fontWeight,
                opacity,
                filter: `blur(${blurPx.toFixed(1)}px)`,
                transform: `translate3d(0, 0, ${z}px) scale(${scale})`,
                color: isActive ? config.primaryColor : `color-mix(in srgb, ${config.primaryColor} 62%, ${config.inactiveColor})`,
                textShadow: isActive
                  ? `0 0 ${Math.round(20 * config.intensity)}px ${config.glowColor}`
                  : "none",
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>

      {upcomingLines[0] && (
        <p
          className="text-sm opacity-80"
          style={{ color: config.inactiveColor }}
        >
          {upcomingLines[0].text}
        </p>
      )}
    </div>
  );
};

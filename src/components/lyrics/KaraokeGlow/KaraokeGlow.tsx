import React from "react";
import type { AnimationConfig, LyricLine } from "@/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export interface LyricRendererProps {
  lines: LyricLine[];
  activeIndex: number;
  positionMs: number;
  config: AnimationConfig;
  onSeekLine?: (startMs: number) => void;
}

export const KaraokeGlow: React.FC<LyricRendererProps> = ({
  lines,
  activeIndex,
  positionMs,
  config,
  onSeekLine,
}) => {
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  return (
    <div
      className={`flex flex-col justify-center gap-5 w-full max-w-3xl mx-auto px-4 select-none ${align.container}`}
    >
      {lines.map((line, idx) => {
        const isActive = idx === activeIndex;
        const isPast = idx < activeIndex;
        if (Math.abs(idx - activeIndex) > 2) return null;

        return (
          <button
            key={line.id}
            type="button"
            onClick={() => onSeekLine?.(line.startMs)}
            style={{
              fontSize: isActive
                ? `${config.fontSizePx}px`
                : `${Math.max(17, config.fontSizePx * 0.6)}px`,
              lineHeight: config.lineSpacing,
              fontWeight: isActive ? config.fontWeight : 500,
            }}
            className={`${fontClass} tracking-tight transition-all duration-500 cursor-pointer ${
              isActive
                ? "opacity-100 scale-100"
                : isPast
                ? "opacity-30 hover:opacity-60"
                : "opacity-40 hover:opacity-70"
            }`}
          >
            {isActive && line.words ? (
              <span className={`inline-flex flex-wrap gap-x-[0.28em] ${align.flexJustify}`}>
                {line.words.map((word, wIdx) => {
                  const p = getWordProgress(word, positionMs);
                  const lit = p > 0;
                  return (
                    <span
                      key={`${line.id}-${wIdx}`}
                      style={{
                        color: lit ? config.primaryColor : config.inactiveColor,
                        textShadow:
                          p > 0.05
                            ? `0 0 ${Math.round(24 * config.intensity * p)}px ${config.glowColor}`
                            : "none",
                        transform:
                          p > 0 && p < 1
                            ? `translateY(${-2 * config.intensity}px)`
                            : "none",
                      }}
                      className="inline-block transition-transform duration-150"
                    >
                      {word.text}
                    </span>
                  );
                })}
              </span>
            ) : (
              <span style={{ color: config.inactiveColor }}>{line.text}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

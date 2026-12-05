import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const CinematicChoreography: React.FC<LyricRendererProps> = ({
  snapshot,
  positionMs,
  isPlaying,
  config,
  onSeekLine,
}) => {
  const { previousLines, activeLine, upcomingLines } = snapshot;
  const lineRef = useRef<HTMLDivElement>(null);
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(
    config.fontFamily === "sans" ? "editorial" : config.fontFamily
  );

  useEffect(() => {
    if (!lineRef.current || !isPlaying) return;
    const words = lineRef.current.querySelectorAll(".cinema-word");
    if (words.length === 0) return;

    gsap.fromTo(
      words,
      { y: 16 * config.intensity, opacity: 0, filter: "blur(6px)" },
      {
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        duration: Math.min(0.28, Math.max(0.14, config.transitionDurationMs / 1000 / config.speed)),
        stagger: Math.min(0.025, 0.18 / Math.max(1, words.length)) / config.speed,
        ease: "power3.out",
        overwrite: true,
      }
    );
  }, [activeLine?.id, isPlaying, config.intensity, config.speed, config.transitionDurationMs]);

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      {previousLines.slice(-1).map((line) => (
        <button
          key={line.id}
          type="button"
          onClick={() => onSeekLine?.(line.startTime)}
          className={`${fontClass} italic text-base opacity-30 blur-[0.5px] hover:opacity-65 transition-opacity cursor-pointer`}
          style={{ color: config.inactiveColor }}
        >
          {line.text}
        </button>
      ))}

      {activeLine && (
        <div
          ref={lineRef}
          className={`flex flex-wrap items-baseline ${align.flexJustify}`}
          style={{
            gap: `${config.wordSpacing}em`,
            lineHeight: config.lineSpacing,
            fontSize: `${config.fontSizePx * 1.15}px`,
            fontWeight: config.fontWeight,
          }}
        >
          {activeLine.words.map((word) => {
            const p = getWordProgress(word, positionMs);
            return (
              <span
                key={word.id}
                className={`${fontClass} cinema-word inline-block transition-colors duration-200`}
                style={{
                  color: p > 0 ? config.primaryColor : config.inactiveColor,
                  textShadow:
                    p > 0 && p < 1
                      ? `0 0 18px ${config.glowColor}`
                      : "none",
                }}
              >
                {word.text}
              </span>
            );
          })}
        </div>
      )}

      {upcomingLines.slice(0, 1).map((line) => (
        <button
          key={line.id}
          type="button"
          onClick={() => onSeekLine?.(line.startTime)}
          className={`${fontClass} italic text-base opacity-25 hover:opacity-60 transition-opacity cursor-pointer`}
          style={{ color: config.inactiveColor }}
        >
          {line.text}
        </button>
      ))}
    </div>
  );
};

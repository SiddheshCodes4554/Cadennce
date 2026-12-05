import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { LyricRendererProps } from "@/components/lyrics/types";
import { getWordProgress } from "@/engines/lyrics/timeline";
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

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-4xl mx-auto px-4 select-none ${align.container}`}
    >
      {/* Previous line receding into background */}
      <div className="min-h-[28px] flex items-center">
        {previousLines.slice(-1).map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() => onSeekLine?.(line.startTime)}
            className={`${fontClass} italic text-lg opacity-35 blur-[0.8px] hover:opacity-70 transition-opacity duration-300 cursor-pointer`}
            style={{ color: config.inactiveColor }}
          >
            {line.text}
          </button>
        ))}
      </div>

      {/* Active Cinematic Line */}
      <AnimatePresence mode="wait">
        {activeLine && (
          <motion.div
            key={activeLine.id}
            initial={{ opacity: 0, y: 10 * config.intensity, filter: "blur(5px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10 * config.intensity, filter: "blur(5px)" }}
            transition={{
              duration: Math.max(0.18, 0.48 / config.speed),
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`flex flex-wrap items-baseline ${align.flexJustify}`}
            style={{
              gap: `${config.wordSpacing}em`,
              lineHeight: config.lineSpacing * 0.92,
              fontSize: `${Math.round(config.fontSizePx * 1.24)}px`,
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
                  className={`${fontClass} inline-block transition-[color,opacity,text-shadow] duration-150`}
                  style={{
                    color: lit ? config.primaryColor : config.inactiveColor,
                    opacity: lit ? 1 : 0.45,
                    textShadow: isActive
                      ? `0 0 ${Math.round(16 * config.intensity)}px ${config.glowColor}`
                      : "none",
                  }}
                >
                  {word.text}
                </span>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upcoming context line */}
      <div className="min-h-[28px] flex items-center">
        {upcomingLines.slice(0, 1).map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() => onSeekLine?.(line.startTime)}
            className={`${fontClass} italic text-lg opacity-30 blur-[0.6px] hover:opacity-65 transition-opacity duration-300 cursor-pointer`}
            style={{ color: config.inactiveColor }}
          >
            {line.text}
          </button>
        ))}
      </div>
    </div>
  );
};

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { LyricRendererProps } from "@/components/lyrics/KaraokeGlow/KaraokeGlow";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const CinematicFade: React.FC<LyricRendererProps> = ({
  lines,
  activeIndex,
  config,
  onSeekLine,
}) => {
  const prevLine = lines[activeIndex - 1];
  const activeLine = lines[activeIndex];
  const nextLine = lines[activeIndex + 1];
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(
    config.fontFamily === "sans" ? "editorial" : config.fontFamily
  );

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-3xl mx-auto px-4 select-none ${align.container}`}
    >
      <div className="min-h-[28px] flex items-center">
        {prevLine && (
          <button
            type="button"
            onClick={() => onSeekLine?.(prevLine.startMs)}
            className={`${fontClass} text-base italic blur-[0.6px] opacity-35 hover:opacity-70 transition-all duration-700 cursor-pointer`}
            style={{ color: config.inactiveColor }}
          >
            {prevLine.text}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {activeLine && (
          <motion.div
            key={activeLine.id}
            initial={{ opacity: 0, y: 12 * config.intensity, filter: "blur(7px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12 * config.intensity, filter: "blur(7px)" }}
            transition={{
              duration: Math.max(0.2, 0.58 / config.speed),
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              fontSize: `${config.fontSizePx * 1.16}px`,
              lineHeight: config.lineSpacing * 0.94,
              fontWeight: config.fontWeight,
              color: config.primaryColor,
            }}
            className={`${fontClass} tracking-wide`}
          >
            {activeLine.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="min-h-[28px] flex items-center">
        {nextLine && (
          <button
            type="button"
            onClick={() => onSeekLine?.(nextLine.startMs)}
            className={`${fontClass} text-base italic opacity-35 hover:opacity-70 transition-all duration-700 cursor-pointer`}
            style={{ color: config.inactiveColor }}
          >
            {nextLine.text}
          </button>
        )}
      </div>
    </div>
  );
};

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { LyricRendererProps } from "@/components/lyrics/KaraokeGlow/KaraokeGlow";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const LiquidGlass: React.FC<LyricRendererProps> = ({
  lines,
  activeIndex,
  config,
}) => {
  const prevLine = lines[activeIndex - 1];
  const activeLine = lines[activeIndex];
  const nextLine = lines[activeIndex + 1];
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  return (
    <div
      className={`flex flex-col justify-center gap-4 w-full max-w-3xl mx-auto px-4 select-none ${align.container}`}
    >
      {prevLine && (
        <p className="text-sm opacity-35" style={{ color: config.inactiveColor }}>
          {prevLine.text}
        </p>
      )}

      <AnimatePresence mode="wait">
        {activeLine && (
          <motion.div
            key={activeLine.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.42 / config.speed, ease: "easeOut" }}
            style={{
              backgroundColor: `rgba(255, 255, 255, ${Math.max(0.04, config.backgroundOpacity * 0.45)})`,
              boxShadow: `0 20px 55px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.16)`,
            }}
            className="px-8 py-5 rounded-3xl backdrop-blur-2xl border border-white/[0.14]"
          >
            <p
              style={{
                fontSize: `${config.fontSizePx * 0.96}px`,
                lineHeight: config.lineSpacing,
                fontWeight: config.fontWeight,
                color: config.primaryColor,
              }}
              className={`${fontClass} tracking-tight`}
            >
              {activeLine.text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {nextLine && (
        <p className="text-sm opacity-35" style={{ color: config.inactiveColor }}>
          {nextLine.text}
        </p>
      )}
    </div>
  );
};

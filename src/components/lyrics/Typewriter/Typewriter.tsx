import React from "react";
import type { LyricRendererProps } from "@/components/lyrics/KaraokeGlow/KaraokeGlow";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const Typewriter: React.FC<LyricRendererProps> = ({
  lines,
  activeIndex,
  positionMs,
  config,
}) => {
  const activeLine = lines[activeIndex];
  const nextLine = lines[activeIndex + 1];
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(
    config.fontFamily === "sans" ? "mono" : config.fontFamily
  );

  if (!activeLine) return null;

  const lineSpan = Math.max(1, activeLine.endMs - activeLine.startMs);
  const ratio = Math.min(
    1,
    Math.max(0, ((positionMs - activeLine.startMs) / lineSpan) * 1.15 * config.speed)
  );
  const visibleChars = Math.floor(activeLine.text.length * ratio);
  const shown = activeLine.text.slice(0, visibleChars);

  return (
    <div
      className={`flex flex-col justify-center gap-6 w-full max-w-3xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        style={{
          fontSize: `${config.fontSizePx * 0.92}px`,
          lineHeight: config.lineSpacing,
          fontWeight: config.fontWeight,
          color: config.primaryColor,
        }}
        className={`${fontClass} tracking-tight`}
      >
        <span>{shown}</span>
        <span
          className="inline-block w-[2.5px] h-[0.95em] ml-1 align-middle animate-pulse"
          style={{ backgroundColor: config.glowColor }}
        />
      </div>

      {nextLine && (
        <p className={`${fontClass} text-xs opacity-35`} style={{ color: config.inactiveColor }}>
          {nextLine.text}
        </p>
      )}
    </div>
  );
};

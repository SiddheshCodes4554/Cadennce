import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type { LyricRendererProps } from "@/components/lyrics/KaraokeGlow/KaraokeGlow";
import {
  getAlignmentClasses,
  getFontFamilyClass,
} from "@/components/lyrics/styleHelpers";

export const KineticTypography: React.FC<LyricRendererProps> = ({
  lines,
  activeIndex,
  config,
}) => {
  const activeLineRef = useRef<HTMLDivElement>(null);
  const activeLine = lines[activeIndex];
  const align = getAlignmentClasses(config.alignment);
  const fontClass = getFontFamilyClass(config.fontFamily);

  useEffect(() => {
    if (!activeLineRef.current) return;
    const words = activeLineRef.current.querySelectorAll(".kinetic-word");
    if (words.length === 0) return;

    gsap.fromTo(
      words,
      {
        y: 22 * config.intensity,
        opacity: 0,
        rotate: -3 * config.intensity,
        scale: 0.88,
      },
      {
        y: 0,
        opacity: 1,
        rotate: 0,
        scale: 1,
        duration: Math.max(0.22, 0.54 / config.speed),
        stagger: 0.055 / config.speed,
        ease: "power3.out",
        overwrite: true,
      }
    );
  }, [activeLine?.id, config.intensity, config.speed]);

  if (!activeLine) return null;

  const words = activeLine.text.split(" ");

  return (
    <div
      className={`flex flex-col justify-center w-full max-w-3xl mx-auto px-4 select-none ${align.container}`}
    >
      <div
        ref={activeLineRef}
        style={{
          fontSize: `${config.fontSizePx * 1.08}px`,
          lineHeight: config.lineSpacing * 0.94,
          fontWeight: Math.max(600, config.fontWeight),
        }}
        className={`${fontClass} tracking-tight flex flex-wrap gap-x-[0.3em] ${align.flexJustify}`}
      >
        {words.map((w, idx) => (
          <span
            key={`${activeLine.id}-${idx}`}
            className="kinetic-word inline-block will-change-transform"
            style={{
              color: idx % 3 === 1 ? config.glowColor : config.primaryColor,
            }}
          >
            {w}
          </span>
        ))}
      </div>
      {lines[activeIndex + 1] && (
        <p
          className="mt-6 text-sm font-medium tracking-wide opacity-60"
          style={{ color: config.inactiveColor }}
        >
          {lines[activeIndex + 1].text}
        </p>
      )}
    </div>
  );
};

import type { CSSProperties } from "react";
import { getWordProgress } from "@/engines/lyrics/timeline";
import type { LyricRendererProps } from "./types";
import { getFontFamilyClass } from "./styleHelpers";
import type { LyricTranslation } from "@/types";

export function ListeningLyrics({ snapshot, positionMs, config, onSeekLine, compact, translation }: LyricRendererProps & { translation?: LyricTranslation }) {
  const line = snapshot.activeLine;
  if (!line) return null;

  const editorial = config.style === "editorial";
  const words = line.words;
  const wordTimed = config.style !== "line-focus" && words.length > 0 && words.every(word => !word.isEstimated);
  const needsWordSpacing = wordTimed && /\s/.test(line.text) && words.map(word => word.text).join("") !== line.text;
  const next = snapshot.upcomingLines.find(candidate => !candidate.isInstrumental);
  const alignment = config.alignment === "left" ? "start" : config.alignment === "right" ? "end" : "center";
  const style = {
    "--lyric-size": `${config.fontSizePx}px`,
    "--lyric-entry": `${Math.round(config.transitionDurationMs / Math.max(.1, config.speed))}ms`,
    "--lyric-shift": `${Math.round(8 * config.intensity)}px`,
    "--lyric-accent": `color-mix(in srgb, ${config.glowColor} 32%, var(--listening-accent, var(--cad-accent)))`,
    "--lyric-color": `color-mix(in srgb, ${config.primaryColor} 38%, var(--listening-lyric, var(--cad-text)))`,
    textAlign: alignment,
  } as CSSProperties;

  return (
    <div className="listening-lyrics" data-precision={wordTimed ? "word" : "line"} style={style}>
      <div key={line.id}>
        <div className="listening-current" data-cue={line.id}>
          <p dir="auto" lang={line.language} data-long-line={line.text.length > 72 || undefined} style={{ fontWeight: editorial ? 400 : config.fontWeight }}
          className={editorial ? "font-editorial" : getFontFamilyClass(config.fontFamily)}>
          {wordTimed ? words.map((word, index) => {
            const progress = word.endEstimated ? Number(positionMs >= word.startTime) : getWordProgress(word, positionMs);
            const precededBySpace = needsWordSpacing && index > 0 && !/\s$/.test(words[index - 1].text) && !/^\s/.test(word.text);
            return <span key={word.id}>{precededBySpace ? " " : null}<span
              className="listening-word"
              data-word-active={positionMs >= word.startTime && positionMs < word.endTime || undefined}
              style={{ "--word-fill": `${progress * 100}%` } as CSSProperties}
            >{word.text}</span></span>;
          }) : line.text}
          </p>
        </div>
        {translation && <p className="listening-translation" lang={translation.language} dir="auto"
          title={translation.machineTranslated ? "Translated by Google Translate" : undefined}>
          {translation.text}
        </p>}
      </div>
      {!compact && next && (
        <div className="listening-next" dir="auto" lang={next.language}>
          {onSeekLine ? <button type="button" onClick={() => onSeekLine(next.startTime)} aria-label={`Seek to ${next.text}`}>{next.text}</button> : <span>{next.text}</span>}
        </div>
      )}
    </div>
  );
}

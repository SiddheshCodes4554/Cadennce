import type { CSSProperties } from "react";
import { clamp01, getActiveWordIndex, getWordProgress } from "@/engines/lyrics/timeline";
import { buildEstimatedWords } from "@/engines/lyrics/lrcParser";
import { editorialLayout } from "./cinematicCue";
import type { LyricRendererProps } from "./types";

export function Performance({ snapshot, positionMs, config, onSeekLine, compact }: LyricRendererProps) {
  const line = snapshot.activeLine;
  if (!line) return null;
  const words = line.words.length ? line.words : buildEstimatedWords(line.id, line.text, line.startTime, line.endTime);
  const index = getActiveWordIndex({ ...line, words }, positionMs);
  const word = words[index];
  const text = (word ?? words[0])?.text.trim() || line.text;
  const next = snapshot.upcomingLines[0];
  const last = snapshot.previousLines.at(-1);
  const before = words[index - 1]?.text;
  const after = words[Math.max(0,index) + 1]?.text;
  const progress = word ? getWordProgress(word, positionMs) : 0;
  const transition = Math.min(config.transitionDurationMs / Math.max(.1, config.speed),
    word ? .72 * (word.endTime - word.startTime) : 350);
  const rest = (1 - clamp01((positionMs - (word ?? line).startTime) / Math.max(1, transition))) ** 3;
  const ordinal = index + snapshot.activeLineIndex;
  const vars = {
    "--enter": rest * config.intensity, "--phase": progress * config.intensity,
    "--side": ordinal % 2 ? -1 : 1, "--ink": config.primaryColor, "--spot": config.glowColor,
    "--fit": Math.min(23, 94 / Math.max(1, Array.from(text).length)) + "cqi",
    "--measure": config.fontSizePx + "px", "--align": config.alignment,
    "--tracking": (config.wordSpacing - .18) + "em", "--leading": config.lineSpacing,
    "--weight": config.fontWeight, "--caption": "var(--font-" + config.fontFamily + ")",
  } as CSSProperties;
  const spaced = /\s/.test(line.text);
  const phrase = <p className="score-line" dir="auto">{words.length ? words.map((w,i) =>
    <span key={w.id} data-word-active={i === index || undefined} data-future={i > index || undefined}>
      {i > 0 && spaced && !/\s$/.test(words[i-1].text) && !/^\s/.test(w.text) ? " " : ""}{w.text}
    </span>) : line.text}</p>;

  function scene() {
    switch (config.style) {
      case "kinetic-editorial":
        return <div className="cut" data-layout={editorialLayout(text,ordinal,index === words.length - 1)}>
          <i aria-hidden>{before}</i><strong>{text}</strong><em aria-hidden>{after}</em>
        </div>;
      case "floating-glass":
        return <div className="drift"><i aria-hidden>{before}</i><strong>{text}</strong><i aria-hidden>{after}</i></div>;
      case "typographic-architecture":
        return <div className="build"><div aria-hidden className="floor" />
          <strong aria-label={text}>{/^[a-z0-9'-]+$/i.test(text) ? Array.from(text).map((c,i) =>
            <span key={i} style={{"--rise": (i % 4 + 1) / 4} as CSSProperties}>{c}</span>) : text}</strong>
        </div>;
      case "editorial-print":
        return <div className="impression" data-reverse={snapshot.activeLineIndex % 2 === 1}>
          <b aria-hidden>{String(snapshot.activeLineIndex + 1).padStart(2,"0")}</b>
          <strong>{text}</strong><div>{phrase}</div>
        </div>;
      case "liquid-chrome":
        return <div className="reflect"><i aria-hidden>{before}</i><strong>{text}</strong></div>;
      case "projection-dreams":
        return <div className="beam"><i aria-hidden>{before}</i><strong>{text}</strong><i aria-hidden>{after}</i></div>;
    }
  }
  const context = (cue: typeof next | undefined) => cue && (onSeekLine
    ? <button type="button" onClick={() => onSeekLine(cue.startTime)} dir="auto">{cue.text}</button>
    : <span dir="auto">{cue.text}</span>);
  return <div className="performance" style={vars} data-cue={word?.id ?? line.id}
    data-precision={word ? word.isEstimated ? "estimated" : "word" : "line"} lang={line.language}>
    {!compact && <div className="score-context">{context(last)}</div>}
    <div className="performance-art" data-waiting={!word || undefined} dir="auto" aria-hidden="true">{scene()}</div>
    {compact || config.style !== "editorial-print" ? phrase : <span className="sr-only">{line.text}</span>}
    {!compact && <div className="score-context">{context(next)}</div>}
    {word?.isEstimated && <small className="precision">Approximate sync</small>}
  </div>;
}

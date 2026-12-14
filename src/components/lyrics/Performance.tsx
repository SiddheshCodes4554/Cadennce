import { buildEstimatedWords } from "@/engines/lyrics/lrcParser";
import { useMemo, useLayoutEffect, useRef, type CSSProperties } from "react";
import { clamp01, getActiveWordIndex, getWordProgress } from "@/engines/lyrics/timeline";
import { editorialLayout } from "./cinematicCue";
import type { LyricRendererProps } from "./types";

function LineArt({ text, style, size, compact }: {
  text: string;
  style: LyricRendererProps["config"]["style"];
  size: number;
  compact?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const phrase = useRef<HTMLParagraphElement>(null);

  // Measure the actual script and font only when the cue or frame changes.
  // Layout dimensions exclude transforms, so motion never resizes the type.
  useLayoutEffect(() => {
    const box = frame.current;
    const node = phrase.current;
    if (!box || !node) return;
    function fit() {
      if (!box || !node || !box.clientHeight || !box.clientWidth) return;
      const height = box.clientHeight * .86;
      let low = 1;
      let high = Math.floor(Math.min(size * (compact ? 1 : 2.5), height / 1.35));
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        node.style.fontSize = mid + "px";
        if (node.offsetHeight <= height && node.scrollWidth <= node.clientWidth) low = mid;
        else high = mid - 1;
      }
      node.style.fontSize = low + "px";
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text, style, size, compact]);

  return <div ref={frame} className="performance-art line-art" dir="auto" aria-hidden="true">
    <p className="line-phrase" ref={phrase}>{text}</p>
  </div>;
}

export function Performance({ snapshot, positionMs, config, compact }: LyricRendererProps) {
  const line = snapshot.activeLine;
  const words = useMemo(() => {
    if (!line || config.timingMode === "line" || line.isInstrumental) return [];
    const cues = line.words.length ? line.words :
      buildEstimatedWords(line.id, line.text, line.startTime, line.endTime);
    // Avoid unreadable flashes for dense estimated passages. Never suppress native starts.
    if (config.timingMode !== "word" && cues.every(w => w.isEstimated) &&
        line.endTime - line.startTime < cues.length * 115) return [];
    return cues;
  }, [line?.id, line?.text, line?.startTime, line?.endTime, line?.words, line?.isInstrumental, config.timingMode]);
  if (!line) return null;
  const lineOnly = !words.length;
  const index = lineOnly ? -1 : getActiveWordIndex({ ...line, words }, positionMs);
  const word = words[index];
  const text = lineOnly ? line.text : (word ?? words[0])?.text.trim() || line.text;
  const before = words[index - 1]?.text;
  const after = words[Math.max(0,index) + 1]?.text;
  const progress = word ? getWordProgress(word, positionMs) : snapshot.lineProgress;
  const transition = Math.min(config.transitionDurationMs / Math.max(.1, config.speed),
    word ? .72 * (word.endTime - word.startTime) : .4 * (line.endTime - line.startTime));
  const rest = (1 - clamp01((positionMs - (word ?? line).startTime) / Math.max(1, transition))) ** 3;
  const ordinal = Math.max(0, index) + snapshot.activeLineIndex;
  const vars = {
    "--enter": rest * config.intensity, "--phase": progress * config.intensity,
    "--side": ordinal % 2 ? -1 : 1, "--ink": config.primaryColor, "--spot": config.glowColor,
    "--fit": lineOnly ? undefined : Math.min(23, 94 / Math.max(1, Array.from(text).length)) + "cqi",
    "--measure": config.fontSizePx + "px", "--align": config.alignment,
  } as CSSProperties;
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
          <strong>{text}</strong>
        </div>;
      case "liquid-chrome":
        return <div className="reflect"><i aria-hidden>{before}</i><strong>{text}</strong></div>;
      case "projection-dreams":
        return <div className="beam"><i aria-hidden>{before}</i><strong>{text}</strong><i aria-hidden>{after}</i></div>;
    }
  }
  return <div className="performance" style={vars} data-cue={word?.id ?? line.id}
    data-precision={lineOnly ? "line" : (word ?? words[0]).isEstimated ? "estimated" : "word"} lang={line.language}>
    {lineOnly
      ? <LineArt text={line.text} style={config.style} size={config.fontSizePx} compact={compact} />
      : <div className="performance-art" data-word-active={word ? true : undefined} data-waiting={!word || undefined} dir="auto" aria-hidden="true">{scene()}</div>}
    <span className="sr-only" dir="auto">{line.text}</span>
  </div>;
}

import { shiftLyrics } from "@/stores/playerStore";
import { typedWord } from "../Performance";
import { loadPins } from "@/stores/settingsStore";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { buildEstimatedWords, parseLrc } from "@/engines/lyrics/lrcParser";
import { DEFAULT_ANIMATION_CONFIG, loadTimingMode, loadLyricStyle, useSettingsStore } from "@/stores/settingsStore";
import { editorialLayout } from "@/components/lyrics/cinematicCue";
import { vi } from "vitest";
import { ANIMATION_STYLE_META, LISTENING_STYLES, resolveStyleId } from "@/components/lyrics/types";

describe("Living Lyrics Style Registry & Migration", () => {
  it("lists ten unique production styles", () => {
    expect(new Set(ANIMATION_STYLE_META.map(s=>s.id)).size).toBe(10);
    expect(ANIMATION_STYLE_META.map(s=>s.id)).toEqual([...LISTENING_STYLES]);
  });

  it.each(LISTENING_STYLES)("prefers native words and fills missing cues in %s", style => {
    const options = { trackId: "listening", durationMs: 12000 };
    const lyrics = parseLrc("[00:00.00]<00:00.00>Stay <00:01.00>here\n[00:05.00]Second line // English subtitle", options);
    const render = (positionMs: number, timeline = lyrics, compact = false) => renderToStaticMarkup(
      createElement(LyricStage, { lyrics: timeline, positionMs, isPlaying: false, compact, languageMode: "bilingual", config: { ...DEFAULT_ANIMATION_CONFIG, style } }),
    );
    const first = render(1250);
    expect(first).toContain(`data-precision="word"`);
    expect(first.includes("data-word-active")).toBe(true);
    const second = render(6500, lyrics, true);
    expect(second).toContain('data-precision="estimated"');
    expect(second).toContain("data-word-active");
    const forced = (timingMode: "line" | "word", positionMs: number, timeline = lyrics) =>
      renderToStaticMarkup(createElement(LyricStage, { lyrics: timeline, positionMs,
        config: { ...DEFAULT_ANIMATION_CONFIG, style, timingMode } }));
    expect(forced("line",1250)).toContain('class="line-phrase">Stay here</p>');
    expect(forced("line",6500)).toContain('class="line-phrase">Second line</p>');
    expect(forced("word",1250)).toContain('data-precision="word"');
    expect(forced("word",6500)).toContain('data-precision="estimated"');
    expect(second).toContain("English subtitle");
    expect(second).not.toContain("Approximate sync");
    expect(render(1250)).toBe(first);
    const unsynced = parseLrc("Verse one\nVerse two", options);
    expect(forced("word",7000,unsynced)).toContain('data-precision="estimated"');
    const fast = parseLrc("[00:00.00]one two three four\n[00:00.30]rest", options);
    expect(render(100,fast)).toContain('data-precision="line"');
    expect(forced("word",100,fast)).toContain('data-precision="estimated"');
    expect(render(7000, unsynced)).toBe(render(0, unsynced));
    expect(render(0, unsynced)).toContain("Verse one");
  });

  it("persists both selections through the settings store", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key),
      setItem: (key: string, value: string) => values.set(key, value),
    });
    try {
      expect(loadTimingMode()).toBe("smart");
      useSettingsStore.getState().updateAnimationConfig({timingMode:"line"});
      expect(loadTimingMode()).toBe("line");
      useSettingsStore.getState().setStyle("kinetic-editorial");
      expect(loadLyricStyle()).toBe("kinetic-editorial");
      useSettingsStore.getState().updateAnimationConfig({ style: "floating-glass" });
      expect(loadLyricStyle()).toBe("floating-glass");
    } finally {
      useSettingsStore.getState().resetAnimationConfig();
      vi.unstubAllGlobals();
    }
  });

  it("selects stable editorial compositions for short, long and multiword cues", () => {
    expect(editorialLayout("I", 0)).toBe("isolated");
    expect(editorialLayout("Stop", 2)).toBe("monument");
    expect(editorialLayout("Thinking", 3)).toBe("assembly");
    expect(editorialLayout("About you", 1)).toBe("layered");
  });

  it("bounds estimated repeated and fast words to the line interval", () => {
    const words = buildEstimatedWords("fast", "Go go, faster!", 100, 158);
    expect(words.map(word => word.text)).toEqual(["Go", "go,", "faster!"]);
    expect(new Set(words.map(word => word.id)).size).toBe(3);
    expect(words[0].startTime).toBe(100);
    expect(words[2].endTime).toBe(158);
    expect(words.every((word, index) => word.endTime > word.startTime &&
      (index === 0 || word.startTime === words[index - 1].endTime))).toBe(true);
    const paced = buildEstimatedWords("paced", "Go go, faster!", 0, 1100);
    expect(paced[1].endTime - paced[1].startTime).toBeGreaterThan(paced[0].endTime);
  });

  it.each(LISTENING_STYLES)("synchronizes %s through seeks, pauses and track changes", style => {
    const lyrics = parseLrc("[00:00.00]<00:00.00>Stay <00:01.00>until\n[00:04.00]A long line with several words to fit within the frame",
      { trackId: "cinematic", durationMs: 8000 });
    const render = (positionMs: number, isPlaying = true, timeline = lyrics) =>
      renderToStaticMarkup(createElement(LyricStage, {
        lyrics: timeline, positionMs, isPlaying, compact: true, transparent: true,
        config: { ...DEFAULT_ANIMATION_CONFIG, style },
      }));
    expect(render(1800)).toContain('data-cue="cinematic-l-0-w-1"');
    const middle = render(4400, false);
    expect(middle).toContain('data-cue="cinematic-l-1-w-');
    expect(middle).toContain('data-precision="estimated"');
    expect(render(4010)).not.toBe(middle);
    expect(render(7200)).toContain('data-cue="cinematic-l-1-w-');
    const emptyWords = { ...lyrics, lines: lyrics.lines.map(line => ({ ...line, words: [] })) };
    expect(render(4400, true, emptyWords)).toBe(middle);
    expect(middle).not.toMatch(/glass-word-panel|glass-sky|kinetic-light|kinetic-rule/);
    expect(render(4400, false)).toBe(middle);
    expect(render(4400, true)).toBe(middle);
    expect(render(500)).toContain('data-cue="cinematic-l-0-w-0"');
    const nextTrack = parseLrc("[00:00.00]Next track", { trackId: "next", durationMs: 8000 });
    expect(render(4400, true, nextTrack)).toContain('data-cue="next-l-0-w-');
    const plain = parseLrc("A long line with several words to fit within the frame", { trackId: "plain", durationMs: 8000 });
    expect(render(4400, true, plain)).not.toContain('Unsynced lyrics');
    expect(render(4400, true, plain)).toContain("A long line with several words");
  });

  it("migrates legacy style IDs safely without breaking saved preferences", () => {
    expect(resolveStyleId("word-explosion")).toBe("kinetic-editorial");
    expect(resolveStyleId("cinematic-choreography")).toBe("projection-dreams");
    expect(resolveStyleId("floating-words")).toBe("floating-glass");
    expect(resolveStyleId("particle-trail")).toBe("projection-dreams");
    expect(resolveStyleId("vertical-cascade")).toBe("typographic-architecture");
    expect(resolveStyleId("unknown-style")).toBe("kinetic-editorial");
  });
});

it("shifts a display copy including words without mutating provider timing", () => {
  const lyrics = parseLrc("[00:01.00]<00:01.00>Stay <00:02.00>here", {trackId:"timing", durationMs:5000});
  const early = shiftLyrics(lyrics, -250);
  expect(early.lines[0].startTime).toBe(750);
  expect(early.lines[0].words[1].startTime).toBe(1750);
  expect(shiftLyrics(lyrics, -250)).toBe(early);
  expect(shiftLyrics(lyrics, 100).lines[0].words[1].startTime).toBe(2100);
  expect(shiftLyrics(lyrics, 0)).toBe(lyrics);
  expect(lyrics.lines[0].startTime).toBe(1000);
});

it("keeps combining marks attached during typing", () => {
  expect(typedWord("a\u0301bc", 0)).toBe("a\u0301");
  expect(typedWord("a\u0301bc", 1)).toBe("a\u0301bc");
});

it("restores valid pins once in order", () => {
  vi.stubGlobal("localStorage", {getItem: () => '["teletype","bad","teletype","aperture"]'});
  try { expect(loadPins()).toEqual(["teletype","aperture"]); }
  finally { vi.unstubAllGlobals(); }
});

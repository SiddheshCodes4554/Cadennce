import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { buildEstimatedWords, parseLrc } from "@/engines/lyrics/lrcParser";
import { DEFAULT_ANIMATION_CONFIG, loadLyricStyle, useSettingsStore } from "@/stores/settingsStore";
import { editorialLayout } from "@/components/lyrics/cinematicCue";
import { vi } from "vitest";
import { ANIMATION_STYLE_META, LISTENING_STYLES, resolveStyleId } from "@/components/lyrics/types";

describe("Living Lyrics Style Registry & Migration", () => {
  it("lists six unique production styles", () => {
    expect(new Set(ANIMATION_STYLE_META.map(s=>s.id)).size).toBe(6);
  });

  it.each(LISTENING_STYLES)("shows accurate cue states in %s with timing metadata only", style => {
    const options = { trackId: "listening", durationMs: 12000 };
    const lyrics = parseLrc("[00:00.00]<00:00.00>Stay <00:01.00>here\n[00:05.00]Second line // English subtitle", options);
    const render = (positionMs: number, timeline = lyrics, compact = false) => renderToStaticMarkup(
      createElement(LyricStage, { lyrics: timeline, positionMs, isPlaying: false, compact, languageMode: "bilingual", config: { ...DEFAULT_ANIMATION_CONFIG, style } }),
    );
    const first = render(1250);
    expect(first).toContain(`data-precision="word"`);
    expect(first.includes("data-word-active")).toBe(true);
    const second = render(6500, lyrics, true);
    expect(second).toContain('data-precision="line"');
    expect(second).toContain('class="line-phrase">Second line</p>');
    expect(second).not.toContain("data-word-active");
    expect(second).toContain("English subtitle");
    expect(second).not.toContain("Approximate sync");
    expect(render(1250)).toBe(first);
    const unsynced = parseLrc("Verse one\nVerse two", options);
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
    expect(middle).toContain('data-cue="cinematic-l-1"');
    expect(middle).toContain('data-precision="line"');
    expect(render(4010)).not.toBe(middle);
    expect(render(7200)).toContain('data-cue="cinematic-l-1"');
    const emptyWords = { ...lyrics, lines: lyrics.lines.map(line => ({ ...line, words: [] })) };
    expect(render(4400, true, emptyWords)).toBe(middle);
    expect(middle).not.toMatch(/glass-word-panel|glass-sky|kinetic-light|kinetic-rule/);
    expect(render(4400, false)).toBe(middle);
    expect(render(4400, true)).toBe(middle);
    expect(render(500)).toContain('data-cue="cinematic-l-0-w-0"');
    const nextTrack = parseLrc("[00:00.00]Next track", { trackId: "next", durationMs: 8000 });
    expect(render(4400, true, nextTrack)).toContain('data-cue="next-l-0"');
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

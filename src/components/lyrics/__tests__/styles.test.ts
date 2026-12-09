import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { buildEstimatedWords, parseLrc } from "@/engines/lyrics/lrcParser";
import { DEFAULT_ANIMATION_CONFIG, loadLyricStyle, useSettingsStore } from "@/stores/settingsStore";
import { editorialLayout } from "@/components/lyrics/cinematicCue";
import { vi } from "vitest";
import { ANIMATION_STYLE_META, isListeningStyle, LISTENING_STYLES, resolveStyleId } from "@/components/lyrics/types";

describe("Living Lyrics Style Registry & Migration", () => {
  it.each(ANIMATION_STYLE_META.filter(style => !isListeningStyle(style.id)))("animates plain lyrics with $name during playback and seeking", ({ id }) => {
    const lyrics = parseLrc("पहला शब्द\nदूसरी पंक्ति", { trackId: "plain", durationMs: 8000 });
    const render = (positionMs: number, isPlaying: boolean) => renderToStaticMarkup(
      createElement(LyricStage, {
        lyrics, positionMs, isPlaying, config: { ...DEFAULT_ANIMATION_CONFIG, style: id },
      })
    );
    const first = render(120, true);
    expect(first).toContain(`data-style="${id}"`);
    expect(first).toContain("Estimated lyric timing");
    expect(render(3000, true)).not.toBe(first);
    const later = render(5500, false);
    expect(later).toContain("दूसरी");
    expect(later).not.toBe(first);
    expect(render(120, true)).toBe(first);
  });

  it("exposes the three listening styles alongside the previous styles", () => {
    const newDirs = ANIMATION_STYLE_META.filter((s) => s.tag === "New Direction");
    const classics = ANIMATION_STYLE_META.filter((s) => s.tag === "Retained Classic");
    expect(newDirs).toHaveLength(12);
    expect(classics).toHaveLength(4);
    expect(ANIMATION_STYLE_META).toHaveLength(16);
  });

  it.each(LISTENING_STYLES)("shows accurate cue states in %s without estimating words", style => {
    const options = { trackId: "listening", durationMs: 12000 };
    const lyrics = parseLrc("[00:00.00]<00:00.00>Stay <00:01.00>here\n[00:05.00]Second line // English subtitle", options);
    const render = (positionMs: number, timeline = lyrics, compact = false) => renderToStaticMarkup(
      createElement(LyricStage, { lyrics: timeline, positionMs, isPlaying: false, compact, languageMode: "bilingual", config: { ...DEFAULT_ANIMATION_CONFIG, style } }),
    );
    const first = render(1250);
    expect(first).toContain(`data-precision="${style === "line-focus" ? "line" : "word"}"`);
    expect(first.includes("data-word-active")).toBe(style !== "line-focus");
    const second = render(6500, lyrics, true);
    expect(second).toContain('data-cue="listening-l-1"');
    expect(second).toContain("English subtitle");
    expect(second).not.toContain("data-word-active");
    expect(render(1250)).toBe(first);
    const unsynced = parseLrc("Verse one\nVerse two", options);
    expect(render(7000, unsynced)).toBe(render(0, unsynced));
    expect(render(0, unsynced)).toContain("Unsynced lyrics");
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

  it.each(["kinetic-editorial", "floating-glass"] as const)("synchronizes %s without inventing word cues", style => {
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
    expect(middle).not.toMatch(/glass-word-panel|glass-sky|kinetic-light|kinetic-rule/);
    expect(render(4400, false)).toBe(middle);
    expect(render(4400, true)).toBe(middle);
    expect(render(500)).toContain('data-cue="cinematic-l-0-w-0"');
    const nextTrack = parseLrc("[00:00.00]Next track", { trackId: "next", durationMs: 8000 });
    expect(render(4400, true, nextTrack)).toContain('data-cue="next-l-0"');
    const plain = parseLrc("A long line with several words to fit within the frame", { trackId: "plain", durationMs: 8000 });
    expect(render(4400, true, plain)).toContain('data-precision="line"');
    expect(render(4400, true, plain)).toContain("A long line with several words");
  });

  it("migrates legacy style IDs safely without breaking saved preferences", () => {
    expect(resolveStyleId("word-explosion")).toBe("kinetic-poster");
    expect(resolveStyleId("cinematic-choreography")).toBe("cinema");
    expect(resolveStyleId("floating-words")).toBe("flow");
    expect(resolveStyleId("particle-trail")).toBe("afterimage");
    expect(resolveStyleId("vertical-cascade")).toBe("cascade");
    expect(resolveStyleId("unknown-style")).toBe("cinema");
  });
});

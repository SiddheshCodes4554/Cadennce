import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LyricStage } from "@/components/lyrics/LyricStage";
import { parseLrc } from "@/engines/lyrics/lrcParser";
import { DEFAULT_ANIMATION_CONFIG } from "@/stores/settingsStore";
import { ANIMATION_STYLE_META, resolveStyleId } from "@/components/lyrics/types";

describe("Living Lyrics Style Registry & Migration", () => {
  it.each(ANIMATION_STYLE_META)("animates plain lyrics with $name during playback and seeking", ({ id }) => {
    const lyrics = parseLrc("पहला शब्द\nदूसरी पंक्ति", { trackId: "plain", durationMs: 8000 });
    const render = (positionMs: number, isPlaying: boolean) => renderToStaticMarkup(
      createElement(LyricStage, {
        lyrics, positionMs, isPlaying, config: { ...DEFAULT_ANIMATION_CONFIG, style: id },
      })
    );
    const first = render(500, true);
    expect(first).toContain(`data-style="${id}"`);
    expect(first).toContain("Estimated lyric timing");
    expect(render(3000, true)).not.toBe(first);
    const later = render(5500, false);
    expect(later).toContain("दूसरी");
    expect(later).not.toBe(first);
    expect(render(500, true)).toBe(first);
  });

  it("exposes 7 new art directions and 4 retained classics", () => {
    const newDirs = ANIMATION_STYLE_META.filter((s) => s.tag === "New Direction");
    const classics = ANIMATION_STYLE_META.filter((s) => s.tag === "Retained Classic");
    expect(newDirs).toHaveLength(7);
    expect(classics).toHaveLength(4);
    expect(ANIMATION_STYLE_META).toHaveLength(11);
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

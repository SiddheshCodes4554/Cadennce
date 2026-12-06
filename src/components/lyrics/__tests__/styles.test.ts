import { describe, expect, it } from "vitest";
import { ANIMATION_STYLE_META, resolveStyleId } from "@/components/lyrics/types";

describe("Living Lyrics Style Registry & Migration", () => {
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

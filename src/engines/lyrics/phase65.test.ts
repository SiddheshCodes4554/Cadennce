import { describe, expect, it } from "vitest";
import { parseLrc } from "@/engines/lyrics/lrcParser";
import {
  getActiveWordIndex,
  getTimelineSnapshot,
} from "@/engines/lyrics/timeline";
import { tokenizeLyricText } from "@/engines/lyrics/tokenizer";
import {
  detectInstrumentalState,
  isInstrumentalMarker,
} from "@/engines/lyrics/instrumental";
import { computeReconciledPosition } from "@/stores/playerStore";

describe("Precision Synchronization & Rapid Rap", () => {
  it("tracks dense 80ms rapid consecutive words without skipping", () => {
    const rapLrc =
      "[00:01.00] <00:01.00> Fast <00:01.08> flow <00:01.16> never <00:01.24> gonna <00:01.32> slow <00:01.40> down";
    const timeline = parseLrc(rapLrc, { trackId: "rap-1", durationMs: 5000 });
    const line = timeline.lines[0];

    expect(getActiveWordIndex(line, 1000)).toBe(0); // Fast
    expect(getActiveWordIndex(line, 1090)).toBe(1); // flow
    expect(getActiveWordIndex(line, 1170)).toBe(2); // never
    expect(getActiveWordIndex(line, 1250)).toBe(3); // gonna
    expect(getActiveWordIndex(line, 1330)).toBe(4); // slow
    expect(getActiveWordIndex(line, 1420)).toBe(5); // down
  });

  it("applies smooth drift correction for small offsets and snaps on seeks", () => {
    // Tiny drift <= 25ms: keep local clock smooth
    expect(computeReconciledPosition(1000, 1015)).toBe(1000);
    // Moderate drift 26..260ms: blend 25%
    expect(computeReconciledPosition(1000, 1100)).toBe(1025);
    // Large jump > 260ms (seek): snap immediately
    expect(computeReconciledPosition(1000, 5000)).toBe(5000);
  });
});

describe("Bilingual & Multilingual Unicode Lyrics", () => {
  it("parses Hindi + English dual-timestamp lines with independent word timings", () => {
    const lrc = [
      "[00:02.00] <00:02.00> दिल <00:02.60> से <00:03.00> रे",
      "[00:02.00] <00:02.00> From <00:02.40> the <00:02.80> heart",
    ].join("\n");

    const timeline = parseLrc(lrc, { trackId: "hi-en", durationMs: 10000 });
    expect(timeline.hasTranslations).toBe(true);
    expect(timeline.lines).toHaveLength(1);
    expect(timeline.lines[0].words.map((w) => w.text)).toEqual(["दिल", "से", "रे"]);
    expect(timeline.lines[0].translation?.words.map((w) => w.text)).toEqual([
      "From",
      "the",
      "heart",
    ]);
    expect(timeline.lines[0].translation?.timingPrecision).toBe("word");
  });

  it("supports Marathi + English inline separator with estimated translation timing", () => {
    const lrc = "[00:05.00] मल्हार वारी मोत्याची रास // Pearls of the monsoon";
    const timeline = parseLrc(lrc, { trackId: "mr-en", durationMs: 12000 });
    expect(timeline.lines[0].text).toBe("मल्हार वारी मोत्याची रास");
    expect(timeline.lines[0].translation?.text).toBe("Pearls of the monsoon");
    expect(timeline.lines[0].translation?.timingPrecision).toBe("estimated");
  });

  it("tokenizes Japanese CJK text without spaces cleanly", () => {
    const tokens = tokenizeLyricText("夜に駆ける君と");
    expect(tokens.length).toBeGreaterThan(1);
    expect(tokens.join("")).toBe("夜に駆ける君と");
  });
});

describe("Instrumental & Vocal Activity Detection", () => {
  const lrc = [
    "[00:06.00] First sung verse",
    "[00:10.00] Second sung verse",
    "[00:24.00] Final verse after break",
  ].join("\n");

  const timeline = parseLrc(lrc, { trackId: "inst-1", durationMs: 36000 });

  it("detects intro, instrumental break, and outro while resisting short vocal pauses", () => {
    // Intro at 1.5s before first line at 6s
    const intro = getTimelineSnapshot(timeline, 1500, 2, {
      enabled: true,
      gapThresholdMs: 5500,
    });
    expect(intro.instrumental.isInstrumental).toBe(true);
    expect(intro.instrumental.reason).toBe("intro");

    // Short 1.5s pause between line 0 (6s) and line 1 (10s) must NOT trigger instrumental
    const shortGap = detectInstrumentalState(timeline.lines, 0, 9200, 36000, {
      enabled: true,
      gapThresholdMs: 5500,
    });
    expect(shortGap.isInstrumental).toBe(false);

    // Long instrumental break between line 1 (ends ~18s) and line 2 (24s)
    const midBreak = getTimelineSnapshot(timeline, 21000, 2, {
      enabled: true,
      gapThresholdMs: 5500,
    });
    expect(midBreak.instrumental.isInstrumental).toBe(true);
    expect(midBreak.instrumental.reason).toBe("break");

    // Resumes cleanly when vocals return at 24.5s
    const resumed = getTimelineSnapshot(timeline, 24500, 2, {
      enabled: true,
      gapThresholdMs: 5500,
    });
    expect(resumed.instrumental.isInstrumental).toBe(false);
    expect(resumed.activeLine?.text).toBe("Final verse after break");
  });

  it("recognizes explicit instrumental markers without false positives on normal lyrics", () => {
    expect(isInstrumentalMarker("[Instrumental]")).toBe(true);
    expect(isInstrumentalMarker("♪")).toBe(true);
    expect(isInstrumentalMarker("Music playing in my head")).toBe(false);
  });
});

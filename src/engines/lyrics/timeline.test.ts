import { describe, expect, it } from "vitest";
import { parseLrc } from "@/engines/lyrics/lrcParser";
import {
  getActiveLineIndex,
  getActiveWordIndex,
  getTimelineSnapshot,
  getWordProgress,
} from "@/engines/lyrics/timeline";

describe("Enhanced LRC Parser", () => {
  it("parses enhanced word-level LRC with exact word timestamps", () => {
    const raw = [
      "[ti:Sample]",
      "[00:01.00] <00:01.00> Feel <00:01.50> every <00:02.10> word",
      "[00:04.00] <00:04.00> See <00:04.60> the <00:05.00> beat",
    ].join("\n");

    const timeline = parseLrc(raw, { trackId: "t1", durationMs: 10_000 });
    expect(timeline.timingPrecision).toBe("word");
    expect(timeline.lines).toHaveLength(2);
    expect(timeline.lines[0].words).toHaveLength(3);
    expect(timeline.lines[0].words[0]).toMatchObject({
      text: "Feel",
      startTime: 1000,
      endTime: 1500,
      isEstimated: false,
    });
    expect(timeline.lines[0].words[2].endTime).toBe(4000);
  });

  it("parses line-level LRC and marks estimated word timings honestly", () => {
    const raw = [
      "[00:02.00] City lights dissolve",
      "[00:06.00] Into the quiet rain",
    ].join("\n");

    const timeline = parseLrc(raw, { trackId: "t2", durationMs: 10_000 });
    expect(timeline.timingPrecision).toBe("estimated");
    expect(timeline.lines[0].words.every((w) => w.isEstimated)).toBe(true);
    expect(timeline.lines[0].words[0].startTime).toBe(2000);
    expect(
      timeline.lines[0].words[timeline.lines[0].words.length - 1].endTime
    ).toBe(6000);
  });

  it("falls back cleanly for unsynchronized plain lyrics", () => {
    const raw = "First line without timestamps\nSecond line without timestamps";
    const timeline = parseLrc(raw, { trackId: "t3", durationMs: 20_000 });
    expect(timeline.timingPrecision).toBe("unsynchronized");
    expect(timeline.lines).toHaveLength(2);
    expect(timeline.lines[0].startTime).toBe(0);
    expect(timeline.lines[0].endTime).toBe(timeline.lines[1].startTime);
    expect(timeline.lines[1].endTime).toBe(20_000);
    expect(getTimelineSnapshot(timeline, 15_000).activeLineIndex).toBe(1);
    expect(getTimelineSnapshot(timeline, 500).activeWord?.text).toBe("First");
  });
});

describe("Shared Playback Timeline Engine", () => {
  const timeline = parseLrc(
    [
      "[00:01.00] <00:01.00> City <00:01.50> lights <00:02.20> glow",
      "[00:04.00] <00:04.00> Midnight <00:04.80> echoes",
    ].join("\n"),
    { trackId: "t4", durationMs: 8000 }
  );

  it("resolves active line and word accurately across seeks", () => {
    expect(getActiveLineIndex(timeline.lines, 1600)).toBe(0);
    expect(getActiveWordIndex(timeline.lines[0], 1600)).toBe(1); // "lights"

    // Seek forward to line 2
    const snap2 = getTimelineSnapshot(timeline, 4900);
    expect(snap2.activeLineIndex).toBe(1);
    expect(snap2.activeWord?.text).toBe("echoes");

    // Seek backward to line 1
    const snap1 = getTimelineSnapshot(timeline, 1200);
    expect(snap1.activeLineIndex).toBe(0);
    expect(snap1.activeWord?.text).toBe("City");
  });

  it("computes smooth normalized word progress", () => {
    const word = timeline.lines[0].words[0]; // 1000..1500
    expect(getWordProgress(word, 900)).toBe(0);
    expect(getWordProgress(word, 1250)).toBeCloseTo(0.5, 2);
    expect(getWordProgress(word, 1600)).toBe(1);
  });
});

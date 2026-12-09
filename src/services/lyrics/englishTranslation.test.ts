import { describe, expect, it, vi } from "vitest";
import { parseTranslationResponse, translateLyricsToEnglish } from "./englishTranslation";
import type { LyricLine, LyricsTimeline } from "@/types";

function timeline(texts: string[]): LyricsTimeline {
  const lines: LyricLine[] = texts.map((text, index) => {
    const startTime = index * 2500;
    const endTime = startTime + 1900;
    return { id: `line-${index}`, startTime, endTime, text,
      words: [{ id: `word-${index}`, startTime, endTime, text, isEstimated: false }] };
  });
  return { trackId: "regional", duration: lines.length * 2500, timingPrecision: "word", provider: "fixture", lines };
}

describe("English lyric translation", () => {
  it("translates Hindi and Marathi lines without touching original words or inventing translated word timings", async () => {
    const lyrics = timeline(["दिल की बात", "आज पाऊस येतो", "दिल की बात", "♪"]);
    lyrics.lines[3].isInstrumental = true;
    const provider = vi.fn().mockResolvedValue("What the heart says\nIt rains today");
    const result = await translateLyricsToEnglish(lyrics, new AbortController().signal, provider);
    expect(provider).toHaveBeenCalledExactlyOnceWith("दिल की बात\nआज पाऊस येतो");
    expect(result?.lines.map(line => line.translation?.text)).toEqual(["What the heart says", "It rains today", "What the heart says", undefined]);
    expect(result?.lines.map(line => [line.startTime, line.endTime])).toEqual([[0, 1900], [2500, 4400], [5000, 6900], [7500, 9400]]);
    expect(result?.lines[1].words).toBe(lyrics.lines[1].words);
    expect(result?.lines[1].translation).toMatchObject({ timingPrecision: "line", words: [], machineTranslated: true, language: "en" });
  });

  it("preserves provider-supplied English and survives a machine translation failure", async () => {
    const lyrics = timeline(["Bonjour", "Au revoir"]);
    lyrics.lines[0].translation = { language: "en-GB", text: "Hello", words: [], timingPrecision: "line" };
    const provider = vi.fn().mockRejectedValue(new Error("Offline"));
    const result = await translateLyricsToEnglish(lyrics, new AbortController().signal, provider);
    expect(provider).toHaveBeenCalledExactlyOnceWith("Au revoir");
    expect(result?.lines[0].translation).toBe(lyrics.lines[0].translation);
    expect(result?.lines[1].translation).toBeUndefined();
  });

  it("retries merged output separately and skips unchanged English text", async () => {
    const lyrics = timeline(["Yağmur", "Goodnight"]);
    const provider = vi.fn().mockResolvedValueOnce("Rain goodnight").mockResolvedValueOnce("Rain").mockResolvedValueOnce("Goodnight");
    const result = await translateLyricsToEnglish(lyrics, new AbortController().signal, provider);
    expect(provider.mock.calls.flat()).toEqual(["Yağmur\nGoodnight", "Yağmur", "Goodnight"]);
    expect(result?.lines.map(line => line.translation?.text)).toEqual(["Rain", undefined]);
  });

  it("drops results when a track change aborts translation", async () => {
    const controller = new AbortController();
    const provider = vi.fn(async () => { controller.abort(); return "Hello"; });
    await expect(translateLyricsToEnglish(timeline(["Hola"]), controller.signal, provider)).rejects.toMatchObject({ name: "AbortError" });
  });

  it("reassembles provider sentences with line breaks and rejects unexpected responses", () => {
    expect(parseTranslationResponse('{"sentences":[{"trans":"Hello\\n"},{"trans":"Goodbye"},{"src_translit":"bonjour"}]}')).toBe("Hello\nGoodbye");
    expect(() => parseTranslationResponse('{"error":"quota"}')).toThrow("Invalid translation response");
  });
});

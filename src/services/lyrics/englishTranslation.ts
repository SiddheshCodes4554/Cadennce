import { isLinuxDesktop, linuxRequest } from "@/services/linuxDesktop";
import type { LyricsTimeline } from "@/types";

const MAX_BATCH_BYTES = 1_000;
const encoder = new TextEncoder();
const clean = (text: string) => text.replace(/\s+/g, " ").trim();
export const isEnglish = (language?: string) => /^en(?:[-_]|$)/i.test(language?.trim() ?? "");

async function translateChunk(text: string): Promise<string> {
  if (isLinuxDesktop) return parseTranslationResponse(await linuxRequest<string>("translate", { text }));
  const { invoke } = await import("@tauri-apps/api/core");
  const raw = await invoke<string>("translate_lyric_chunk", { text });
  return parseTranslationResponse(raw);
}

export function parseTranslationResponse(raw: string): string {
  const response: { sentences?: { trans?: unknown }[] } = JSON.parse(raw);
  if (!Array.isArray(response?.sentences)) throw new Error("Invalid translation response");
  return response.sentences.map(sentence => typeof sentence?.trans === "string" ? sentence.trans : "").join("");
}

export async function translateLyricsToEnglish(
  lyrics: LyricsTimeline,
  signal: AbortSignal,
  request: (text: string) => Promise<string> = translateChunk,
): Promise<LyricsTimeline | null> {
  const needsTranslation = (line: LyricsTimeline["lines"][number]) =>
    !line.isInstrumental && !line.background && !isEnglish(line.language ?? lyrics.primaryLanguage) &&
    !isEnglish(line.translation?.language ?? lyrics.translationLanguage);
  const uniqueLines = new Set(lyrics.lines.filter(needsTranslation).map(line => clean(line.text)));
  const batches: string[][] = [];
  let bytes = MAX_BATCH_BYTES;
  for (const line of uniqueLines) {
    const size = encoder.encode(line).length;
    if (!size || size > MAX_BATCH_BYTES) continue;
    if (bytes + size + 1 > MAX_BATCH_BYTES) {
      batches.push([]);
      bytes = 0;
    }
    batches.at(-1)!.push(line);
    bytes += size + 1;
  }

  const translated = new Map<string, string>();
  const process = async (batch: string[]) => {
    signal.throwIfAborted();
    const output = await request(batch.join("\n"));
    signal.throwIfAborted();
    const lines = output.trim().split(/\r?\n/).map(clean);
    if (batch.length > 1 && (lines.length !== batch.length || lines.some(line => !line))) {
      // A service may merge lines. Split and retry so subtitles stay on the correct cues.
      const midpoint = Math.floor(batch.length / 2);
      await process(batch.slice(0, midpoint));
      await process(batch.slice(midpoint));
      return;
    }
    batch.forEach((text, index) => {
      const english = batch.length === 1 ? clean(output) : lines[index];
      if (english && english.toLocaleLowerCase("en") !== text.toLocaleLowerCase("en")) {
        translated.set(text, english);
      }
    });
  };
  let nextBatch = 0;
  const workers = await Promise.allSettled(Array.from({ length: Math.min(3, batches.length) }, async () => {
    while (nextBatch < batches.length) await process(batches[nextBatch++]);
  }));
  signal.throwIfAborted();

  const lines = lyrics.lines.map(line => {
    if (isEnglish(line.translation?.language ?? lyrics.translationLanguage)) return line;
    const english = needsTranslation(line) ? translated.get(clean(line.text)) : undefined;
    if (!english) return line.translation ? { ...line, translation: undefined } : line;
    return {
      ...line,
      translation: { text: english, language: "en", words: [], timingPrecision: "line" as const, machineTranslated: true },
    };
  });
  if (!lines.some(line => line.translation)) {
    const error = workers.find(result => result.status === "rejected");
    if (error) throw error.reason;
    return null;
  }
  return { ...lyrics, lines, translationLanguage: "en", hasTranslations: true };
}

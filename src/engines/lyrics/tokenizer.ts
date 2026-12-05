const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "in",
  "on",
  "at",
  "to",
  "of",
  "for",
  "is",
  "are",
  "and",
  "or",
  "but",
  "as",
  "by",
  "we",
  "it",
]);

/**
 * Unicode-safe lyric tokenizer.
 * - Preserves Devanagari (Hindi/Marathi) combining matras & Latin punctuation.
 * - Uses Intl.Segmenter for CJK scripts (Japanese/Chinese/Korean) that omit spaces.
 */
export function tokenizeLyricText(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Split by whitespace first to preserve explicit space boundaries & mixed-script segments
  const spaceChunks = trimmed.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];

  for (const chunk of spaceChunks) {
    if (CJK_RE.test(chunk) && chunk.length > 2 && typeof Intl !== "undefined" && "Segmenter" in Intl) {
      try {
        const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
        const segs = Array.from(segmenter.segment(chunk));
        let buf = "";
        for (const s of segs) {
          if (!s.isWordLike && buf) {
            // Attach trailing CJK punctuation to the preceding word
            buf += s.segment;
          } else {
            if (buf) tokens.push(buf);
            buf = s.segment;
          }
        }
        if (buf) tokens.push(buf);
        continue;
      } catch {
        // Fall back to chunk
      }
    }
    tokens.push(chunk);
  }

  return tokens;
}

/**
 * Script-aware word emphasis weight (0.72 - 1.35) preserving Unicode letters.
 */
export function computeWordEmphasis(text: string): number {
  const clean = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}']/gu, "");
  if (!clean) return 0.85;
  if (STOP_WORDS.has(clean)) return 0.72;
  const chars = Array.from(clean).length;
  if (chars >= 8) return 1.35;
  if (chars >= 5) return 1.16;
  return 1.0;
}

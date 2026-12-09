import { buildEstimatedWords, parseLrc } from "@/engines/lyrics/lrcParser";
import { isInstrumentalMarker } from "@/engines/lyrics/instrumental";
import type { LyricLine, LyricsTimeline } from "@/types";
import type { Candidate, LyricsQuery, SyncQuality } from "./contracts";

type Segment = { text: string; start: number; end?: number };
type Row = Segment & { words: Segment[]; singer?: string; background?: boolean; translation?: string; translationLanguage?: string; language?: string; romanization?: string };

export function parseTime(value: string | null): number | undefined {
  if (!value) return;
  const unit = /^(\d+(?:\.\d+)?)(ms|s|m|h)$/.exec(value);
  if (unit) return Number(unit[1]) * ({ ms: 1, s: 1000, m: 60_000, h: 3_600_000 }[unit[2]] ?? 1);
  if (!/^(?:\d+:)?\d+:\d+(?:\.\d+)?$/.test(value)) return;
  return value.split(":").reduce((seconds, part) => seconds * 60 + Number(part), 0) * 1000;
}

function xml(text: string) {
  if (/<!\s*(?:DOCTYPE|ENTITY)/i.test(text)) throw new Error("XML declarations with entities are unsupported");
  const document = new DOMParser().parseFromString(text, "application/xml");
  if (document.getElementsByTagNameNS("*", "parsererror").length) throw new Error("Invalid lyric XML");
  return document;
}

function role(element: Element) {
  return element.getAttributeNS("http://www.w3.org/ns/ttml#metadata", "role")
    ?? [...element.attributes].find(attribute => attribute.localName === "role")?.value ?? "";
}

function elements(element: Document | Element, name: string) {
  return [...element.getElementsByTagNameNS("*", name)];
}

export function ttmlRows(content: string): Row[] {
  const document = xml(content);
  if (document.documentElement.localName !== "tt") throw new Error("Expected TTML");
  return elements(document, "p").flatMap(line => {
    const start = parseTime(line.getAttribute("begin"));
    if (start === undefined) return [];
    const end = parseTime(line.getAttribute("end"));
    const spans = elements(line, "span");
    const translations = spans.find(span => /^(?:x-)?(?:translation|trans)$/.test(role(span)));
    const romanization = spans.find(span => /^(?:x-)?(?:romanization|roman)$/.test(role(span)));
    const main = line.cloneNode(true) as Element;
    for (const span of elements(main, "span")) {
      if (/^(?:x-)?(?:bg|translation|trans|romanization|roman)$/.test(role(span))) span.remove();
    }
    const readWords = (element: Element) => elements(element, "span").flatMap(span => {
      const begin = parseTime(span.getAttribute("begin"));
      return begin === undefined || elements(span, "span").some(child => child.hasAttribute("begin"))
        ? [] : [{ text: span.textContent ?? "", start: begin, end: parseTime(span.getAttribute("end")) }];
    });
    const singer = [...line.attributes].find(attribute => attribute.localName === "agent")?.value;
    const primary = {
      start, end, singer, text: main.textContent ?? "", words: readWords(main),
      translation: translations?.textContent ?? undefined, romanization: romanization?.textContent ?? undefined,
      language: line.getAttributeNS("http://www.w3.org/XML/1998/namespace", "lang") ?? undefined,
      translationLanguage: translations?.getAttributeNS("http://www.w3.org/XML/1998/namespace", "lang") ?? undefined,
    };
    return [primary, ...spans.flatMap(span => {
      const begin = parseTime(span.getAttribute("begin"));
      return /^(?:x-)?bg$/.test(role(span)) ? [{
        start: begin ?? start, end: parseTime(span.getAttribute("end")) ?? end,
        text: span.textContent ?? "", words: readWords(span), background: true, singer,
      }] : [];
    })];
  });
}

function qrcXmlContent(content: string): string {
  // QRC can store its timeline in a multiline XML attribute. XML parsers
  // normalize literal attribute line breaks to spaces, but retain references.
  const escaped = content.replace(/(\bLyricContent\s*=\s*)(["'])([\s\S]*?)\2/g,
    (_, attribute, quote, value) => `${attribute}${quote}${value.replace(/\r\n?|\n/g, "&#10;")}${quote}`,
  );
  const lyrics = [...xml(escaped).getElementsByTagName("*")].find(node => node.hasAttribute("LyricContent"));
  return lyrics?.getAttribute("LyricContent") ?? "";
}

export function qrcRows(content: string): Row[] {
  const source = content.trimStart().startsWith("<") ? qrcXmlContent(content) : content;
  return source.split(/\r\n?|\n/).flatMap(line => {
    const header = /^\[(\d+),(\d+)\](.*)$/.exec(line.trim());
    if (!header) return [];
    const start = Number(header[1]);
    const words = [...header[3].matchAll(/([^()]+)\((\d+),(\d+)\)/g)].map(([, text, at, length]) =>
      ({ text, start: Number(at), end: Number(at) + Number(length) }));
    return [{ start, end: start + Number(header[2]), words, text: words.length ? words.map(word => word.text).join("") : header[3] }];
  });
}

// Reads the block layout emitted by LRCLIB. Unsupported YAML constructs fall back to its LRC.
export function lyricsfileRows(content: string): Row[] {
  if (!/^version:\s*['"]?1\.0['"]?\s*$/m.test(content)) return [];
  const rows: Row[] = [];
  let line: Row | undefined;
  let word: Segment | undefined;
  let inLines = false;
  let lineIndent = 0;
  let wordIndent = 0;
  for (const raw of content.split(/\r?\n/)) {
    if (/^lines:\s*$/.test(raw)) { inLines = true; continue; }
    if (!inLines || !raw.trim() || raw.trimStart().startsWith("#")) continue;
    const match = /^( *)(- )?([a-z_]+):\s*(.*)$/.exec(raw);
    if (!match) continue;
    const [, spaces, item, key, value] = match;
    const indent = spaces.length;
    if (!indent && !item) break;
    if (item && (!line || indent <= lineIndent)) {
      lineIndent = indent;
      line = { text: "", start: NaN, words: [] };
      rows.push(line);
      word = undefined;
    } else if (item && line) {
      wordIndent = indent;
      word = { text: "", start: NaN };
      line.words.push(word);
    }
    if (word && !item && indent <= wordIndent) word = undefined;
    const target = word ?? line;
    if (!target) continue;
    if (key === "text") {
      if (value.startsWith('"')) target.text = JSON.parse(value) as string;
      else if (value.startsWith("'") && value.endsWith("'")) target.text = value.slice(1, -1).replace(/''/g, "'");
      else if (!/^[|>&*!{\[]/.test(value)) target.text = value;
    }
    if (/^\d+$/.test(value)) {
      if (key === "start_ms") target.start = Number(value);
      if (key === "end_ms") target.end = Number(value);
    }
  }
  return rows;
}

export function normalizeLyrics(candidate: Candidate, query: LyricsQuery): { timeline: LyricsTimeline; quality: SyncQuality } {
  const options = { trackId: query.id, durationMs: query.durationMs || candidate.durationMs || undefined, provider: candidate.attribution };
  if (candidate.format === "plain" || candidate.format === "lrc") {
    const timeline = parseLrc(candidate.content, options);
    const quality = timeline.timingPrecision === "word" ? "word"
      : timeline.timingPrecision === "unsynchronized" ? "estimated" : "line";
    return { timeline, quality };
  }
  const parsed = candidate.format === "ttml" ? ttmlRows(candidate.content)
    : candidate.format === "qrc" ? qrcRows(candidate.content) : lyricsfileRows(candidate.content);
  const rows = parsed.filter(row => Number.isFinite(row.start) && row.start >= 0 && row.text.trim())
    .sort((a, b) => a.start - b.start || Number(Boolean(a.background)) - Number(Boolean(b.background)));
  let hasNativeWords = false;
  const lines: LyricLine[] = rows.map((row, index) => {
    const id = query.id + "-normalized-" + index;
    const end = row.end !== undefined && row.end > row.start ? row.end
      : Math.max(row.start + 20, Math.min(rows[index + 1]?.start ?? Infinity, row.start + 5000));
    const segments = row.words.filter(word => word.text.trim() && word.start >= row.start && word.start < end)
      .sort((a, b) => a.start - b.start);
    const words = segments.length ? segments.map((word, i) => ({
      id: id + "-" + i, text: word.text, startTime: word.start,
      endTime: word.end !== undefined && word.end > word.start ? word.end : Math.max(word.start + 1, segments[i + 1]?.start ?? end),
      isEstimated: false, endEstimated: word.end === undefined || word.end <= word.start,
    })) : buildEstimatedWords(id, row.text, row.start, end);
    if (segments.length) hasNativeWords = true;
    return {
      id, startTime: row.start, endTime: end, text: row.text, words, language: row.language,
      singer: row.singer, background: row.background, romanization: row.romanization,
      isInstrumental: isInstrumentalMarker(row.text),
      translation: row.translation ? {
        text: row.translation, language: row.translationLanguage, words: buildEstimatedWords(id + "-tr", row.translation, row.start, end),
        timingPrecision: "estimated",
      } : undefined,
    };
  });
  return {
    quality: hasNativeWords ? candidate.nativeSyllables ? "syllable" : "word" : "line",
    timeline: {
      trackId: query.id, lines, duration: lines.reduce((end, line) => Math.max(end, line.endTime), options.durationMs ?? 0),
      provider: candidate.attribution, timingPrecision: hasNativeWords ? "word" : "line",
      primaryLanguage: candidate.language, hasTranslations: lines.some(line => Boolean(line.translation)),
    },
  };
}

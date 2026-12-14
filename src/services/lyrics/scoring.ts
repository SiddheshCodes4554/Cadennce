import type { Candidate, LyricsQuery, ScoredCandidate, SyncQuality } from "./contracts";
import { normalizeLyrics } from "./formats";

const fold = (value = "") => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
const versionPattern = /\b(live|acoustic|remix|remaster(?:ed)?|instrumental|karaoke|demo|radio edit|sped up|slowed|cover|mono|stereo)\b/i;

function titleParts(value: string) {
  const qualifier = [...value.matchAll(/\(([^)]+)\)|\[([^\]]+)\]|\s[-–—]\s(.+)$/g)]
    .map(match => match[1] ?? match[2] ?? match[3]).filter(part => versionPattern.test(part)).join(" ");
  const title = value.replace(/\(([^)]+)\)|\[([^\]]+)\]|\s[-–—]\s(.+)$/g,
    (whole, parens, brackets, suffix) => versionPattern.test(parens ?? brackets ?? suffix) ? "" : whole);
  return { title: fold(title.replace(/\s[([]?(?:feat\.?|ft\.?|featuring)\s.+$/i, "")), version: fold(qualifier) };
}

const timingScores: Record<SyncQuality, number> = { syllable: 22, word: 18, line: 12, estimated: 5, plain: 0 };
const artists = (value: string) => value.split(/\s+(?:feat\.?|ft\.?|featuring)\s+|[,;]|\s+&\s+/i).map(fold).filter(Boolean);
const isrc = (value?: string) => (value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

export function scoreCandidate(candidate: Candidate, query: LyricsQuery): ScoredCandidate {
  const { content, ...metadata } = candidate;
  const breakdown: Record<string, number> = {};
  const reject = (reason: string): ScoredCandidate => ({ metadata, score: 0, lines: 0, breakdown, reason });
  const target = titleParts(query.title);
  const source = titleParts(candidate.title);
  const sameIsrc = isrc(query.isrc) !== "" && isrc(query.isrc) === isrc(candidate.isrc);
  if (isrc(query.isrc) && isrc(candidate.isrc) && !sameIsrc) return reject("Different ISRC");
  if (!target.title || target.title !== source.title) return reject("Different song title");
  if (!sameIsrc && target.version !== source.version) return reject("Different recording version");
  if (fold(query.artist) !== fold(candidate.artist) && !artists(query.artist).some(name => artists(candidate.artist).includes(name))) {
    return reject("Artist credit does not match");
  }
  const delta = candidate.durationMs && query.durationMs ? Math.abs(candidate.durationMs - query.durationMs) : undefined;
  if (delta !== undefined && delta > (sameIsrc ? 12_000 : 7_000)) return reject("Recording duration differs");
  if (query.language && candidate.language && query.language.split("-")[0] !== candidate.language.split("-")[0]) return reject("Different lyric language");
  if (content.length > 512_000) return reject("Lyrics exceed the parser limit");
  try {
    const { timeline, quality } = normalizeLyrics(candidate, query);
    const vocalLines = timeline.lines.filter(line => !line.isInstrumental && !line.background);
    if (!vocalLines.length) return reject("No usable lyric lines");
    const lastStart = vocalLines.at(-1)?.startTime ?? 0;
    if (query.durationMs && quality !== "estimated" && lastStart > query.durationMs + 4000) return reject("Lyrics run beyond the recording");
    if (candidate.requestMatched && (quality === "estimated" || vocalLines.length < 2)) return reject("Unverified recording and insufficient timed lyrics");
    const coverage = query.durationMs && quality !== "estimated" ? Math.min(1, lastStart / query.durationMs) : undefined;
    // Reward actual coverage, not a provider claiming word timing on a single line.
    const timedLines = vocalLines.filter(line => line.words.some(word => !word.isEstimated));
    Object.assign(breakdown, {
      wordCoverage: 14 * timedLines.length / vocalLines.length,
      title: 38, artist: fold(query.artist) === fold(candidate.artist) ? 26 : 16,
      album: query.album && fold(query.album) === fold(candidate.album) ? 12 : 0,
      duration: delta === undefined ? 0 : Math.max(0, 15 - delta / 500),
      isrc: sameIsrc ? 32 : 0, timing: timingScores[quality],
      completeness: Math.min(8, vocalLines.length / 4) + (coverage ?? 0) * 4,
      provider: candidate.requestMatched ? -25 : candidate.provider === "lrclib" ? 3 : 1,
    });
    return { metadata, quality, timeline, lines: vocalLines.length, coverage, breakdown, score: Object.values(breakdown).reduce((a, b) => a + b, 0) };
  } catch {
    return reject("Unsupported or malformed timing data");
  }
}

export function rankCandidates(candidates: Candidate[], query: LyricsQuery): ScoredCandidate[] {
  const seen = new Set<string>();
  const scored = candidates.map(candidate => scoreCandidate(candidate, query));
  // A request-only result can earn back its metadata penalty by matching
  // independent lyric text at multiple points in the same recording.
  const confirmed = scored.filter(item => item.timeline && !item.metadata.requestMatched && item.quality === "line");
  const normalize = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]/gu, "");
  for (const item of scored) {
    if (!item.timeline || !item.metadata.requestMatched || !["word", "syllable"].includes(item.quality ?? "")) continue;
    const cues = item.timeline.lines.filter(line => !line.background && !line.isInstrumental);
    if (cues.length < 3) continue;
    const matches = confirmed.some(other => {
      const lines = other.timeline!.lines.filter(line => !line.background && !line.isInstrumental);
      let i = 0, count = 0;
      for (const cue of cues) {
        while (i < lines.length && lines[i].startTime < cue.startTime - 1500) i++;
        const text = normalize(cue.text);
        for (let j=i; text && j<lines.length && lines[j].startTime<=cue.startTime+1500; j++) {
          if (normalize(lines[j].text) === text) { count++; i=j+1; break; }
        }
      }
      return count >= 3 && count >= Math.max(lines.length, cues.length)*.7;
    });
    if (matches) {
      item.breakdown.corroboration = 25;
      item.score += 25;
    }
  }
  return scored
    .sort((a, b) => b.score - a.score || a.metadata.provider.localeCompare(b.metadata.provider))
    .map(candidate => {
      if (!candidate.timeline) return candidate;
      const key = candidate.quality + "|" + JSON.stringify(candidate.timeline.lines.map(line =>
        [line.text.normalize("NFC").trim(), line.startTime, line.endTime, line.translation?.text, line.romanization,
          candidate.quality === "word" || candidate.quality === "syllable" ? line.words.map(word => [word.startTime, word.endTime]) : null]));
      if (seen.has(key)) return { ...candidate, reason: "Duplicate lyric text and timing" };
      seen.add(key);
      return candidate;
    });
}

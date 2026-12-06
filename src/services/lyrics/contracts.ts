import type { LyricsTimeline, TrackMetadata } from "@/types";

export type LyricsQuery = Pick<TrackMetadata, "id" | "title" | "artist" | "album" | "durationMs"> & {
  isrc?: string;
  language?: string;
};

export type LyricsFormat = "plain" | "lrc" | "ttml" | "qrc" | "lyricsfile";
export type SyncQuality = "syllable" | "word" | "line" | "estimated" | "plain";

export interface Candidate {
  provider: string;
  attribution: string;
  providerTrackId?: string;
  title: string;
  artist: string;
  album?: string;
  durationMs?: number;
  isrc?: string;
  language?: string;
  format: LyricsFormat;
  content: string;
  requestMatched?: boolean;
  nativeSyllables?: boolean;
  retrievedAt: number;
}

export interface LyricsProvider {
  id: string;
  search(query: LyricsQuery, signal: AbortSignal, request: JsonRequest): Promise<Candidate[]>;
}

export type JsonRequest = (url: string, signal: AbortSignal, clientIdentification?: boolean) => Promise<unknown>;

export interface ScoredCandidate {
  metadata: Omit<Candidate, "content">;
  quality?: SyncQuality;
  breakdown: Record<string, number>;
  score: number;
  lines: number;
  coverage?: number;
  reason?: string;
  timeline?: LyricsTimeline;
}

export const SYNC_LABEL: Record<SyncQuality, string> = {
  syllable: "Native syllable sync",
  word: "Native word sync",
  line: "Native line sync",
  estimated: "Estimated timing",
  plain: "Plain lyrics",
};

import { create } from "zustand";
import type { TrackMetadata } from "@/types";

export interface HistoryEntry {
  id: string;
  title: string;
  artist: string;
  album: string;
  sourceLabel: string;
  playedAt: number;
}

export interface SavedLyricMoment {
  id: string;
  trackId: string;
  trackTitle: string;
  artist: string;
  text: string;
  timestampMs: number;
  savedAt: number;
}

const HISTORY_KEY = "cadennce:history";
const FAVS_KEY = "cadennce:favorites";
const MOMENTS_KEY = "cadennce:moments";

function loadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function saveJson<T>(key: string, value: T): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors
  }
}

interface LibraryState {
  history: HistoryEntry[];
  favoriteIds: string[];
  savedMoments: SavedLyricMoment[];
  recordPlayed: (track: TrackMetadata) => void;
  toggleFavorite: (trackId: string) => void;
  saveLyricMoment: (track: TrackMetadata, text: string, timestampMs: number) => void;
  removeMoment: (id: string) => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  history: loadJson<HistoryEntry[]>(HISTORY_KEY, []),
  favoriteIds: loadJson<string[]>(FAVS_KEY, []),
  savedMoments: loadJson<SavedLyricMoment[]>(MOMENTS_KEY, []),

  recordPlayed: (track) => {
    const existing = get().history;
    if (existing[0]?.id === track.id) return;
    const next: HistoryEntry[] = [
      {
        id: track.id,
        title: track.title,
        artist: track.artist,
        album: track.album,
        sourceLabel: track.sourceLabel,
        playedAt: Date.now(),
      },
      ...existing.filter((h) => h.id !== track.id),
    ].slice(0, 12);
    saveJson(HISTORY_KEY, next);
    set({ history: next });
  },

  toggleFavorite: (trackId) => {
    const cur = get().favoriteIds;
    const next = cur.includes(trackId)
      ? cur.filter((id) => id !== trackId)
      : [trackId, ...cur];
    saveJson(FAVS_KEY, next);
    set({ favoriteIds: next });
  },

  saveLyricMoment: (track, text, timestampMs) => {
    const clean = text.trim();
    if (!clean) return;
    const entry: SavedLyricMoment = {
      id: `${track.id}-${Math.round(timestampMs)}-${Date.now()}`,
      trackId: track.id,
      trackTitle: track.title,
      artist: track.artist,
      text: clean,
      timestampMs,
      savedAt: Date.now(),
    };
    const next = [entry, ...get().savedMoments].slice(0, 20);
    saveJson(MOMENTS_KEY, next);
    set({ savedMoments: next });
  },

  removeMoment: (id) => {
    const next = get().savedMoments.filter((m) => m.id !== id);
    saveJson(MOMENTS_KEY, next);
    set({ savedMoments: next });
  },
}));

import { create } from "zustand";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import type { LyricsDocument, PlaybackStatus, TrackMetadata } from "@/types";

interface PlayerState {
  trackIndex: number;
  track: TrackMetadata;
  lyrics: LyricsDocument;
  status: PlaybackStatus;
  positionMs: number;
  playbackSpeed: number;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (positionMs: number) => void;
  advanceBy: (deltaMs: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectSampleTrack: (index: number) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  trackIndex: 0,
  track: SAMPLE_TRACKS[0].track,
  lyrics: SAMPLE_TRACKS[0].lyrics,
  status: "playing",
  positionMs: 4300,
  playbackSpeed: 1,

  play: () => set({ status: "playing" }),
  pause: () => set({ status: "paused" }),
  togglePlay: () =>
    set((state) => ({
      status: state.status === "playing" ? "paused" : "playing",
    })),

  seek: (positionMs) => {
    const duration = get().track.durationMs;
    const clamped = Math.max(0, Math.min(positionMs, duration));
    set({ positionMs: clamped });
  },

  advanceBy: (deltaMs) => {
    const { status, positionMs, track, playbackSpeed } = get();
    if (status !== "playing") return;
    const next = positionMs + deltaMs * playbackSpeed;
    if (next >= track.durationMs) {
      // Loop smoothly in sample simulator mode
      set({ positionMs: 0 });
    } else {
      set({ positionMs: next });
    }
  },

  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),

  nextTrack: () => {
    const nextIndex = (get().trackIndex + 1) % SAMPLE_TRACKS.length;
    set({
      trackIndex: nextIndex,
      track: SAMPLE_TRACKS[nextIndex].track,
      lyrics: SAMPLE_TRACKS[nextIndex].lyrics,
      positionMs: 0,
      status: "playing",
    });
  },

  prevTrack: () => {
    const prevIndex =
      (get().trackIndex - 1 + SAMPLE_TRACKS.length) % SAMPLE_TRACKS.length;
    set({
      trackIndex: prevIndex,
      track: SAMPLE_TRACKS[prevIndex].track,
      lyrics: SAMPLE_TRACKS[prevIndex].lyrics,
      positionMs: 0,
      status: "playing",
    });
  },

  selectSampleTrack: (index) => {
    const safe = Math.max(0, Math.min(index, SAMPLE_TRACKS.length - 1));
    set({
      trackIndex: safe,
      track: SAMPLE_TRACKS[safe].track,
      lyrics: SAMPLE_TRACKS[safe].lyrics,
      positionMs: 0,
      status: "playing",
    });
  },
}));

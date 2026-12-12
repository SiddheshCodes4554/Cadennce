import { isLinuxDesktop } from "@/services/linuxDesktop";
import { create } from "zustand";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { DevelopmentSampleProvider } from "@/services/music/sampleProvider";
import { WindowsGsmtcProvider } from "@/services/music/windowsProvider";
import type { PlaybackSnapshot, Unsubscribe } from "@/services/music/provider";
import { searchLyrics } from "@/services/lyrics/search";
import { translateLyricsToEnglish } from "@/services/lyrics/englishTranslation";
import { useLibraryStore } from "@/stores/libraryStore";
import type {
  ConnectionStatus,
  LanguageDisplayMode,
  LyricsStatus,
  LyricsTimeline,
  MusicProviderMode,
  MusicSession,
  PlaybackStatus,
  SupportedControls,
  TrackMetadata,
} from "@/types";

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

/**
 * Drift correction between local interpolated clock and authoritative GSMTC position.
 * - Large delta (> 260ms): snap immediately (seek / buffering / track change).
 * - Moderate delta (25..260ms): blend smoothly without visible jump.
 * - Tiny delta (<= 25ms): preserve smooth local interpolation.
 */
export function computeReconciledPosition(
  interpolatedMs: number,
  incomingMs: number
): number {
  const diff = incomingMs - interpolatedMs;
  const abs = Math.abs(diff);
  if (abs > 260) return incomingMs;
  if (abs > 25) return Math.round(interpolatedMs + diff * 0.25);
  return interpolatedMs;
}

const sampleProvider = new DevelopmentSampleProvider();
const windowsProvider = new WindowsGsmtcProvider();

let activeUnsubscribe: Unsubscribe | null = null;

interface PlayerState {
  providerMode: MusicProviderMode;
  connectionStatus: ConnectionStatus;
  connectionReason?: string;
  preferredAppId: string | null;
  sessions: MusicSession[];
  controls: SupportedControls;

  trackIndex: number;
  sampleOrder: number[];
  moveSample: (from:number, to:number) => void;
  track: TrackMetadata;
  lyrics: LyricsTimeline | null;
  lyricsStatus: LyricsStatus;
  lyricsError?: string;
  englishLyrics: LyricsTimeline | null;
  englishLyricsStatus: "idle" | "loading" | "visible" | "hidden" | "unavailable" | "error";
  toggleEnglishLyrics: () => void;

  status: PlaybackStatus;
  positionMs: number;
  anchorPositionMs: number;
  anchorPerfMs: number;
  playbackSpeed: number;

  initProvider: () => void;
  setProviderMode: (mode: MusicProviderMode) => void;
  setPreferredAppId: (appId: string | null) => Promise<void>;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (positionMs: number) => void;
  tickClock: (nowPerfMs: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectSampleTrack: (index: number) => void;
}

export const selectDisplayedLyrics = (state: PlayerState) =>
  state.englishLyricsStatus === "visible" ? state.englishLyrics : state.lyrics;

export const selectEnglishDisplayMode = (state: PlayerState): LanguageDisplayMode | undefined =>
  state.englishLyricsStatus === "visible" ? "bilingual" : state.englishLyricsStatus === "hidden" ? "original" : undefined;

const EMPTY_CONTROLS: SupportedControls = {
  play: false,
  pause: false,
  next: false,
  previous: false,
  seek: false,
};

const nowPerf = () =>
  typeof performance !== "undefined" ? performance.now() : Date.now();

export const usePlayerStore = create<PlayerState>((set, get) => {
  let lyricsRequest: AbortController | undefined;
  let translationRequest: AbortController | undefined;
  const resetTranslation = () => {
    translationRequest?.abort();
    set({ englishLyrics: null, englishLyricsStatus: "idle" });
  };
  const handleSnapshot = (snap: PlaybackSnapshot) => {
    const prev = get();
    const incomingTrack = snap.track;
    const trackChanged = incomingTrack?.id !== prev.track?.id;
    const perfNow = nowPerf();

    if (prev.providerMode === "simulator") {
      const entry = sampleProvider.getCurrentEntry();
      if (entry.lyrics !== prev.lyrics) resetTranslation();
      useLibraryStore.getState().recordPlayed(entry.track);
      set({
        connectionStatus: snap.connectionStatus,
        connectionReason: snap.connectionReason,
        sessions: snap.sessions,
        controls: snap.controls,
        trackIndex: SAMPLE_TRACKS.indexOf(entry),
        track: entry.track,
        lyrics: entry.lyrics,
        lyricsStatus: "ready",
        lyricsError: undefined,
        status: snap.status,
        positionMs: snap.positionMs,
        anchorPositionMs: snap.positionMs,
        anchorPerfMs: perfNow,
      });
      return;
    }

    if (!incomingTrack) {
      lyricsRequest?.abort();
      if (prev.lyrics) resetTranslation();
      set({
        connectionStatus: snap.connectionStatus,
        connectionReason: snap.connectionReason,
        sessions: snap.sessions,
        controls: snap.controls,
        status: snap.status,
        positionMs: 0,
        anchorPositionMs: 0,
        anchorPerfMs: perfNow,
        lyrics: null,
        lyricsStatus: "idle",
        lyricsError: undefined,
      });
      return;
    }

    const reconciledPos =
      trackChanged || snap.status !== "playing" || prev.status !== "playing"
        ? snap.positionMs
        : computeReconciledPosition(prev.positionMs, snap.positionMs);

    set({
      connectionStatus: snap.connectionStatus,
      connectionReason: snap.connectionReason,
      sessions: snap.sessions,
      controls: snap.controls,
      track: incomingTrack,
      status: snap.status,
      positionMs: reconciledPos,
      anchorPositionMs: reconciledPos,
      anchorPerfMs: perfNow,
    });

    const identityChanged = trackChanged
      || incomingTrack.title !== prev.track.title
      || incomingTrack.artist !== prev.track.artist
      || incomingTrack.album !== prev.track.album
      || incomingTrack.durationMs !== prev.track.durationMs;
    if (identityChanged || prev.lyricsStatus === "idle") {
      useLibraryStore.getState().recordPlayed(incomingTrack);
      lyricsRequest?.abort();
      const request = new AbortController();
      lyricsRequest = request;
      resetTranslation();
      set({ lyricsStatus: "loading", lyricsError: undefined, lyrics: null });
      void searchLyrics(incomingTrack, { signal: request.signal }).then((res) => {
        if (request.signal.aborted || get().providerMode !== "windows") {
          return;
        }
        set({
          lyricsStatus: res.status,
          lyrics: res.timeline,
          lyricsError: res.errorMessage,
        });
      }).catch(() => {
        if (!request.signal.aborted) {
          set({ lyricsStatus: "error", lyrics: null, lyricsError: "Lyrics lookup failed." });
        }
      });
    }
  };

  const attachProvider = (mode: MusicProviderMode) => {
    lyricsRequest?.abort();
    resetTranslation();
    if (mode === "windows") set({ lyricsStatus: "idle", lyrics: null });
    activeUnsubscribe?.();
    activeUnsubscribe = null;
    const provider = mode === "windows" ? windowsProvider : sampleProvider;
    activeUnsubscribe = provider.subscribe(handleSnapshot);
  };

  const initialMode: MusicProviderMode = isLinuxDesktop || isTauriRuntime()
    ? "windows"
    : "simulator";

  return {
    providerMode: initialMode,
    connectionStatus: "connected",
    preferredAppId: null,
    sessions: [],
    controls: EMPTY_CONTROLS,

    trackIndex: 0,
    sampleOrder: SAMPLE_TRACKS.map((_, i) => i),
    moveSample: (from, to) => set({sampleOrder: sampleProvider.move(from,to)}),
    track: SAMPLE_TRACKS[0].track,
    lyrics: SAMPLE_TRACKS[0].lyrics,
    lyricsStatus: "ready",
    englishLyrics: null,
    englishLyricsStatus: "idle",

    toggleEnglishLyrics: () => {
      const { lyrics, englishLyrics, englishLyricsStatus } = get();
      if (!lyrics || englishLyricsStatus === "loading") return;
      if (englishLyricsStatus === "visible") {
        set({ englishLyricsStatus: "hidden" });
        return;
      }
      if (englishLyrics) {
        set({ englishLyricsStatus: "visible" });
        return;
      }
      const request = new AbortController();
      translationRequest = request;
      set({ englishLyricsStatus: "loading" });
      void translateLyricsToEnglish(lyrics, request.signal).then(timeline => {
        if (request.signal.aborted || get().lyrics !== lyrics) return;
        set({ englishLyrics: timeline, englishLyricsStatus: timeline ? "visible" : "unavailable" });
      }).catch(() => {
        if (!request.signal.aborted && get().lyrics === lyrics) {
          request.abort();
          set({ englishLyricsStatus: "error" });
        }
      });
    },

    status: "playing",
    positionMs: 1800,
    anchorPositionMs: 1800,
    anchorPerfMs: nowPerf(),
    playbackSpeed: 1,

    initProvider: () => {
      attachProvider(get().providerMode);
    },

    setProviderMode: (mode) => {
      set({ providerMode: mode, playbackSpeed: 1 });
      attachProvider(mode);
    },

    setPreferredAppId: async (appId) => {
      set({ preferredAppId: appId });
      await windowsProvider.setPreferredApp(appId);
    },

    play: () => {
      const p =
        get().providerMode === "windows" ? windowsProvider : sampleProvider;
      set({ anchorPositionMs: get().positionMs, anchorPerfMs: nowPerf() });
      void p.play();
    },

    pause: () => {
      const p =
        get().providerMode === "windows" ? windowsProvider : sampleProvider;
      set({ anchorPositionMs: get().positionMs, anchorPerfMs: nowPerf() });
      void p.pause();
    },

    togglePlay: () => {
      const { status, play, pause } = get();
      if (status === "playing") pause();
      else play();
    },

    seek: (positionMs) => {
      const duration = get().track.durationMs;
      const clamped = Math.max(
        0,
        Math.min(positionMs, duration || positionMs)
      );
      set({
        positionMs: clamped,
        anchorPositionMs: clamped,
        anchorPerfMs: nowPerf(),
      });
      if (get().providerMode === "simulator") {
        void sampleProvider.seek(clamped);
      } else {
        void windowsProvider.seek(clamped);
      }
    },

    tickClock: (nowPerfMs) => {
      const {
        status,
        anchorPositionMs,
        anchorPerfMs,
        track,
        playbackSpeed,
        providerMode,
      } = get();
      if (status !== "playing") return;

      const elapsed = Math.max(0, nowPerfMs - anchorPerfMs);
      const next = anchorPositionMs + elapsed * playbackSpeed;

      if (
        providerMode === "simulator" &&
        track.durationMs > 0 &&
        next >= track.durationMs
      ) {
        void sampleProvider.seek(0);
      } else {
        const capped =
          track.durationMs > 0 ? Math.min(next, track.durationMs) : next;
        set({ positionMs: capped });
        if (providerMode === "simulator") {
          (sampleProvider as unknown as { positionMs: number }).positionMs =
            capped;
        }
      }
    },

    setPlaybackSpeed: (playbackSpeed) => {
      set({
        playbackSpeed,
        anchorPositionMs: get().positionMs,
        anchorPerfMs: nowPerf(),
      });
    },

    nextTrack: () => {
      const p =
        get().providerMode === "windows" ? windowsProvider : sampleProvider;
      void p.next();
    },

    prevTrack: () => {
      const p =
        get().providerMode === "windows" ? windowsProvider : sampleProvider;
      void p.previous();
    },

    selectSampleTrack: (index) => {
      if (get().providerMode !== "simulator") {
        set({ providerMode: "simulator" });
        attachProvider("simulator");
      }
      set({ trackIndex: index });
      sampleProvider.selectTrack(index);
    },
  };
});

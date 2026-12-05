import { create } from "zustand";
import { SAMPLE_TRACKS } from "@/services/music/sampleData";
import { DevelopmentSampleProvider } from "@/services/music/sampleProvider";
import { WindowsGsmtcProvider } from "@/services/music/windowsProvider";
import type { PlaybackSnapshot, Unsubscribe } from "@/services/music/provider";
import { fetchLyricsForTrack } from "@/services/lyrics/lrclibProvider";
import type {
  ConnectionStatus,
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

const sampleProvider = new DevelopmentSampleProvider();
const windowsProvider = new WindowsGsmtcProvider();

let activeUnsubscribe: Unsubscribe | null = null;
let lyricsRequestToken = 0;

interface PlayerState {
  providerMode: MusicProviderMode;
  connectionStatus: ConnectionStatus;
  connectionReason?: string;
  preferredAppId: string | null;
  sessions: MusicSession[];
  controls: SupportedControls;

  trackIndex: number;
  track: TrackMetadata;
  lyrics: LyricsTimeline | null;
  lyricsStatus: LyricsStatus;
  lyricsError?: string;

  status: PlaybackStatus;
  positionMs: number;
  playbackSpeed: number;

  initProvider: () => void;
  setProviderMode: (mode: MusicProviderMode) => void;
  setPreferredAppId: (appId: string | null) => Promise<void>;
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

const EMPTY_CONTROLS: SupportedControls = {
  play: false,
  pause: false,
  next: false,
  previous: false,
  seek: false,
};

export const usePlayerStore = create<PlayerState>((set, get) => {
  const handleSnapshot = (snap: PlaybackSnapshot) => {
    const prev = get();
    const incomingTrack = snap.track;
    const trackChanged = incomingTrack?.id !== prev.track?.id;

    if (prev.providerMode === "simulator") {
      const entry = sampleProvider.getCurrentEntry();
      set({
        connectionStatus: snap.connectionStatus,
        connectionReason: snap.connectionReason,
        sessions: snap.sessions,
        controls: snap.controls,
        track: entry.track,
        lyrics: entry.lyrics,
        lyricsStatus: "ready",
        lyricsError: undefined,
        status: snap.status,
        positionMs: snap.positionMs,
      });
      return;
    }

    // Windows GSMTC mode: never mix sample metadata with real data
    if (!incomingTrack) {
      set({
        connectionStatus: snap.connectionStatus,
        connectionReason: snap.connectionReason,
        sessions: snap.sessions,
        controls: snap.controls,
        status: snap.status,
        positionMs: 0,
        lyrics: null,
        lyricsStatus: "idle",
      });
      return;
    }

    set({
      connectionStatus: snap.connectionStatus,
      connectionReason: snap.connectionReason,
      sessions: snap.sessions,
      controls: snap.controls,
      track: incomingTrack,
      status: snap.status,
      positionMs: snap.positionMs,
    });

    if (trackChanged) {
      const token = ++lyricsRequestToken;
      set({ lyricsStatus: "loading", lyricsError: undefined, lyrics: null });
      void fetchLyricsForTrack(incomingTrack).then((res) => {
        if (token !== lyricsRequestToken || get().providerMode !== "windows") {
          return;
        }
        set({
          lyricsStatus: res.status,
          lyrics: res.timeline,
          lyricsError: res.errorMessage,
        });
      });
    }
  };

  const attachProvider = (mode: MusicProviderMode) => {
    activeUnsubscribe?.();
    activeUnsubscribe = null;
    const provider = mode === "windows" ? windowsProvider : sampleProvider;
    activeUnsubscribe = provider.subscribe(handleSnapshot);
  };

  const initialMode: MusicProviderMode = isTauriRuntime()
    ? "windows"
    : "simulator";

  return {
    providerMode: initialMode,
    connectionStatus: "connected",
    preferredAppId: null,
    sessions: [],
    controls: EMPTY_CONTROLS,

    trackIndex: 0,
    track: SAMPLE_TRACKS[0].track,
    lyrics: SAMPLE_TRACKS[0].lyrics,
    lyricsStatus: "ready",

    status: "playing",
    positionMs: 1800,
    playbackSpeed: 1,

    initProvider: () => {
      attachProvider(get().providerMode);
    },

    setProviderMode: (mode) => {
      set({ providerMode: mode });
      attachProvider(mode);
    },

    setPreferredAppId: async (appId) => {
      set({ preferredAppId: appId });
      await windowsProvider.setPreferredApp(appId);
    },

    play: () => {
      const p =
        get().providerMode === "windows" ? windowsProvider : sampleProvider;
      void p.play();
    },

    pause: () => {
      const p =
        get().providerMode === "windows" ? windowsProvider : sampleProvider;
      void p.pause();
    },

    togglePlay: () => {
      const { status, play, pause } = get();
      if (status === "playing") pause();
      else play();
    },

    seek: (positionMs) => {
      const duration = get().track.durationMs;
      const clamped = Math.max(0, Math.min(positionMs, duration || positionMs));
      set({ positionMs: clamped });
      if (get().providerMode === "simulator") {
        void sampleProvider.seek(clamped);
      } else {
        void windowsProvider.seek(clamped);
      }
    },

    advanceBy: (deltaMs) => {
      const { status, positionMs, track, playbackSpeed, providerMode } = get();
      if (status !== "playing") return;
      const next = positionMs + deltaMs * playbackSpeed;
      if (providerMode === "simulator" && track.durationMs > 0 && next >= track.durationMs) {
        void sampleProvider.seek(0);
      } else {
        const capped =
          track.durationMs > 0 ? Math.min(next, track.durationMs) : next;
        set({ positionMs: capped });
        if (providerMode === "simulator") {
          // Keep simulator internal position synced without re-emitting
          (sampleProvider as unknown as { positionMs: number }).positionMs = capped;
        }
      }
    },

    setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),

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

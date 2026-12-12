import { isLinuxDesktop, linuxRequest } from "@/services/linuxDesktop";
import type {
  MusicProvider,
  MusicEventCallback,
  PlaybackSnapshot,
  Unsubscribe,
} from "@/services/music/provider";
import type { MusicSession, PlaybackStatus, TrackMetadata } from "@/types";

export interface RawGsmtcSnapshot {
  connected: boolean;
  appId: string | null;
  sourceApp: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  artworkDataUrl: string | null;
  status: "playing" | "paused" | "stopped" | "unknown";
  positionMs: number;
  durationMs: number;
  controls: {
    play: boolean;
    pause: boolean;
    next: boolean;
    previous: boolean;
    seek: boolean;
  };
  sessions: {
    appId: string;
    displayName: string;
    status: "playing" | "paused" | "stopped" | "unknown";
    isActive: boolean;
  }[];
}

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

function mapStatus(raw: RawGsmtcSnapshot["status"]): PlaybackStatus {
  if (raw === "playing" || raw === "paused" || raw === "stopped") return raw;
  return "stopped";
}

/**
 * Pure mapper from Rust GSMTC snapshot to Cadennce's frontend PlaybackSnapshot.
 * Exported for unit testing.
 */
export function mapGsmtcSnapshot(raw: RawGsmtcSnapshot): PlaybackSnapshot {
  const sessions: MusicSession[] = raw.sessions.map((s) => ({
    appId: s.appId,
    displayName: s.displayName,
    status: mapStatus(s.status),
    isActive: s.isActive,
  }));

  if (!raw.connected || !raw.title) {
    return {
      connectionStatus: "no-session",
      connectionReason:
        isLinuxDesktop ? "Start playback in an MPRIS player such as Spotify, VLC or a browser." :
        "No active Windows media session detected. Start playing music in Spotify, Apple Music, or a browser.",
      track: null,
      status: "stopped",
      positionMs: 0,
      durationMs: 0,
      controls: raw.controls,
      sessions,
    };
  }

  const artist = raw.artist || "Unknown Artist";
  const album = raw.album || "";
  const id = `${raw.appId ?? "gsmtc"}:${raw.title}:${artist}`.toLowerCase();

  const track: TrackMetadata = {
    id,
    title: raw.title,
    artist,
    album,
    year: "",
    durationMs: raw.durationMs,
    artworkDataUrl: raw.artworkDataUrl ?? undefined,
    artworkGradient:
      "linear-gradient(135deg, #27272a 0%, #18181b 55%, #09090b 100%)",
    accentColor: "#f59e0b",
    secondaryColor: "#818cf8",
    sourceLabel: raw.sourceApp ?? "Windows Media",
    appId: raw.appId ?? undefined,
    isSampleData: false,
  };

  return {
    connectionStatus: "connected",
    track,
    status: mapStatus(raw.status),
    positionMs: raw.positionMs,
    durationMs: raw.durationMs,
    controls: raw.controls,
    sessions,
  };
}

export class WindowsGsmtcProvider implements MusicProvider {
  private preferred: string | null = null;
  readonly id = "windows-gsmtc";
  readonly name = "Windows Media (GSMTC)";

  private unavailableSnapshot(): PlaybackSnapshot {
    return {
      connectionStatus: "unavailable",
      connectionReason:
        "Windows GSMTC requires the native Tauri desktop runtime (npm run tauri dev).",
      track: null,
      status: "stopped",
      positionMs: 0,
      durationMs: 0,
      controls: { play: false, pause: false, next: false, previous: false, seek: false },
      sessions: [],
    };
  }

  async getPlaybackState(): Promise<PlaybackSnapshot> {
    if (isLinuxDesktop) {
      const raw = await linuxRequest<RawGsmtcSnapshot>("snapshot", { preferred: this.preferred });
      return mapGsmtcSnapshot(raw);
    }
    if (!isTauriRuntime()) return this.unavailableSnapshot();
    const { invoke } = await import("@tauri-apps/api/core");
    const raw = await invoke<RawGsmtcSnapshot>("gsmtc_get_snapshot");
    return mapGsmtcSnapshot(raw);
  }

  async getSessions(): Promise<MusicSession[]> {
    const snap = await this.getPlaybackState();
    return snap.sessions;
  }

  async getCurrentTrack(): Promise<TrackMetadata | null> {
    const snap = await this.getPlaybackState();
    return snap.track;
  }

  private async control(action: string, positionMs?: number): Promise<void> {
    if (isLinuxDesktop) return linuxRequest<void>("control", { action, positionMs });
    if (!isTauriRuntime()) return;
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("gsmtc_control", { action, positionMs: positionMs ?? null });
  }

  play(): Promise<void> {
    return this.control("play");
  }
  pause(): Promise<void> {
    return this.control("pause");
  }
  next(): Promise<void> {
    return this.control("next");
  }
  previous(): Promise<void> {
    return this.control("previous");
  }
  seek(positionMs: number): Promise<void> {
    return this.control("seek", Math.round(positionMs));
  }

  async setPreferredApp(appId: string | null): Promise<void> {
    if (isLinuxDesktop) { this.preferred = appId; return; }
    if (!isTauriRuntime()) return;
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("gsmtc_set_preferred_app", { appId });
  }

  subscribe(callback: MusicEventCallback): Unsubscribe {
    if (isLinuxDesktop) {
      let stopped = false;
      let timer: ReturnType<typeof setTimeout>;
      const poll = async () => {
        const snapshot = await this.getPlaybackState().catch(() => ({
          ...this.unavailableSnapshot(), connectionReason: "Unable to reach the Linux media session bus.",
        }));
        if (stopped) return;
        callback(snapshot);
        timer = setTimeout(poll, snapshot.status === "playing" ? 500 : 900);
      };
      void poll();
      return () => { stopped = true; clearTimeout(timer); };
    }
    if (!isTauriRuntime()) {
      callback(this.unavailableSnapshot());
      return () => {};
    }

    let unlistenFn: (() => void) | null = null;
    let disposed = false;

    void this.getPlaybackState().then((snap) => {
      if (!disposed) callback(snap);
    });

    void import("@tauri-apps/api/event").then(async ({ listen }) => {
      if (disposed) return;
      const unlisten = await listen<RawGsmtcSnapshot>(
        "cadennce://media-session-updated",
        (event) => {
          if (!disposed) callback(mapGsmtcSnapshot(event.payload));
        }
      );
      if (disposed) {
        unlisten();
      } else {
        unlistenFn = unlisten;
      }
    });

    return () => {
      disposed = true;
      unlistenFn?.();
    };
  }
}

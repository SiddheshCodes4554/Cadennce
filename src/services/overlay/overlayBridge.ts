import type {
  AnimationConfig,
  ConnectionStatus,
  LanguageDisplayMode,
  LyricsTimeline,
  MonitorInfo,
  OverlayConfig,
  PlaybackStatus,
  ShortcutConfig,
  TrackMetadata,
} from "@/types";

export interface OverlaySyncPayload {
  connectionStatus: ConnectionStatus;
  track: TrackMetadata;
  lyrics: LyricsTimeline | null;
  languageMode?: LanguageDisplayMode;
  status: PlaybackStatus;
  positionMs: number;
  playbackSpeed: number;
  animationConfig: AnimationConfig;
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

export async function fetchOverlayConfig(): Promise<OverlayConfig | null> {
  if (!isTauriRuntime()) return null;
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<OverlayConfig>("overlay_get_config");
}

export async function pushOverlayConfig(
  config: OverlayConfig
): Promise<OverlayConfig | null> {
  if (!isTauriRuntime()) return null;
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<OverlayConfig>("overlay_set_config", { config });
}

export async function fetchMonitors(): Promise<MonitorInfo[]> {
  if (!isTauriRuntime()) {
    return [
      {
        id: "primary",
        name: "Display 1 (Preview)",
        width: 2560,
        height: 1440,
        x: 0,
        y: 0,
        scaleFactor: 1,
        isPrimary: true,
      },
    ];
  }
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<MonitorInfo[]>("overlay_list_monitors");
}

export async function toggleOverlayClickThrough(): Promise<void> {
  if (!isTauriRuntime()) return;
  const { invoke } = await import("@tauri-apps/api/core");
  await invoke("overlay_toggle_click_through");
}

export async function toggleOverlayVisibility(): Promise<void> {
  if (!isTauriRuntime()) return;
  const { invoke } = await import("@tauri-apps/api/core");
  await invoke("overlay_toggle_visibility");
}

export async function fetchShortcutConfig(): Promise<ShortcutConfig> {
  if (!isTauriRuntime()) {
    return {
      toggleOverlay: "Ctrl+Shift+L",
      toggleClickThrough: "Ctrl+Shift+K",
      nextStyle: "Ctrl+Shift+Right",
      toggleControls: "Ctrl+Shift+O",
    };
  }
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<ShortcutConfig>("shortcuts_get_config");
}

export async function emitOverlaySyncState(
  payload: OverlaySyncPayload
): Promise<void> {
  if (!isTauriRuntime()) return;
  const { emit } = await import("@tauri-apps/api/event");
  await emit("cadennce://sync-state", payload);
}

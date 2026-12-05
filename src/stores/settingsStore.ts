import { create } from "zustand";
import {
  fetchOverlayConfig,
  pushOverlayConfig,
} from "@/services/overlay/overlayBridge";
import type {
  AnimationConfig,
  GeneralSettings,
  ImmersiveComposition,
  LyricStyleId,
  OverlayConfig,
} from "@/types";

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  style: "word-explosion",
  fontFamily: "sans",
  fontSizePx: 40,
  fontWeight: 700,
  primaryColor: "#fafafa",
  inactiveColor: "rgba(255, 255, 255, 0.34)",
  glowColor: "#f59e0b",
  backgroundOpacity: 0.14,
  environment: "album-ambient",
  blurAmount: 12,
  wordSpacing: 0.32,
  lineSpacing: 1.4,
  speed: 1,
  intensity: 1,
  transitionDurationMs: 420,
  motionDirection: "up",
  alignment: "center",
};

interface SettingsState {
  themeId: string;
  immersiveComposition: ImmersiveComposition;
  animationConfig: AnimationConfig;
  overlay: OverlayConfig;
  general: GeneralSettings;
  setTheme: (themeId: string) => void;
  setImmersiveComposition: (comp: ImmersiveComposition) => void;
  setStyle: (style: LyricStyleId) => void;
  updateAnimationConfig: (patch: Partial<AnimationConfig>) => void;
  resetAnimationConfig: () => void;
  initOverlayFromBackend: () => void;
  setOverlayLocal: (cfg: OverlayConfig) => void;
  setOverlay: (patch: Partial<OverlayConfig>) => void;
  setGeneral: (patch: Partial<GeneralSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  themeId: "obsidian-amber",
  immersiveComposition: "split",
  animationConfig: DEFAULT_ANIMATION_CONFIG,
  overlay: {
    enabled: false,
    alwaysOnTop: true,
    clickThrough: false,
    opacity: 0.92,
    blurBackground: true,
    x: null,
    y: null,
    width: 760,
    height: 170,
    positionPreset: "bottom-center",
    alignment: "center",
    fontSizePx: 28,
    monitorId: "primary",
    noSessionBehavior: "idle",
    autoHideWhenPaused: false,
    showControls: true,
  },
  general: {
    launchOnStartup: false,
    minimizeToTray: true,
    preferredLyricsProvider: "lrclib",
    languageMode: "bilingual",
    instrumental: {
      enabled: true,
      gapThresholdMs: 5500,
      behavior: "indicator",
    },
  },
  setTheme: (themeId) => set({ themeId }),
  setImmersiveComposition: (immersiveComposition) =>
    set({ immersiveComposition }),
  setStyle: (style) =>
    set((s) => ({ animationConfig: { ...s.animationConfig, style } })),
  updateAnimationConfig: (patch) =>
    set((s) => ({ animationConfig: { ...s.animationConfig, ...patch } })),
  resetAnimationConfig: () => set({ animationConfig: DEFAULT_ANIMATION_CONFIG }),
  initOverlayFromBackend: () => {
    void fetchOverlayConfig().then((cfg) => {
      if (cfg) set({ overlay: cfg });
    });
  },
  setOverlayLocal: (overlay) => set({ overlay }),
  setOverlay: (patch) => {
    const next = { ...get().overlay, ...patch };
    // Clear manual coordinates if user picks a position preset or switches monitor
    if (patch.positionPreset !== undefined || patch.monitorId !== undefined) {
      next.x = null;
      next.y = null;
    }
    set({ overlay: next });
    void pushOverlayConfig(next);
  },
  setGeneral: (patch) =>
    set((s) => ({ general: { ...s.general, ...patch } })),
}));

import { create } from "zustand";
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
  setOverlay: (patch: Partial<OverlayConfig>) => void;
  setGeneral: (patch: Partial<GeneralSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  themeId: "obsidian-amber",
  immersiveComposition: "split",
  animationConfig: DEFAULT_ANIMATION_CONFIG,
  overlay: {
    enabled: true,
    alwaysOnTop: true,
    clickThrough: true,
    opacity: 0.9,
    blurBackground: true,
    width: 720,
    height: 150,
    positionPreset: "bottom-center",
    alignment: "center",
    fontSizePx: 26,
    monitorId: "display-1",
  },
  general: {
    launchOnStartup: false,
    minimizeToTray: true,
    preferredLyricsProvider: "lrclib",
  },
  setTheme: (themeId) => set({ themeId }),
  setImmersiveComposition: (immersiveComposition) =>
    set({ immersiveComposition }),
  setStyle: (style) =>
    set((s) => ({ animationConfig: { ...s.animationConfig, style } })),
  updateAnimationConfig: (patch) =>
    set((s) => ({ animationConfig: { ...s.animationConfig, ...patch } })),
  resetAnimationConfig: () => set({ animationConfig: DEFAULT_ANIMATION_CONFIG }),
  setOverlay: (patch) =>
    set((s) => ({ overlay: { ...s.overlay, ...patch } })),
  setGeneral: (patch) =>
    set((s) => ({ general: { ...s.general, ...patch } })),
}));

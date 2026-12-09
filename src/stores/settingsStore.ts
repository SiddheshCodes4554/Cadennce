import { create } from "zustand";
import {
  applyThemeTokens,
  loadPersistedAccent,
  loadPersistedThemeId,
} from "@/themes/applyTheme";
import { THEME_PRESETS } from "@/themes/presets";
import {
  fetchOverlayConfig,
  pushOverlayConfig,
} from "@/services/overlay/overlayBridge";
import { resolveStyleId } from "@/components/lyrics/types";
import type {
  AnimationConfig,
  GeneralSettings,
  ImmersiveComposition,
  LyricStyleId,
  OverlayConfig,
} from "@/types";

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  style: "line-focus",
  fontFamily: "sans",
  fontSizePx: 40,
  fontWeight: 700,
  primaryColor: "#eae5d9",
  inactiveColor: "rgba(165, 161, 154, 0.45)",
  glowColor: "#b7a58a",
  backgroundOpacity: 0.12,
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

const STYLE_STORAGE_KEY = "cadennce:lyric_style";

export function loadLyricStyle(): LyricStyleId {
  try {
    return resolveStyleId(localStorage.getItem(STYLE_STORAGE_KEY) ?? DEFAULT_ANIMATION_CONFIG.style);
  } catch {
    return DEFAULT_ANIMATION_CONFIG.style;
  }
}

function saveLyricStyle(style: LyricStyleId) {
  try {
    localStorage.setItem(STYLE_STORAGE_KEY, style);
  } catch {
    // Storage is optional in private browsing and non-browser environments.
  }
}

interface SettingsState {
  themeId: string;
  customAccent: string | null;
  immersiveComposition: ImmersiveComposition;
  animationConfig: AnimationConfig;
  overlay: OverlayConfig;
  general: GeneralSettings;
  setTheme: (themeId: string) => void;
  setCustomAccent: (accent: string | null) => void;
  setImmersiveComposition: (comp: ImmersiveComposition) => void;
  setStyle: (style: LyricStyleId) => void;
  updateAnimationConfig: (patch: Partial<AnimationConfig>) => void;
  resetAnimationConfig: () => void;
  initOverlayFromBackend: () => void;
  setOverlayLocal: (cfg: OverlayConfig) => void;
  setOverlay: (patch: Partial<OverlayConfig>) => void;
  setGeneral: (patch: Partial<GeneralSettings>) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => {
  const initialThemeId = loadPersistedThemeId();
  const initialAccent = loadPersistedAccent();
  applyThemeTokens(initialThemeId, initialAccent);

  return {
  themeId: initialThemeId,
  customAccent: initialAccent,
  immersiveComposition: "split",
  animationConfig: { ...DEFAULT_ANIMATION_CONFIG, style: loadLyricStyle() },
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
  setTheme: (themeId) => {
    const preset = THEME_PRESETS.find((t) => t.id === themeId);
    applyThemeTokens(themeId, null);
    set((s) => ({
      themeId,
      customAccent: null,
      animationConfig: preset
        ? {
            ...s.animationConfig,
            primaryColor: preset.text,
            glowColor: preset.accent,
            inactiveColor:
              preset.mode === "light"
                ? "rgba(36, 34, 31, 0.42)"
                : "rgba(165, 161, 154, 0.45)",
          }
        : s.animationConfig,
    }));
  },
  setCustomAccent: (accent) => {
    applyThemeTokens(get().themeId, accent);
    set((s) => ({
      customAccent: accent,
      animationConfig: accent
        ? { ...s.animationConfig, glowColor: accent }
        : s.animationConfig,
    }));
  },
  setImmersiveComposition: (immersiveComposition) =>
    set({ immersiveComposition }),
  setStyle: (style) => get().updateAnimationConfig({ style }),
  updateAnimationConfig: (patch) => {
    if (patch.style) {
      const style = resolveStyleId(patch.style);
      saveLyricStyle(style);
      patch = { ...patch, style };
    }
    set((s) => ({ animationConfig: { ...s.animationConfig, ...patch } }));
  },
  resetAnimationConfig: () => get().updateAnimationConfig(DEFAULT_ANIMATION_CONFIG),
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
  };
});

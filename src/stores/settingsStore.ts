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
import { resolveStyleId, isListeningStyle } from "@/components/lyrics/types";
import type {
  AnimationConfig,
  GeneralSettings,
  ImmersiveComposition,
  LyricStyleId,
  OverlayConfig,
} from "@/types";

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  timingMode: "smart",
  style: "kinetic-editorial",
  fontFamily: "sans",
  fontSizePx: 40,
  fontWeight: 700,
  primaryColor: "#f6f2e9",
  inactiveColor: "rgba(167, 183, 202, 0.72)",
  glowColor: "#ff784e",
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

const TIMING_KEY = "cadennce:lyric_timing";
export function loadTimingMode() {
  try {
    const mode = localStorage.getItem(TIMING_KEY);
    if (mode === "line" || mode === "word") return mode;
  } catch { /* Optional storage */ }
  return "smart";
}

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

const PIN_KEY = "cadennce:pinned-styles";

export function loadPins(): LyricStyleId[] {
  try {
    const ids = JSON.parse(localStorage.getItem(PIN_KEY) ?? "[]");
    return Array.isArray(ids) ? [...new Set(ids.filter(isListeningStyle))] : [];
  } catch { return []; }
}

interface SettingsState {
  pins: LyricStyleId[];
  togglePin: (style: LyricStyleId) => void;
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

function lyricColors(themeId: string, accent: string | null) {
  const theme = THEME_PRESETS.find(item => item.id === themeId) ?? THEME_PRESETS[0];
  return { primaryColor: theme.text, inactiveColor: theme.muted, glowColor: accent ?? theme.accent };
}

export function loadLanguageMode(): GeneralSettings["languageMode"] {
  try {
    const value = localStorage.getItem("cadennce:language");
    if (value === "original" || value === "translation" || value === "romanization") return value;
  } catch { /* Optional storage */ }
  return "bilingual";
}

export const useSettingsStore = create<SettingsState>((set, get) => {
  const initialThemeId = loadPersistedThemeId();
  const initialAccent = loadPersistedAccent();
  applyThemeTokens(initialThemeId, initialAccent);

  return {
  themeId: initialThemeId,
  customAccent: initialAccent,
  immersiveComposition: "split",
  animationConfig: { ...DEFAULT_ANIMATION_CONFIG, ...lyricColors(initialThemeId, initialAccent), style: loadLyricStyle(), timingMode: loadTimingMode() },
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
    languageMode: loadLanguageMode(),
    instrumental: {
      enabled: true,
      gapThresholdMs: 5500,
      behavior: "indicator",
    },
  },
  setTheme: (themeId) => {
    applyThemeTokens(themeId, null);
    set((s) => ({
      themeId,
      customAccent: null,
      animationConfig: { ...s.animationConfig, ...lyricColors(themeId, null) },
    }));
  },
  setCustomAccent: (accent) => {
    applyThemeTokens(get().themeId, accent);
    set((s) => ({
      customAccent: accent,
      animationConfig: { ...s.animationConfig, glowColor: lyricColors(s.themeId, accent).glowColor },
    }));
  },
  setImmersiveComposition: (immersiveComposition) =>
    set({ immersiveComposition }),
  pins: loadPins(),
  togglePin: (style) => {
    const current = get().pins;
    const pins = current.includes(style) ? current.filter(id => id !== style) : [...current, style];
    try { localStorage.setItem(PIN_KEY, JSON.stringify(pins)); } catch { /* Session only */ }
    set({ pins });
  },
  setStyle: (style) => get().updateAnimationConfig({ style }),
  updateAnimationConfig: (patch) => {
    if (patch.timingMode) {
      try { localStorage.setItem(TIMING_KEY, patch.timingMode); } catch { /* Keep the session selection */ }
    }
    if (patch.style) {
      const style = resolveStyleId(patch.style);
      saveLyricStyle(style);
      patch = { ...patch, style };
    }
    set((s) => ({ animationConfig: { ...s.animationConfig, ...patch } }));
  },
  resetAnimationConfig: () => {
    const { themeId, customAccent, updateAnimationConfig } = get();
    updateAnimationConfig({ ...DEFAULT_ANIMATION_CONFIG, ...lyricColors(themeId, customAccent) });
  },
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
  setGeneral: (patch) => {
    if (patch.languageMode) {
      try { localStorage.setItem("cadennce:language", patch.languageMode); } catch { /* Keep the session selection */ }
    }
    set((s) => ({ general: { ...s.general, ...patch } }));
  },
  };
});

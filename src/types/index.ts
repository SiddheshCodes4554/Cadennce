export type AppRoute =
  | "home"
  | "now-playing"
  | "library"
  | "studio"
  | "lyrics-lab"
  | "gallery"
  | "overlay"
  | "immersive"
  | "themes"
  | "settings";

export type LyricStyleId =
  | "line-focus"
  | "karaoke"
  | "editorial"
  | "kinetic-editorial"
  | "floating-glass"
  | "cinema"
  | "kinetic-poster"
  | "ink-bloom"
  | "afterimage"
  | "flow"
  | "cascade"
  | "karaoke-pro"
  | "depth-shift"
  | "spotlight"
  | "minimal-type"
  | "spindle";

export type LyricFontFamily = "sans" | "editorial" | "mono";
export type LyricFontWeight = 400 | 500 | 600 | 700 | 800;
export type LyricAlignment = "left" | "center" | "right";
export type MotionDirection = "up" | "down" | "radial" | "alternating";
export type EnvironmentPreset =
  | "album-ambient"
  | "obsidian-grain"
  | "aurora-depth"
  | "spotlight-noir";

export type ImmersiveComposition = "split" | "centered" | "minimal";
export type OverlayPositionPreset =
  | "bottom-center"
  | "top-center"
  | "bottom-left"
  | "bottom-right"
  | "center";

export type OverlayNoSessionBehavior = "hide" | "keep-last" | "idle";

export interface MonitorInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  scaleFactor: number;
  isPrimary: boolean;
}

export interface ShortcutConfig {
  toggleOverlay: string;
  toggleClickThrough: string;
  nextStyle: string;
  toggleControls: string;
}

export type PlaybackStatus = "playing" | "paused" | "stopped";
export type TimingPrecision = "word" | "line" | "estimated" | "unsynchronized";
export type LanguageDisplayMode = "original" | "translation" | "bilingual";
export type InstrumentalBehavior = "hide" | "dim" | "indicator";
export type MusicProviderMode = "windows" | "simulator";
export type ConnectionStatus = "connected" | "no-session" | "unavailable";
export type LyricsStatus =
  | "idle"
  | "loading"
  | "ready"
  | "unavailable"
  | "error";

export interface SupportedControls {
  play: boolean;
  pause: boolean;
  next: boolean;
  previous: boolean;
  seek: boolean;
}

export interface MusicSession {
  appId: string;
  displayName: string;
  status: PlaybackStatus;
  isActive: boolean;
}

export interface LyricWord {
  id: string;
  text: string;
  startTime: number; // ms
  endTime: number; // ms
  isEstimated: boolean;
  endEstimated?: boolean;
  /** Heuristic emphasis weight (0.5 - 1.5) for expressive typography */
  emphasis?: number;
}

export interface LyricTranslation {
  text: string;
  language?: string;
  machineTranslated?: boolean;
  words: LyricWord[];
  timingPrecision: TimingPrecision;
}

export interface LyricLine {
  id: string;
  startTime: number; // ms
  endTime: number; // ms
  text: string;
  language?: string;
  isInstrumental?: boolean;
  words: LyricWord[];
  translation?: LyricTranslation;
  singer?: string;
  background?: boolean;
  romanization?: string;
}

export interface LyricsTimeline {
  trackId: string;
  lines: LyricLine[];
  duration: number; // ms
  timingPrecision: TimingPrecision;
  primaryLanguage?: string;
  translationLanguage?: string;
  hasTranslations?: boolean;
  provider: string;
}

export interface TrackMetadata {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  durationMs: number;
  artworkDataUrl?: string;
  artworkGradient: string;
  accentColor: string;
  secondaryColor: string;
  sourceLabel: string;
  appId?: string;
  isSampleData: boolean;
}

export interface AnimationConfig {
  style: LyricStyleId;
  fontFamily: LyricFontFamily;
  fontSizePx: number;
  fontWeight: LyricFontWeight;
  primaryColor: string;
  inactiveColor: string;
  glowColor: string;
  backgroundOpacity: number;
  environment: EnvironmentPreset;
  blurAmount: number;
  wordSpacing: number;
  lineSpacing: number;
  speed: number;
  intensity: number;
  transitionDurationMs: number;
  motionDirection: MotionDirection;
  alignment: LyricAlignment;
}

export interface ThemePreset {
  id: string;
  name: string;
  mode: "dark" | "light";
  description: string;
  ink: string;
  surface: string;
  elevated: string;
  text: string;
  muted: string;
  accent: string;
  secondary: string;
}

export interface OverlayConfig {
  enabled: boolean;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  opacity: number;
  blurBackground: boolean;
  x?: number | null;
  y?: number | null;
  width: number;
  height: number;
  positionPreset: OverlayPositionPreset;
  alignment: LyricAlignment;
  fontSizePx: number;
  monitorId: string;
  noSessionBehavior: OverlayNoSessionBehavior;
  autoHideWhenPaused: boolean;
  showControls: boolean;
}

export interface InstrumentalSettings {
  enabled: boolean;
  gapThresholdMs: number;
  behavior: InstrumentalBehavior;
}

export interface GeneralSettings {
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  preferredLyricsProvider: string;
  languageMode: LanguageDisplayMode;
  instrumental: InstrumentalSettings;
}

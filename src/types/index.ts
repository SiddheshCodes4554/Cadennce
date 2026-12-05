export type AppRoute =
  | "home"
  | "studio"
  | "gallery"
  | "overlay"
  | "immersive"
  | "themes"
  | "settings";

export type LyricStyleId =
  | "karaoke-glow"
  | "kinetic-typography"
  | "cinematic-fade"
  | "word-bounce"
  | "liquid-glass"
  | "typewriter";

export type LyricFontFamily = "sans" | "editorial" | "mono";
export type LyricFontWeight = 400 | 500 | 600 | 700 | 800;
export type LyricAlignment = "left" | "center" | "right";
export type ImmersiveComposition = "split" | "centered" | "minimal";
export type OverlayPositionPreset =
  | "bottom-center"
  | "top-center"
  | "bottom-left"
  | "bottom-right";

export type PlaybackStatus = "playing" | "paused" | "stopped";

export interface LyricWord {
  text: string;
  startMs: number;
  endMs: number;
}

export interface LyricLine {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
  words?: LyricWord[];
}

export interface LyricsDocument {
  trackId: string;
  isSynchronized: boolean;
  provider: string;
  lines: LyricLine[];
}

export interface TrackMetadata {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  durationMs: number;
  artworkGradient: string;
  accentColor: string;
  secondaryColor: string;
  sourceLabel: string;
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
  lineSpacing: number;
  speed: number;
  intensity: number;
  alignment: LyricAlignment;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  surface: string;
  accent: string;
  secondary: string;
}

export interface OverlayConfig {
  enabled: boolean;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  opacity: number;
  blurBackground: boolean;
  width: number;
  height: number;
  positionPreset: OverlayPositionPreset;
  alignment: LyricAlignment;
  fontSizePx: number;
  monitorId: string;
}

export interface GeneralSettings {
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  preferredLyricsProvider: string;
}

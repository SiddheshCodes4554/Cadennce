import type { AnimationConfig, LyricStyleId } from "@/types";
import type { TimelineSnapshot } from "@/engines/lyrics/timeline";

export interface LyricRendererProps {
  snapshot: TimelineSnapshot;
  positionMs: number;
  isPlaying: boolean;
  config: AnimationConfig;
  compact?: boolean;
}

export type StyleControlGroup =
  | "typography"
  | "motion"
  | "direction"
  | "surface"
  | "colors";

export const LISTENING_STYLES = [
  "kinetic-editorial", "floating-glass", "typographic-architecture",
  "editorial-print", "liquid-chrome", "projection-dreams",
  "aperture", "teletype", "starmap", "waveform",
] as const;

const [kinetic, glass, architecture, print, chrome, projection, aperture, teletype, starmap, waveform] = LISTENING_STYLES;

const legacy: Record<string, LyricStyleId> = {
  "word-explosion": kinetic, "split-composition": kinetic, "kinetic-poster": kinetic,
  "floating-words": glass, "fluid-motion": chrome, orbit: chrome,
  "vertical-cascade": architecture, "cinematic-choreography": projection,
  "particle-trail": projection, "line-focus": print, karaoke: kinetic,
  editorial: print, cinema: projection, "ink-bloom": print, afterimage: projection,
  flow: glass, cascade: architecture, "karaoke-pro": kinetic, "depth-shift": architecture,
  spotlight: projection, "minimal-type": print, spindle: chrome,
};

export function isListeningStyle(id: string): id is LyricStyleId {
  return LISTENING_STYLES.some(style => style === id);
}

export function resolveStyleId(id: string): LyricStyleId {
  return isListeningStyle(id) ? id : Object.prototype.hasOwnProperty.call(legacy, id) ? legacy[id] : kinetic;
}

export const ANIMATION_STYLE_META = [
  { id: kinetic, name: "Kinetic Editorial", subtitle: "Cut", shortDesc: "Condensed words punch through delicate italic echoes." },
  { id: glass, name: "Floating Glass", subtitle: "Drift", shortDesc: "Serif words float between translucent planes of light." },
  { id: architecture, name: "Typographic Architecture", subtitle: "Build", shortDesc: "Sculpted letters rise in shifting perspective." },
  { id: print, name: "Editorial Print", subtitle: "Impression", shortDesc: "An unfolding spread of serif type and vermilion ink." },
  { id: chrome, name: "Liquid Chrome", subtitle: "Reflect", shortDesc: "Liquid lettering stretches under a moving reflection." },
  { id: projection, name: "Projection Dreams", subtitle: "Beam", shortDesc: "Light travels across a folded facade at dusk." },
  { id: aperture, name: "Aperture", subtitle: "Focus", shortDesc: "Three words roll through a narrow plane of focus." },
  { id: teletype, name: "Teletype", subtitle: "Write", shortDesc: "A luminous cursor types each word into the dark." },
  { id: starmap, name: "Star Map", subtitle: "Trace", shortDesc: "Each word lights a new point in a constellation." },
  { id: waveform, name: "Resonance", subtitle: "Pulse", shortDesc: "A mirrored wave blooms around each sung word." },
].map((style, index) => ({
  ...style, code: String(index + 1).padStart(2, "0"),
  relevantControls: ["typography", "motion", "surface", "colors"] as StyleControlGroup[],
}));

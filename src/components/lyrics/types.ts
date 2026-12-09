import type { AnimationConfig, LyricStyleId } from "@/types";
import type { TimelineSnapshot } from "@/engines/lyrics/timeline";

export interface LyricRendererProps {
  snapshot: TimelineSnapshot;
  positionMs: number;
  isPlaying: boolean;
  config: AnimationConfig;
  onSeekLine?: (startTime: number) => void;
  compact?: boolean;
}

export type StyleControlGroup =
  | "typography"
  | "motion"
  | "direction"
  | "surface"
  | "colors";

export interface StyleMeta {
  id: LyricStyleId;
  code: string;
  name: string;
  subtitle: string;
  shortDesc: string;
  mood: string;
  tag: "New Direction" | "Retained Classic";
  atmosphere: string;
  relevantControls: StyleControlGroup[];
}

const LEGACY_STYLE_MAP: Record<string, LyricStyleId> = {
  "word-explosion": "kinetic-poster",
  "split-composition": "kinetic-poster",
  "floating-words": "flow",
  "fluid-motion": "flow",
  orbit: "flow",
  "vertical-cascade": "cascade",
  "cinematic-choreography": "cinema",
  "particle-trail": "afterimage",
};

export function resolveStyleId(id: string): LyricStyleId {
  if (Object.prototype.hasOwnProperty.call(LEGACY_STYLE_MAP, id)) return LEGACY_STYLE_MAP[id];
  const valid = ANIMATION_STYLE_META.some((s) => s.id === id);
  return valid ? (id as LyricStyleId) : "cinema";
}

export const ANIMATION_STYLE_META: StyleMeta[] = [
  {
    id: "line-focus", code: "14", name: "Line Focus", subtitle: "Line by line",
    shortDesc: "The current line enters above a quiet preview of the next.",
    mood: "Clear and understated", tag: "New Direction", atmosphere: "#242135",
    relevantControls: ["typography", "motion", "colors"],
  },
  {
    id: "karaoke", code: "15", name: "Karaoke", subtitle: "Word by word",
    shortDesc: "Color advances through the words using the recording’s lyric timestamps.",
    mood: "Rhythmic and precise", tag: "New Direction", atmosphere: "#32232d",
    relevantControls: ["typography", "motion", "colors"],
  },
  {
    id: "editorial", code: "16", name: "Editorial", subtitle: "Expressive typography",
    shortDesc: "Large serif lyrics change composition at each line and mark the current word when timing is available.",
    mood: "Intimate and expressive", tag: "New Direction", atmosphere: "#32283b",
    relevantControls: ["typography", "motion", "colors"],
  },
  {
    id: "kinetic-editorial", code: "12", name: "Kinetic Editorial",
    subtitle: "Expressive title sequence",
    shortDesc: "Ivory lettering cuts from isolated whispers to cropped, monumental type across a charcoal spotlight.",
    mood: "Rhythmic, dramatic", tag: "New Direction", atmosphere: "#201c19",
    relevantControls: ["typography", "motion"],
  },
  {
    id: "floating-glass", code: "13", name: "Floating Glass",
    subtitle: "Lyrics above the clouds",
    shortDesc: "A drifting cloudscape carries translucent panels that bring each lyric into focus.",
    mood: "Dreamy, reflective", tag: "New Direction", atmosphere: "#273e56",
    relevantControls: ["typography", "motion"],
  },
  {
    id: "cinema",
    code: "01",
    name: "Cinema",
    subtitle: "Cinematic Focus",
    shortDesc:
      "Large editorial serif lines with previous and upcoming verses receding into soft depth.",
    mood: "Ballads · Ambient · Late Night",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 50% 45%, rgba(183,165,138,0.18), transparent 68%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "kinetic-poster",
    code: "02",
    name: "Kinetic Poster",
    subtitle: "Expressive Typography",
    shortDesc:
      "Swiss poster compositions pairing oversized focal words with tight structural hierarchy.",
    mood: "Electronic · Hip-Hop · Alt",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 25% 30%, rgba(142,87,78,0.22), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "ink-bloom",
    code: "03",
    name: "Ink Bloom",
    subtitle: "Organic Reveal",
    shortDesc:
      "Letters diffuse into focus and settle gently like ink meeting warm paper.",
    mood: "Acoustic · Indie · Soul",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 65% 40%, rgba(183,165,138,0.16), transparent 68%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "afterimage",
    code: "04",
    name: "Afterimage",
    subtitle: "Echo Typography",
    shortDesc:
      "Sustained vocals cast soft fading typographic echoes proportional to word duration.",
    mood: "Dream Pop · Synth · R&B",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 40% 35%, rgba(129,140,248,0.2), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "flow",
    code: "05",
    name: "Flow",
    subtitle: "Fluid Typography",
    shortDesc:
      "Continuous wave cadence with gentle organic stretch and subtle background contours.",
    mood: "House · Downtempo · Pop",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 70% 60%, rgba(56,189,248,0.2), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "cascade",
    code: "06",
    name: "Cascade",
    subtitle: "Vertical Word Architecture",
    shortDesc:
      "Structured staggered vertical columns that step rhythmically with each spoken word.",
    mood: "Rap · Experimental · IDM",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 30% 65%, rgba(251,113,133,0.18), transparent 65%)",
    relevantControls: ["typography", "motion", "direction", "colors"],
  },
  {
    id: "spindle",
    code: "11",
    name: "Spindle",
    subtitle: "Rotating score",
    shortDesc: "A record traces the length of the line while a typeset score marks each sung word.",
    mood: "Jazz · Soul · Downtempo",
    tag: "New Direction",
    atmosphere: "linear-gradient(120deg, rgba(183,165,138,.15), transparent 70%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "karaoke-pro",
    code: "07",
    name: "Karaoke Pro",
    subtitle: "Precision Word Wipe",
    shortDesc:
      "Synchronized gradient sweep across every syllable with restrained luminance.",
    mood: "Sing-Along · Pop · Rock",
    tag: "Retained Classic",
    atmosphere:
      "radial-gradient(circle at 35% 50%, rgba(245,158,11,0.18), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "depth-shift",
    code: "08",
    name: "Depth Shift",
    subtitle: "3D Focal Plane",
    shortDesc:
      "Upcoming words emerge from blurred distance into sharp foreground focus.",
    mood: "Cinematic · Post-Rock",
    tag: "Retained Classic",
    atmosphere:
      "radial-gradient(circle at 50% 45%, rgba(129,140,248,0.18), transparent 68%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "spotlight",
    code: "09",
    name: "Spotlight",
    subtitle: "Theatrical Contrast",
    shortDesc:
      "High-contrast stage focus isolating the active word while surrounding words recede.",
    mood: "Spoken Word · Jazz · Rap",
    tag: "Retained Classic",
    atmosphere:
      "radial-gradient(circle at 50% 35%, rgba(255,255,255,0.12), transparent 62%)",
    relevantControls: ["typography", "colors", "surface"],
  },
  {
    id: "minimal-type",
    code: "10",
    name: "Minimal Type",
    subtitle: "Swiss Restraint",
    shortDesc:
      "Pure typographic clarity with micro-timed opacity and zero decorative noise.",
    mood: "Classical · Lo-Fi · Study",
    tag: "Retained Classic",
    atmosphere:
      "radial-gradient(circle at 50% 50%, rgba(228,228,231,0.08), transparent 70%)",
    relevantControls: ["typography", "colors", "surface"],
  },
];

export const LISTENING_STYLES = ["line-focus", "karaoke", "editorial"] as const;

export function isListeningStyle(style: string): style is typeof LISTENING_STYLES[number] {
  return LISTENING_STYLES.some(id => id === style);
}

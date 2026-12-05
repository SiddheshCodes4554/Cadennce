import type { AnimationConfig, LyricStyleId } from "@/types";
import type { TimelineSnapshot } from "@/engines/lyrics/timeline";

export interface LyricRendererProps {
  snapshot: TimelineSnapshot;
  positionMs: number;
  isPlaying: boolean;
  config: AnimationConfig;
  onSeekLine?: (startTime: number) => void;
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
  sampleLyric: string;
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
  if (id in LEGACY_STYLE_MAP) return LEGACY_STYLE_MAP[id];
  const valid = ANIMATION_STYLE_META.some((s) => s.id === id);
  return valid ? (id as LyricStyleId) : "cinema";
}

export const ANIMATION_STYLE_META: StyleMeta[] = [
  {
    id: "cinema",
    code: "01",
    name: "Cinema",
    subtitle: "Cinematic Focus",
    shortDesc:
      "Large editorial serif lines with previous and upcoming verses receding into soft depth.",
    mood: "Ballads · Ambient · Late Night",
    sampleLyric: "City lights dissolve into the rain",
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
    sampleLyric: "Tracing golden silhouettes in slow motion",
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
    sampleLyric: "Every quiet frequency remains",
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
    sampleLyric: "We are drifting weightless through the sound",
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
    sampleLyric: "Hold the rhythm till the morning comes around",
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
    sampleLyric: "Feel every word, see every beat unfold",
    tag: "New Direction",
    atmosphere:
      "radial-gradient(circle at 30% 65%, rgba(251,113,133,0.18), transparent 65%)",
    relevantControls: ["typography", "motion", "direction", "colors"],
  },
  {
    id: "karaoke-pro",
    code: "07",
    name: "Karaoke Pro",
    subtitle: "Precision Word Wipe",
    shortDesc:
      "Synchronized gradient sweep across every syllable with restrained luminance.",
    mood: "Sing-Along · Pop · Rock",
    sampleLyric: "In the static, something luminous takes hold",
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
    sampleLyric: "Silver static humming on the glass",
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
    sampleLyric: "Hours bend like shadows as they pass",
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
    sampleLyric: "Orbiting a memory in blue",
    tag: "Retained Classic",
    atmosphere:
      "radial-gradient(circle at 50% 50%, rgba(228,228,231,0.08), transparent 70%)",
    relevantControls: ["typography", "colors", "surface"],
  },
];

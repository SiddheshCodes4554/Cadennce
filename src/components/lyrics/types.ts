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
  shortDesc: string;
  tag: string;
  atmosphere: string;
  relevantControls: StyleControlGroup[];
}

export const ANIMATION_STYLE_META: StyleMeta[] = [
  {
    id: "word-explosion",
    code: "01",
    name: "Word Explosion",
    shortDesc: "Words burst into view with independent angles, scale, and emphasis.",
    tag: "Expressive",
    atmosphere:
      "radial-gradient(circle at 30% 30%, rgba(245,158,11,0.26), transparent 65%)",
    relevantControls: ["typography", "motion", "direction", "colors", "surface"],
  },
  {
    id: "floating-words",
    code: "02",
    name: "Floating Words",
    shortDesc: "Words drift across spatial coordinates with independent depth.",
    tag: "Spatial",
    atmosphere:
      "radial-gradient(circle at 70% 30%, rgba(56,189,248,0.24), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "depth-shift",
    code: "03",
    name: "Depth Shift",
    shortDesc: "Upcoming words emerge from blurred distance into crisp focus.",
    tag: "3D Focus",
    atmosphere:
      "radial-gradient(circle at 50% 45%, rgba(129,140,248,0.26), transparent 68%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "vertical-cascade",
    code: "04",
    name: "Vertical Cascade",
    shortDesc: "Rhythmic staggered columns dropping into architectural alignment.",
    tag: "Rhythmic",
    atmosphere:
      "radial-gradient(circle at 25% 65%, rgba(251,113,133,0.22), transparent 65%)",
    relevantControls: ["typography", "motion", "direction", "colors"],
  },
  {
    id: "split-composition",
    code: "05",
    name: "Split Composition",
    shortDesc: "Asymmetric editorial poster mixing oversized and delicate type.",
    tag: "Editorial",
    atmosphere:
      "radial-gradient(circle at 75% 65%, rgba(250,204,21,0.18), transparent 65%)",
    relevantControls: ["typography", "colors", "surface"],
  },
  {
    id: "particle-trail",
    code: "06",
    name: "Particle Trail",
    shortDesc: "Active words emit subtle luminous sparks along their motion path.",
    tag: "Luminous",
    atmosphere:
      "radial-gradient(circle at 40% 30%, rgba(244,63,94,0.24), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "fluid-motion",
    code: "07",
    name: "Fluid Motion",
    shortDesc: "Elastic letter-spacing, skew, and organic stretch per word.",
    tag: "Organic",
    atmosphere:
      "radial-gradient(circle at 60% 40%, rgba(45,212,191,0.22), transparent 65%)",
    relevantControls: ["typography", "motion", "colors"],
  },
  {
    id: "spotlight",
    code: "08",
    name: "Spotlight",
    shortDesc: "High-contrast theatrical focus isolating the spoken word.",
    tag: "Contrast",
    atmosphere:
      "radial-gradient(circle at 50% 35%, rgba(255,255,255,0.14), transparent 62%)",
    relevantControls: ["typography", "colors", "surface"],
  },
  {
    id: "karaoke-pro",
    code: "09",
    name: "Karaoke Pro",
    shortDesc: "Precision gradient wipe across every syllable with warm glow.",
    tag: "Word Wipe",
    atmosphere:
      "radial-gradient(circle at 35% 50%, rgba(245,158,11,0.24), transparent 65%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "cinematic-choreography",
    code: "10",
    name: "Cinematic Choreography",
    shortDesc: "Directed scene transitions combining scale, blur, and horizon drift.",
    tag: "Cinema",
    atmosphere:
      "radial-gradient(circle at 50% 60%, rgba(168,85,247,0.22), transparent 68%)",
    relevantControls: ["typography", "motion", "colors", "surface"],
  },
  {
    id: "orbit",
    code: "11",
    name: "Orbit",
    shortDesc: "Words arc gracefully along an orbital path around the focal word.",
    tag: "Orbital",
    atmosphere:
      "radial-gradient(circle at 50% 50%, rgba(56,189,248,0.22), transparent 68%)",
    relevantControls: ["typography", "motion", "colors"],
  },
  {
    id: "minimal-type",
    code: "12",
    name: "Minimal Type",
    shortDesc: "Swiss-inspired typographic purity with micro-timed opacity.",
    tag: "Minimal",
    atmosphere:
      "radial-gradient(circle at 50% 50%, rgba(228,228,231,0.1), transparent 70%)",
    relevantControls: ["typography", "colors", "surface"],
  },
];

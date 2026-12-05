import type { LyricsDocument, TrackMetadata } from "@/types";

export interface SampleTrackEntry {
  track: TrackMetadata;
  lyrics: LyricsDocument;
}

/**
 * Development-only sample tracks with word-level and line-level timestamps.
 * Clearly isolated from production music providers (Windows GSMTC in Milestone 4).
 */
export const SAMPLE_TRACKS: SampleTrackEntry[] = [
  {
    track: {
      id: "sample-midnight-echoes",
      title: "Midnight Echoes",
      artist: "Soren Vale",
      album: "Glass Horizon",
      year: "2026",
      durationMs: 42000,
      artworkGradient:
        "linear-gradient(135deg, #f59e0b 0%, #e11d48 48%, #1e1b4b 100%)",
      accentColor: "#f59e0b",
      secondaryColor: "#fb7185",
      sourceLabel: "Dev Simulator",
      isSampleData: true,
    },
    lyrics: {
      trackId: "sample-midnight-echoes",
      isSynchronized: true,
      provider: "Dev Sample",
      lines: [
        {
          id: "m1",
          startMs: 0,
          endMs: 5200,
          text: "City lights dissolve into the rain",
          words: [
            { text: "City", startMs: 200, endMs: 900 },
            { text: "lights", startMs: 950, endMs: 1700 },
            { text: "dissolve", startMs: 1750, endMs: 2800 },
            { text: "into", startMs: 2850, endMs: 3500 },
            { text: "the", startMs: 3550, endMs: 4000 },
            { text: "rain", startMs: 4050, endMs: 5100 },
          ],
        },
        {
          id: "m2",
          startMs: 5200,
          endMs: 10800,
          text: "Every quiet frequency remains",
          words: [
            { text: "Every", startMs: 5400, endMs: 6300 },
            { text: "quiet", startMs: 6350, endMs: 7400 },
            { text: "frequency", startMs: 7450, endMs: 9100 },
            { text: "remains", startMs: 9150, endMs: 10600 },
          ],
        },
        {
          id: "m3",
          startMs: 10800,
          endMs: 16400,
          text: "Tracing golden silhouettes in slow motion",
          words: [
            { text: "Tracing", startMs: 11000, endMs: 11900 },
            { text: "golden", startMs: 11950, endMs: 12900 },
            { text: "silhouettes", startMs: 12950, endMs: 14400 },
            { text: "in", startMs: 14450, endMs: 14800 },
            { text: "slow", startMs: 14850, endMs: 15500 },
            { text: "motion", startMs: 15550, endMs: 16300 },
          ],
        },
        {
          id: "m4",
          startMs: 16400,
          endMs: 22000,
          text: "We are drifting weightless through the sound",
          words: [
            { text: "We", startMs: 16600, endMs: 17100 },
            { text: "are", startMs: 17150, endMs: 17600 },
            { text: "drifting", startMs: 17650, endMs: 18800 },
            { text: "weightless", startMs: 18850, endMs: 20100 },
            { text: "through", startMs: 20150, endMs: 20800 },
            { text: "the", startMs: 20850, endMs: 21200 },
            { text: "sound", startMs: 21250, endMs: 21950 },
          ],
        },
        {
          id: "m5",
          startMs: 22000,
          endMs: 28400,
          text: "Hold the rhythm till the morning comes around",
          words: [
            { text: "Hold", startMs: 22200, endMs: 22900 },
            { text: "the", startMs: 22950, endMs: 23300 },
            { text: "rhythm", startMs: 23350, endMs: 24500 },
            { text: "till", startMs: 24550, endMs: 25100 },
            { text: "the", startMs: 25150, endMs: 25500 },
            { text: "morning", startMs: 25550, endMs: 26700 },
            { text: "comes", startMs: 26750, endMs: 27400 },
            { text: "around", startMs: 27450, endMs: 28300 },
          ],
        },
        {
          id: "m6",
          startMs: 28400,
          endMs: 35000,
          text: "Feel every word, see every beat unfold",
          words: [
            { text: "Feel", startMs: 28600, endMs: 29400 },
            { text: "every", startMs: 29450, endMs: 30300 },
            { text: "word,", startMs: 30350, endMs: 31200 },
            { text: "see", startMs: 31300, endMs: 31900 },
            { text: "every", startMs: 31950, endMs: 32800 },
            { text: "beat", startMs: 32850, endMs: 33600 },
            { text: "unfold", startMs: 33650, endMs: 34900 },
          ],
        },
        {
          id: "m7",
          startMs: 35000,
          endMs: 42000,
          text: "In the static, something luminous takes hold",
          words: [
            { text: "In", startMs: 35200, endMs: 35600 },
            { text: "the", startMs: 35650, endMs: 36100 },
            { text: "static,", startMs: 36150, endMs: 37300 },
            { text: "something", startMs: 37400, endMs: 38600 },
            { text: "luminous", startMs: 38650, endMs: 40000 },
            { text: "takes", startMs: 40050, endMs: 40800 },
            { text: "hold", startMs: 40850, endMs: 41900 },
          ],
        },
      ],
    },
  },
  {
    track: {
      id: "sample-velvet-orbit",
      title: "Velvet Orbit",
      artist: "Mira Kael",
      album: "Nocturne Studies",
      year: "2026",
      durationMs: 30000,
      artworkGradient:
        "linear-gradient(135deg, #818cf8 0%, #0ea5e9 52%, #09090b 100%)",
      accentColor: "#818cf8",
      secondaryColor: "#38bdf8",
      sourceLabel: "Dev Simulator",
      isSampleData: true,
    },
    lyrics: {
      trackId: "sample-velvet-orbit",
      isSynchronized: true,
      provider: "Dev Sample",
      lines: [
        {
          id: "v1",
          startMs: 0,
          endMs: 6000,
          text: "Silver static humming on the glass",
          words: [
            { text: "Silver", startMs: 200, endMs: 1200 },
            { text: "static", startMs: 1250, endMs: 2400 },
            { text: "humming", startMs: 2450, endMs: 3700 },
            { text: "on", startMs: 3750, endMs: 4200 },
            { text: "the", startMs: 4250, endMs: 4700 },
            { text: "glass", startMs: 4750, endMs: 5900 },
          ],
        },
        {
          id: "v2",
          startMs: 6000,
          endMs: 12000,
          text: "Hours bend like shadows as they pass",
          words: [
            { text: "Hours", startMs: 6200, endMs: 7300 },
            { text: "bend", startMs: 7350, endMs: 8200 },
            { text: "like", startMs: 8250, endMs: 8900 },
            { text: "shadows", startMs: 8950, endMs: 10200 },
            { text: "as", startMs: 10250, endMs: 10700 },
            { text: "they", startMs: 10750, endMs: 11200 },
            { text: "pass", startMs: 11250, endMs: 11900 },
          ],
        },
        {
          id: "v3",
          startMs: 12000,
          endMs: 18500,
          text: "Orbiting a memory in blue",
          words: [
            { text: "Orbiting", startMs: 12200, endMs: 13800 },
            { text: "a", startMs: 13850, endMs: 14200 },
            { text: "memory", startMs: 14250, endMs: 16000 },
            { text: "in", startMs: 16050, endMs: 16800 },
            { text: "blue", startMs: 16850, endMs: 18400 },
          ],
        },
        {
          id: "v4",
          startMs: 18500,
          endMs: 24500,
          text: "Every chord is pulling back to you",
          words: [
            { text: "Every", startMs: 18700, endMs: 19700 },
            { text: "chord", startMs: 19750, endMs: 20700 },
            { text: "is", startMs: 20750, endMs: 21200 },
            { text: "pulling", startMs: 21250, endMs: 22400 },
            { text: "back", startMs: 22450, endMs: 23200 },
            { text: "to", startMs: 23250, endMs: 23700 },
            { text: "you", startMs: 23750, endMs: 24400 },
          ],
        },
        {
          id: "v5",
          startMs: 24500,
          endMs: 30000,
          text: "Suspended in the velvet afterglow",
          words: [
            { text: "Suspended", startMs: 24700, endMs: 26300 },
            { text: "in", startMs: 26350, endMs: 26800 },
            { text: "the", startMs: 26850, endMs: 27300 },
            { text: "velvet", startMs: 27350, endMs: 28500 },
            { text: "afterglow", startMs: 28550, endMs: 29900 },
          ],
        },
      ],
    },
  },
];

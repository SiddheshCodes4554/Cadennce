import { parseLrc } from "@/engines/lyrics/lrcParser";
import type { LyricsTimeline, TrackMetadata } from "@/types";

export interface SampleTrackEntry {
  track: TrackMetadata;
  lyrics: LyricsTimeline;
}

const MIDNIGHT_ECHOES_LRC = `
[ti:Midnight Echoes]
[ar:Soren Vale]
[00:00.00] <00:00.20> City <00:00.95> lights <00:01.75> dissolve <00:02.85> into <00:03.55> the <00:04.05> rain
[00:05.20] <00:05.40> Every <00:06.35> quiet <00:07.45> frequency <00:09.15> remains
[00:10.80] <00:11.00> Tracing <00:11.95> golden <00:12.95> silhouettes <00:14.45> in <00:14.85> slow <00:15.55> motion
[00:16.40] <00:16.60> We <00:17.15> are <00:17.65> drifting <00:18.85> weightless <00:20.15> through <00:20.85> the <00:21.25> sound
[00:22.00] <00:22.20> Hold <00:22.95> the <00:23.35> rhythm <00:24.55> till <00:25.15> the <00:25.55> morning <00:26.75> comes <00:27.45> around
[00:28.40] <00:28.60> Feel <00:29.45> every <00:30.35> word, <00:31.30> see <00:31.95> every <00:32.85> beat <00:33.65> unfold
[00:35.00] <00:35.20> In <00:35.65> the <00:36.15> static, <00:37.40> something <00:38.65> luminous <00:40.05> takes <00:40.85> hold
`;

const VELVET_ORBIT_LRC = `
[ti:Velvet Orbit]
[ar:Mira Kael]
[00:00.00] <00:00.20> Silver <00:01.25> static <00:02.45> humming <00:03.75> on <00:04.25> the <00:04.75> glass
[00:06.00] <00:06.20> Hours <00:07.35> bend <00:08.25> like <00:08.95> shadows <00:10.25> as <00:10.75> they <00:11.25> pass
[00:12.00] <00:12.20> Orbiting <00:13.85> a <00:14.25> memory <00:16.05> in <00:16.85> blue
[00:18.50] <00:18.70> Every <00:19.75> chord <00:20.75> is <00:21.25> pulling <00:22.45> back <00:23.25> to <00:23.75> you
[00:24.50] <00:24.70> Suspended <00:26.35> in <00:26.85> the <00:27.35> velvet <00:28.55> afterglow
`;

/**
 * Development-only sample tracks parsed through the real Enhanced LRC parser.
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
    lyrics: parseLrc(MIDNIGHT_ECHOES_LRC, {
      trackId: "sample-midnight-echoes",
      durationMs: 42000,
      provider: "Enhanced LRC (Dev Sample)",
    }),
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
    lyrics: parseLrc(VELVET_ORBIT_LRC, {
      trackId: "sample-velvet-orbit",
      durationMs: 30000,
      provider: "Enhanced LRC (Dev Sample)",
    }),
  },
];

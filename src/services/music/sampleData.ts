import { parseLrc } from "@/engines/lyrics/lrcParser";
import { CINEMATIC_SAMPLE, CINEMATIC_SAMPLE_DURATION_MS } from "./cinematicSample";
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

const DIL_SE_BILINGUAL_LRC = `
[ti:Raat Ke Musafir (Bilingual Sample)]
[ar:Aarav & Elena]
[00:00.00] [Instrumental]
[00:04.00] <00:04.00> रात <00:04.70> की <00:05.10> ख़ामोशी <00:06.20> में <00:06.70> गूँजती <00:07.80> है <00:08.20> धुन
[00:04.00] <00:04.00> In <00:04.40> the <00:04.80> silence <00:05.80> of <00:06.20> the <00:06.60> night <00:07.30> a <00:07.60> melody <00:08.40> echoes
[00:09.20] <00:09.20> हर <00:09.80> लफ़्ज़ <00:10.70> में <00:11.20> छुपा <00:12.00> है <00:12.50> एक <00:13.10> नया <00:13.80> सफ़र
[00:09.20] <00:09.20> Hidden <00:10.00> in <00:10.40> every <00:11.20> word <00:12.00> is <00:12.50> a <00:12.90> brand <00:13.50> new <00:14.10> journey
[00:15.00] [Instrumental]
[00:21.00] <00:21.00> चाँदनी <00:22.10> के <00:22.60> साये <00:23.40> में <00:24.00> चमकते <00:25.10> हैं <00:25.60> हम
[00:21.00] <00:21.00> Beneath <00:22.00> the <00:22.50> moonlight <00:23.60> shadows <00:24.60> we <00:25.20> shine
`;

/**
 * Development-only sample tracks parsed through the real Enhanced LRC parser.
 * Clearly isolated from production music providers (Windows GSMTC).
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
  {
    track: {
      id: "sample-bilingual-hindi",
      title: "Raat Ke Musafir",
      artist: "Aarav & Elena",
      album: "Monsoon Echoes (Bilingual)",
      year: "2026",
      durationMs: 28000,
      artworkGradient:
        "linear-gradient(135deg, #fb7185 0%, #a855f7 52%, #0f172a 100%)",
      accentColor: "#fb7185",
      secondaryColor: "#a855f7",
      sourceLabel: "Dev Simulator",
      isSampleData: true,
    },
    lyrics: parseLrc(DIL_SE_BILINGUAL_LRC, {
      trackId: "sample-bilingual-hindi",
      durationMs: 28000,
      provider: "Bilingual Enhanced LRC (Dev Sample)",
    }),
  },
  {
    track: {
      id: CINEMATIC_SAMPLE.trackId,
      title: "Cinematic comparison",
      artist: "Cadennce",
      album: "Lyrics Studio",
      year: "",
      durationMs: CINEMATIC_SAMPLE_DURATION_MS,
      artworkGradient: "linear-gradient(145deg,#1e2129,#586b84)",
      accentColor: "#b5c9d9",
      secondaryColor: "#4e6380",
      sourceLabel: "Dev Simulator",
      isSampleData: true,
    },
    lyrics: CINEMATIC_SAMPLE,
  },
  {
    track: {
      id: "sample-marathi-rain",
      title: "पहिला पाऊस",
      artist: "Cadennce",
      album: "Marathi lyric sample",
      year: "",
      durationMs: 20000,
      artworkGradient: "linear-gradient(145deg, #37437c, #78518b 56%, #e28087)",
      accentColor: "#ba6596",
      secondaryColor: "#8c80e0",
      sourceLabel: "Dev Simulator",
      isSampleData: true,
    },
    lyrics: parseLrc(
      "[00:00.00]पहिल्या पावसाच्या सरींनी मातीला पुन्हा सुगंध दिला // The first rain brought the scent of the earth back.\n" +
      "[00:06.00]खिडकीतून दिसणाऱ्या वाटेवर जुन्या आठवणी अलगद उतरल्या // Old memories settled gently on the path outside the window.\n" +
      "[00:13.00]हळूहळू संध्याकाळी आभाळाला नवा रंग चढला // In the evening, a new color slowly spread across the sky.",
      { trackId: "sample-marathi-rain", durationMs: 20000, provider: "Marathi line-timed sample" },
    ),
  },
];

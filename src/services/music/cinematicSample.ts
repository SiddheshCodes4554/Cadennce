import { parseLrc } from "@/engines/lyrics/lrcParser";

export const CINEMATIC_SAMPLE_DURATION_MS = 14_500;
export const CINEMATIC_SAMPLE = parseLrc([
  "[00:00.00]<00:00.00>Stay <00:01.10>until <00:02.30>the <00:03.15>morning",
  "[00:05.20]<00:05.20>I <00:05.95>can't <00:07.05>stop <00:08.20>thinking <00:09.30>about <00:10.10>you",
  "[00:11.00]A longer line where the light comes through",
].join("\n"), { trackId: "cinematic-comparison", durationMs: CINEMATIC_SAMPLE_DURATION_MS });

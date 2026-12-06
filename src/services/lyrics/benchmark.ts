import type { LyricsQuery } from "./contracts";
import { searchLyrics } from "./search";

// Metadata inputs for provider comparison. Selection and coverage require live observations.
const TRACKS: [string, string, string, number, string][] = [
  ["Billie Jean", "Michael Jackson", "Thriller", 294, "pop"],
  ["Like a Prayer", "Madonna", "Like a Prayer", 341, "pop"],
  ["Rolling in the Deep", "Adele", "21", 228, "pop"],
  ["bad guy", "Billie Eilish", "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", 194, "pop"],
  ["Blinding Lights", "The Weeknd", "After Hours", 200, "pop"],
  ["Dreams", "Fleetwood Mac", "Rumours", 257, "rock"],
  ["Smells Like Teen Spirit", "Nirvana", "Nevermind", 301, "rock"],
  ["Blackbird", "The Beatles", "The Beatles", 138, "acoustic"],
  ["Creep", "Radiohead", "Pablo Honey", 239, "rock"],
  ["Come As You Are", "Nirvana", "Nevermind", 219, "rock"],
  ["HUMBLE.", "Kendrick Lamar", "DAMN.", 177, "rap"],
  ["Lose Yourself", "Eminem", "8 Mile", 326, "rap"],
  ["N.Y. State of Mind", "Nas", "Illmatic", 293, "rap"],
  ["Alright", "Kendrick Lamar", "To Pimp a Butterfly", 219, "rap"],
  ["Tere Liye", "Atif Aslam", "Best of Romance: Atif Aslam", 279, "reported plain-only in Cadennce"],
  ["Chaiyya Chaiyya", "Sukhwinder Singh, Sapna Awasthi", "Dil Se", 0, "Hindi"],
  ["Lag Ja Gale", "Lata Mangeshkar", "Woh Kaun Thi", 0, "older Hindi"],
  ["Tum Hi Ho", "Arijit Singh", "Aashiqui 2", 262, "Hindi"],
  ["Kesariya", "Arijit Singh", "Brahmastra", 0, "Hindi"],
  ["Zingaat", "Ajay-Atul", "Sairat", 0, "Marathi"],
  ["Yad Lagla", "Ajay Gogavale", "Sairat", 0, "Marathi"],
  ["Sairat Zaala Ji", "Chinmayi, Ajay Gogavale", "Sairat", 0, "Marathi"],
  ["Apsara Aali", "Bela Shende", "Natarang", 0, "Marathi"],
  ["Munbe Vaa", "Shreya Ghoshal, Naresh Iyer", "Sillunu Oru Kaadhal", 0, "Tamil"],
  ["Anbil Avan", "Devan Ekambaram, Chinmayi", "Vinnaithaandi Varuvaayaa", 0, "Tamil"],
  ["Samajavaragamana", "Sid Sriram", "Ala Vaikunthapurramuloo", 0, "Telugu"],
  ["Malare", "Vijay Yesudas", "Premam", 0, "Malayalam"],
  ["Fast Car", "Tracy Chapman", "Tracy Chapman", 296, "older acoustic"],
  ["Teardrop", "Massive Attack", "Mezzanine", 330, "trip-hop"],
  ["Unfinished Sympathy", "Massive Attack", "Blue Lines", 0, "trip-hop"],
  ["About a Girl - Live", "Nirvana", "MTV Unplugged in New York", 0, "live variant"],
  ["Summertime Sadness - Cedric Gervais Remix", "Lana Del Rey", "Summertime Sadness (Remix)", 0, "remix variant"],
  ["A Cold Freezin’ Night", "The Books", "The Way Out", 0, "less common"],
  ["Watermelon Man", "Herbie Hancock", "Head Hunters", 0, "instrumental control"],
];

export const benchmarkTracks = TRACKS.map(([title, artist, album, seconds, group], i) => ({
  group, query: { id: "benchmark-" + i, title, artist, album, durationMs: seconds * 1000 } satisfies LyricsQuery,
}));

export async function runBenchmark(signal: AbortSignal, onTrack: (result: unknown) => void) {
  for (const { group, query } of benchmarkTracks) {
    signal.throwIfAborted();
    const result = await searchLyrics(query, { fresh: true, signal, includeCandidates: true });
    const { selected } = result;
    onTrack({ query, group, status: result.status, source: selected?.metadata.provider, score: selected?.score,
      quality: selected?.quality, lineCount: selected?.lines, timedCoverage: selected?.coverage,
      recordingReview: "pending manual verification", diagnostics: result.diagnostics,
      rejected: result.candidates.filter(candidate => candidate.reason).map(candidate => ({
        provider: candidate.metadata.provider, reason: candidate.reason,
      })),
    });
    // Keep a benchmark from rapidly hammering public providers.
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

# Cinematic lyrics refinement

The earlier renderers used shared serif fallback tokens, rejected word motion if any word on the line had estimated timing, and swapped the text in a fixed glass hero frame. The refined styles use the same playback clock and shared LyricStage, with independent type systems and transitions.

**Kinetic Editorial** uses locally installed Impact for condensed display type, with Bahnschrift Condensed as a fallback and Georgia italic as the companion. The active cue determines whether the layout uses an isolated word, an offset monumental cut, an editorial split, a smaller italic connector, staggered letter assembly, a horizontal slide or a layered phrase. The previous and next cues provide context. Long and non-Latin text stays intact.

**Floating Glass** uses Baskerville Old Face for the main display setting and Times New Roman italic for supporting and connective words. Each nearby word has a panel keyed to its timeline ID. The next panel approaches from a distant pose, the current one moves into focus and the previous one leaves toward the lower edge. A connector such as “the” moves into a smaller off-center position. Depth, scale, opacity, yaw and roll are functions of playback position. Two static depth planes and a drifting cloud texture establish the scene.

**Timing** uses supplied word or syllable accents where present. A line-timed lyric uses intervals weighted by Unicode character length and punctuation, with duration bounds scaled to the available line. The renderer retains the timing source in its cue metadata. Plain lyrics use phrase-level motion. Every cue and pose can be recomputed directly from the transport position, including when lyrics arrive after playback starts, during seeks and on track changes.

The same components run in Listening, Gallery, Studio, Immersive Mode and the native overlay. The overlay uses a compact caption or editorial strip. Gallery and the Studio simulator share both requested phrases, and Studio has a playback scrubber. Reduced motion holds the focal pose.

## Verification

- [Comparison at ten playback positions](design-review/cinematic-refinement-cues.jpg)
- [Listening, Studio, Immersive and overlay settings](design-review/cinematic-refinement-surfaces.jpg)

The Gallery comparisons were captured at 1280 × 820 and at 1024 × 680 for the estimated timing cue. Browser inspection checked the cue IDs, paused seek positions and computed font families. All 55 tests, TypeScript, the production frontend build and the Windows Tauri debug build passed. The frontend bundle retains its size warning. Live-service recordings and sustained GPU performance were outside this verification run. The uploaded videos were unavailable for direct comparison, so the written reference descriptions guided the compositions.

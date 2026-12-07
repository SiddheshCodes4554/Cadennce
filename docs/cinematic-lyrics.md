# Cinematic lyric styles

Select **Kinetic Editorial** or **Floating Glass** in Animation Gallery, Lyrics Studio or Desktop Overlay. The settings store saves the selection and resolves older style IDs through the existing registry. All eleven earlier styles remain available.

## Implementation

| Component | Role |
| --- | --- |
| KineticEditorial.tsx | Charcoal spotlight, ivory lettering, fine rules and five deterministic layouts. Entrances use scale, masks, directional motion, brief blur or Latin letter groups. Longer phrases use a layered arrangement and can wrap. |
| FloatingGlass.tsx | Four CSS perspective panels at different depths. A locally generated cloud texture drifts behind the panels, and the next and previous cues occupy secondary frames. The overlay uses a fitted glass caption. |
| cinematicCue.ts | Reads the active line and native word timings from the existing playback timeline. Line-only and plain sources present whole phrases. An incomplete or estimated word sequence also uses the line. |
| LyricStage.tsx and cinematic.css | Share the renderers across playback, Gallery, Studio, Immersive and the native overlay. Translation mode uses the translation's timing precision. The compact variant removes the scene layers to preserve room for text. Reduced-motion settings remove movement and masking. |

Stable cue IDs and playback-relative transforms make forward and backward seeks deterministic. The glass scene drifts while media position advances and freezes at the paused position. The two styles use no independent playback timer, video background or added runtime dependency. Gallery specimens use Enhanced LRC examples with both word-timed sections and complete line-timed phrases.

## Verification

The captures show the built frontend in Chromium at 1280 × 820. Gallery, Listening, Studio, Immersive and the overlay settings preview were exercised for both styles. Gallery detail captures at 1.60 s, 3.60 s and 7.30 s show word-level and line-level playback positions. Separately, both styles were captured in the native Tauri overlay using the simulator on Windows at 950 × 213 physical pixels.

- [Runtime screenshots](design-review/cinematic-lyrics.jpg)
- [Native overlay screenshots](design-review/cinematic-native-overlay.jpg)

All 54 frontend tests passed, including the animation registry, persistence, deterministic seek, pause and resume at a fixed position, track change and long line fallback. TypeScript and the frontend production build passed. The Windows Tauri debug executable built successfully. The frontend build retains a main-chunk size warning.

The written brief supplied the motion and art direction. The two MP4s were identified but could not be loaded for frame-by-frame review. The visual inspection used simulator tracks and fixture timelines. Sustained GPU performance and native click-through on multiple monitors were outside the verification run.

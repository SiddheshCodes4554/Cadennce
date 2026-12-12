# Cadennce / Sleeve — implementation and review

[Audit, nine design studies and direction](../../DESIGN.md)

## What changed

- The title bar, numbered navigation, player, listening and idle states, Library, Queue, Studio, Gallery, Diagnostics, settings, appearance, overlay controls and immersive view now share the Carbon design. Home and Now Playing retain a single entry point. Windows drag regions and native window operations are unchanged.
- The shell uses bundled IBM Plex Sans and Mono under the OFL, with Georgia, Impact, Arial Black and Windows script fallbacks. Removing the remote font stylesheet also removes its startup dependency. The visual rhythm uses four-pixel units, flat surfaces, fine dividers and orange playback cues. Existing theme identifiers remain valid.
- Library searches history, saved lyrics and favorites, sorts history and groups by artist or album. Sample queue moves update previous and next playback order without restarting the track. Windows controls its own queue. No external queue or audio import API was added.
- Studio opens on an independent sample. Type a line, change frame, pause or scrub without changing the player's clock. Choose Current playback to follow the real session. Gallery plays the same clock and lyric sample across all six previews. The player, Studio, Gallery, immersive mode and overlay render the same stage.
- Provider-supplied romanization can be displayed alongside the original. It falls back to original text and does not invent a transliteration. The existing English translation action is unchanged.

## Motion collection

Line Focus, Karaoke, Editorial, Cinema, Kinetic Poster, Ink Bloom, Afterimage, Flow, Cascade, Spindle, Karaoke Pro, Depth Shift, Spotlight and Minimal Type are retired. Kinetic Editorial and Floating Glass retain their IDs and have new implementations. Legacy names resolve through a compatibility map on load.

| Style | Composition | Playback response |
| --- | --- | --- |
| Kinetic Editorial | Impact headline and italic side words | Alternating entry direction and masked vertical expansion |
| Floating Glass | Sky light and word-sized translucent panes | Perspective drift, depth approach and adjacent word planes |
| Typographic Architecture | Extruded lettering above a receding grid | Perspective turn and staggered letter assembly for Latin words |
| Editorial Print | Numbered paper spread with serif headline | Alternating margins, word reveal and running text |
| Liquid Chrome | Reflective italic lettering | Moving highlight, shear and elastic scale |
| Projection Dreams | Folded architectural grid and luminous mono | Skew, light intensity and travel across planes |

The snapshot and current media position drive the active word, progress and entry fraction. A seek reconstructs a frame directly. Line timing uses marked estimates, fully untimed text stays in an unsynchronized reader. Reduced motion removes the travel while retaining emphasis. Compact mode suppresses scenery, keeps a high-contrast phrase and sizes text against the overlay. The immersive transport occupies a separate grid row.

The scenes use DOM, CSS perspective and material effects. There are no GPU mesh simulations, photorealistic environments or external animation assets. Complex scripts remain intact instead of being split into individual glyphs. Preview clocks suspend when the document is hidden. The gallery uses content visibility for offscreen work. Playback ticks still incur React work and performance on low-end machines needs profiling.

## Review evidence

[Main screens](views.jpg) · [Six styles](scenes.jpg) · [Timing captures](frames.jpg) · [Immersive](immersive.jpg) · [Native overlay](native-overlay.jpg) · [Small Studio](small-studio.jpg)

Captured from the running Tauri development WebViews with sample data. The timing contact sheet shows paused seeks at 200, 1650, 3150, 4220 and 1200 ms in each style. The third column is an entrance frame. The last is a backward seek. Live playback was also inspected. These images represent review checkpoints.

1. Corrected overlapping condensed characters, oversized compact layout, empty panes and the Studio practice area.
2. Checked smaller and larger WebView sizes, improved contrast for bright scenes, adjusted short-window Studio height, hid the idle immersive clock and retested the compact layout.

Measured viewports included 960 × 650, 1360 × 850 and 1920 × 1080. No horizontal overflow was detected in the checked main containers. The small test is below the native minimum. These are viewport tests on one machine, not physical monitor or DPI-switch tests.

## Verification and scope

- 76 frontend tests across 10 files passed, including navigation, migration, language persistence, timeline, compact rendering, pause, seek, track replacement and sample queue movement.
- TypeScript, Vite production build, offline Cargo check and Tauri release build without bundling passed. No installer generated.
- Native overlay was displayed with sample lyrics and returned to its initial disabled state. External GSMTC apps, multi-monitor placement, startup, tray behavior, click-through, live translation, long-running performance and a second PC need separate checks. No backend, database or provider migration was performed.

## Source map

- Shell and design tokens — index.html, src/main.tsx, App.tsx, index.css, sleeve.css, themes/presets.ts, components/ui/Sidebar.tsx, components/player/NowPlayingScene.tsx and public/fonts.
- Pages — HomePage, LyricsStudioPage, AnimationGalleryPage and GeneralSettingsPage. Shared styles also affect Appearance, Overlay, Diagnostics and immersive views.
- Rendering — components/lyrics/Performance.tsx, performance.css, LyricStage.tsx, ListeningStylePicker.tsx, types.ts, listening.css and cinematicCue.ts. Obsolete renderer modules and their helper CSS were removed.
- State — types/index.ts, services/music/sampleProvider.ts, stores/playerStore.ts and stores/settingsStore.ts.
- Tests — components/lyrics/__tests__/styles.test.ts, sleeve.test.ts and components/ui/workspace.test.ts.

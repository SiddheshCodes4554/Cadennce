# Phase 7 · Record sleeves and synchronized type

## Application

Listening room pairs the current record with a live lyric proof, listening history and saved moments. Now Playing isolates that record and exposes the simulator’s real next-track order. Library gives the full local history, favorites and saved lines their own destination. When Windows has no active session, the player offers sample lyrics explicitly.

Studio adds a title, track identification and three starting presets to the preview, timeline and inspector. Gallery uses one seekable sample for side-by-side and enlarged previews. Enlarged specimens open in a native HTML dialog with keyboard focus containment, Escape, pause and seek. Immersive Mode combines the extracted palette, artwork when supplied and a slow engraved contour field. Overlay Settings previews the shared renderer before launching the native window. Appearance and Settings use the same page scale and ruled surfaces as Listening.

## Lyric compositions

| Style | Composition and timed behavior |
| --- | --- |
| Cinema | The current line sits between adjacent lines of smaller italic type. A short perspective entrance resolves into a steady foreground. The next line takes the same position on the next timestamp. |
| Kinetic Poster | One word is selected by emphasis and length. Cropped, skewed display type opens around its onset. Supporting words occupy two separate rows. The next line can change the alignment of the composition. |
| Ink Bloom | An oversized italic opening word anchors the margin. A brief displaced ink layer settles onto each written word. Sustained words hold their final form. |
| Afterimage | A large translucent imprint of the active word sits behind the sentence. Word duration controls trail length, while a previous-line echo can survive the line boundary. |
| Flow | A family of moving contours runs behind the sentence. Words ride different phases and stretch at their midpoint. Playback time determines the contour on seek or pause. |
| Cascade | A sequence of ruled columns steps vertically. Each word enters its column and a small line records its elapsed fraction. Dense phrases use smaller offsets. |
| Spindle | A grooved disc and a separate score share the stage. The disc draws one revolution per lyric line. Word underlines fill across their actual duration. The phrase settles in and releases before the next line. |
| Karaoke Pro | Retains the familiar timed fill for sing-along use. |
| Depth Shift | Retains focal-plane movement with reduced resting blur and more readable surrounding words. |
| Spotlight | Retains isolated emphasis with a readable field of surrounding words. |
| Minimal Type | Retains a quiet, typographic composition with stronger upcoming text. |

Spindle is new in this continuation. Six existing compositions had in-progress changes when work resumed. Those changes were retained and extended. Existing style IDs and the legacy alias map remain available. Unknown styles resolve to Cinema. Instrumental behavior honors the existing hide, dim and indicator settings. The indicator uses a printed linear or circular mark. Line-only LRC continues through the parser’s estimated word timing. For plain lyrics, the parser distributes lines across the track duration by word count, then estimates word times within each line. All styles use these playback positions and display an estimated-timing label.

## Implementation map

| Location | Responsibility |
| --- | --- |
| src/App.tsx, src/stores/navigationStore.ts, src/types/index.ts | Page routing, reduced-motion shell, Now Playing and Library |
| src/pages/HomePage.tsx, src/components/player/MiniPlayerBar.tsx | Listening, collection and transport entry points |
| src/components/ui/AlbumArtwork.tsx, Sidebar.tsx, TitleBar.tsx | Cover artwork, navigation and source identification |
| src/components/lyrics/LyricStage.tsx, types.ts, Spindle.tsx and style directories | Registry, existing preference migration, shared stage and timed compositions |
| src/pages/LyricsStudioPage.tsx, AnimationGalleryPage.tsx | Presets, synchronized preview comparison and modal controls |
| src/components/immersive/ImmersiveBackground.tsx, src/overlay/OverlayApp.tsx, src/pages/OverlaySettingsPage.tsx | Immersive print field, native overlay legibility and settings preview |
| src/index.css | Type scale, spreads, surfaces, breakpoints, focus and reduced-motion rules |

## Verification

The frontend production build was exercised in Chromium at 1280 × 820 and the minimum desktop size of 1024 × 680. Captures cover the main routes, dark and light Listening, a bilingual sample and every enlarged style. The screenshot pass exposed a blank route transition, overly dim inactive words and underlying controls visible during full-size previews. The resulting changes use a short CSS route entrance, stronger inactive contrast and an opaque modal.

[Application screenshots](design-review/application.jpg) · [All eleven lyric styles](design-review/lyrics.jpg)

The Windows debug executable opened a WebView2 window. The native test selected the simulator, opened Overlay Settings and launched a separate lyrics window. Windows accessibility inspection returned the previous, current and next lines in that window. The native capture shows the sung word, surrounding words and adjacent lines at 950 × 213 physical pixels. The overlay was then switched off. [Native overlay screenshot](design-review/native-overlay.png)

| Check | Result |
| --- | --- |
| npm test | 25 tests passed across six files |
| npm run typecheck | Passed |
| npm run build | Passed. Vite reported a main chunk just above 500 kB before gzip. |
| cargo check | Passed |
| Tauri debug build without installer | Built cadennce.exe |

Live GSMTC playback with a third-party player, live LRCLIB retrieval, physical multi-monitor placement and global shortcuts across other applications were outside the runtime evidence available here. The native media and SQLite implementations were preserved. The provider exposes neither a Windows playback queue nor volume adjustment. Queue display therefore uses simulator data only. No frequency- or beat-derived motion is claimed. Screenshots used installed fallback fonts and show composition at sampled times. They do not measure sustained frame rate.

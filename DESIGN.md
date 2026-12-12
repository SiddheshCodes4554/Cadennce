# Cadennce / Sleeve

## Audit before implementation

React 19 and Zustand drive a Tauri 2 window. App switches Home and Now Playing (one listening surface), Library, Studio, Gallery, Diagnostics, Appearance, General, Overlay and Immersive. OverlayApp mounts independently and extrapolates the native sync packet. Keep the Rust tray, shortcuts, SQLite, window operations, GSMTC, lyrics providers and English translation bridge intact. The only player adapters exposed here are Windows and sample playback. Windows owns its queue.

The original WebView screenshots show repeated heavy headings, tiny controls, sparse library rows, blue panels and a small artwork column. Sixteen stage renderers but only three picker entries, mismatched gallery samples and a player-bound studio make comparisons difficult. The parser already distinguishes inferred words. Use the same timeline clock for all surfaces.

## Reference notebook

Image search stills and visual descriptions inform composition. Product documentation informs interaction. Motion observations from documentation are not hands-on playback tests.

| Study | Type, space, colour | Interaction or motion takeaway and limit |
| --- | --- | --- |
| [Stanza](https://rayhanson.tech/) | Single-word desktop focus | Share cues across sizes, avoid lock-screen assumptions |
| [NanoMusic](https://github.com/ashfaqizop/NanoMusic) | LED lettering, Playfair, Grotesk, mono, halftone covers | Assign roles to type, avoid continuous refraction |
| [Aura](https://github.com/ConsoleX-ir/Aura-player) | Music-led hierarchy, listening history | Keep responsive player feedback, omit ranking dashboards |
| [Phoniq](https://contra.com/p/ANkqZEvO-phoniq-desktop-music-player-uxui-design) | Dense track table, small metadata, highlighted selection | Make rows scannable, omit DJ fields |
| [SingItOut](https://dribbble.com/shots/16744006-SingItOut-a-Music-Player-Desktop-App) | Dark canvas, vivid sleeves, compact navigation | Promote sleeve art, skip discovery grid |
| [Antfood](https://www.awwwards.com/inspiration/hero-module-antfood) | Molten field, white corner type, red cue | One dominant scene, avoid autoplay video |
| [Swiss covers](https://www.behance.net/gallery/115575965/Album-Cover-Redesign-%28Swiss-International-Style%29) | Black letter mass on blue with white credits | Vary type scale on beat, avoid illegible monograms |
| [Codrops kinetic transition](https://tympanus.net/codrops/) | Red field and repeated type | Mask at word boundaries, avoid full-page wipes |
| [Bastille live](https://foryourconsideration.co.uk/articles/bastille-motorpoint-arena-cardiff) | Bright title through dark haze | Project across planes, avoid flashing stage lights |

Also reviewed the scope of [awwwards-web-design](https://github.com/owenisas/awwwards-web-design), Hoverstat.es and Siteinspire. Treat these as indexes rather than UI specifications.

## Direction

A record sleeve with a moving score. Quiet, tactile controls and an expressive performance. Warm graphite, bone text and signal orange. IBM Plex Sans for controls, Georgia italic for display, Plex Mono for indices and time. Use 4/8/16/24/40 spacing, hairline seams, squared selectors, round transport, Lucide outline icons. Keep artwork influence local. The numbered rail folds to icons. Views enter on a short ease-out. The playback clock owns motion, with reduced motion keeping readable end states. Six scenes use different spatial grammars. Let the environment occupy the full performance surface. In the overlay keep the type and remove scenery.

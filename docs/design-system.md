# Record-sleeve design system

The listening spread pairs a square cover with a ruled lyric field. The large title identifies the room, the track is the next reading level, and the monospaced caption gives the live time. Gallery trades the listening spread for paired specimens. Studio keeps its tools at the edges of one large working area.

| Element | Implementation |
| --- | --- |
| Display type | Instrument Serif with Georgia and script fallbacks. Room headings scale from 2.6 to 4.5 rem. Cinema uses an editorial face and preserves complete words. |
| Interface | Inter and system sans-serif for navigation and controls. IBM Plex Mono with tabular figures for time. Noto Sans Devanagari and platform shaping handle Hindi. The font stack remains usable offline with installed substitutes. |
| Layout | Twelve-column desktop spread, five columns for the record and seven for lyrics. Single-column layout at small widths. Full and compact navigation share accessible names. |
| Rhythm | Four-pixel base. A one-pixel rule separates sections. Outer page padding grows from 32 to 56 px. Captions use small tracked type, while lyrics retain ordinary reading case except in poster compositions. |
| Color | Theme-owned ink, surface, elevated, text, muted, accent, secondary and border tokens. Artwork supplies color to the sleeve and immersive atmosphere. Existing theme and accent IDs remain valid. |
| Surfaces | Artwork is square. Reading surfaces use thin rules, controls have compact corners, and modal previews use an opaque field. Persistent transport is raised above the page. |
| Artwork | Native artwork takes priority. The fallback layers two off-center families of contours over track colors and prints album metadata on the sleeve. |
| Motion | Page entry lasts 220 ms. Lyric transitions follow line and word times. Sustained words carry their treatment until their timestamp ends. Reduced motion removes spatial effects, trails and drifting backgrounds. |
| Controls | Lucide line icons, explicit accessible labels, visible keyboard focus, native range inputs, a modal preview with native focus containment and Escape dismissal. |
| Responsive lyrics | Container-relative type caps in poster, cinema, spindle and cascade stages. Whole-word wrapping with emergency breaks for long unbroken tokens. The same stage fits desktop previews and overlay widths. |

The existing font choices have SIL Open Font License files in the Google Fonts repository. Fonts are requested by the existing HTML stylesheet. [Instrument Serif](https://github.com/google/fonts/tree/main/ofl/instrumentserif) · [Inter](https://github.com/google/fonts/tree/main/ofl/inter) · [IBM Plex Mono](https://github.com/google/fonts/tree/main/ofl/ibmplexmono) · [Noto Sans Devanagari](https://github.com/google/fonts/tree/main/ofl/notosansdevanagari)

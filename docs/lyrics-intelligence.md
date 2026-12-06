# Multi-source lyrics intelligence

Cadennce receives track metadata and media position from its Windows GSMTC provider. The player already interpolates that position and the existing timeline resolves the active line by absolute track time. The new coordinator replaces production retrieval at that entry point. Lyrics Studio, immersive mode and overlay continue to receive the shared timeline. There is no additional playback clock or transcription dependency. Local files played by a Windows player that publishes GSMTC metadata use the same path. Cadennce does not include a dedicated file playback source in its player store. The Phase 8 audio lab remains separate.

## Sources

| Source | Decision |
| --- | --- |
| LRCLIB | Primary anonymous source. Uses the stable exact lookup and search routes. Accepts Lyricsfile, enhanced LRC, line LRC and plain lyrics. Determines word timing from parsed data. The documented word-sync flag is a hint. The API requests client identification and applies tighter limits to anonymous clients. [API documentation](https://lrclib.net/docs) · [Server repository](https://github.com/tranxuanthang/lrclib) |
| Unison | Integrated documented anonymous song/artist/album/duration or ISRC lookup. Uses independent response metadata and parses TTML, LRC and plain text. Unison documents saving fetched lyrics locally and using ETags. Cadennce uses local client caching with a TTL. ETag refresh remains a follow-up. [Unison API and caching](https://docs.betterlyrics.org/unison) |
| Better Lyrics QQ Music and KuGou | Integrated only the provider-specific anonymous routes. QQ returns QRC and KuGou returns LRC. The response does not provide independent track metadata. Queries require album and duration, and the scorer discounts these results. Responses from these two routes stay in memory because local retention terms were not verified. [Routes and response format](https://docs.betterlyrics.org/reference/get-lyrics) |
| Better Lyrics default and TTML | Excluded because a cache miss can require credentials and can call a paid upstream. [Authentication model](https://docs.betterlyrics.org/docs/authentication) |
| LiriQo | Excluded as a runtime dependency. The MIT repository includes a client parser and documents its hosted aggregator, including paid or restricted upstreams. The hosted service announces a mandatory client identification header from January 2027. Its repository license covers code and gives no blanket permission over upstream lyrics. [Repository and integration list](https://github.com/AlFarrizi-Studio/LiriQo) · [Terms](https://github.com/AlFarrizi-Studio/LiriQo/blob/main/TERMS_OF_SERVICE.md) |
| Direct NetEase, Kuwo, Migu, QQ Music, KuGou, PetitLyrics, Apple Music and YouTube Music | No direct adapters. The documented public wrappers above were selected where available. Independent, stable, permitted anonymous access for the remaining direct integrations was not established. |
| Open format and parsing alternatives | [Lyricsfile](https://github.com/tranxuanthang/lyricsfile) publishes its draft format under CC0. [LRCGET](https://github.com/tranxuanthang/lrcget) and [LDDC](https://github.com/chenmozhijin/LDDC) provide compatibility references. The implementation uses existing Cadennce LRC parsing and browser XML parsing and introduces no parsing package. Format and software licenses convey no redistribution rights to song lyrics. Cadennce ships no song lyrics from these services. |

The enabled requests require no account, key or paid API. They send track metadata to the named hosts. LRCLIB and Unison winners are stored locally using Cadennce's existing cache. Commercial distribution rights for upstream lyric content were not established.

## Implementation

| Files | Role |
| --- | --- |
| src/services/lyrics/contracts.ts and providers.ts | Provider contract, response validation and four anonymous adapters |
| src/services/lyrics/formats.ts and scoring.ts | Timed normalization, metadata hard rejects, transparent quality/completeness scores and duplicate detection |
| src/services/lyrics/search.ts and src/services/cache/lyricsCache.ts | Three-request concurrency limit, 5.5-second deadline, cancellation, streaming payload limit, Retry-After and exponential cooldown, versioned cache and stale fallback |
| src/stores/playerStore.ts and src/types/index.ts | Track-aware request lifetime and existing timeline adapter |
| src/pages/LyricsLabPage.tsx, src/App.tsx and src/components/ui/Sidebar.tsx | Cadennce-native diagnostics, manual search, cache refresh and timestamp inspection |
| src/services/lyrics/benchmark.ts and intelligence.test.ts | 34-track benchmark matrix and deterministic provider, normalization, scoring, cache and playback fixtures |

Candidate retrieval metadata is scored separately from timing quality. Track title, credited artists, album, duration and ISRC can affect selection. Recording qualifier mismatches and large duration differences reject candidates. Timing ranks use native syllable, native word, native line and estimated timing in that order within otherwise comparable results. Estimates for plain text are distributed over track duration and can lead or lag vocals. TTML background and singer metadata are available to the Lab. The playback adapter gives the existing renderer the primary lyrics. It does not render simultaneous background vocals as a separate lane. XML documents with DTDs or entity declarations are rejected before parsing.

The cache is versioned by recording metadata, including duration. SQLite stores the selected normalized timeline and score in the existing lyrics table under a separate namespace. Browser mode uses the existing web storage fallback. Freshness defaults to seven days. A refresh bypasses the local entry but still observes provider cooldown. Older LRCLIB entries can be used as a fallback for legacy-compatible titles and matching metadata. Proxies can hide Retry-After in cross-origin responses, in which case the coordinator uses its own backoff.

Lyricsfile support covers the LRCLIB block layout, quoted strings and numeric timing fields. Arbitrary YAML features, TTML frame/tick or inherited relative timing, and encrypted QRC are outside the supported subset. A failed Lyricsfile parse leaves the accompanying LRCLIB LRC or plain candidate eligible. Manual per-line retiming and validated signal-based alignment remain open work.

## Run Lyrics Lab

Open **Lyrics Lab** in the sidebar. Enter title, artist, album and duration. Search sources, inspect the candidate selector, and expand any line to see word or syllable times. Move the inspection slider to compare a mid-song start or a backward seek. **Refresh from sources** bypasses the local result. **Copy diagnostics** copies metadata and scores without lyric text. **Run 34-track benchmark** measures the matrix one track at a time. Confirm recording identity and completeness against a listening reference before using the report as a coverage measurement.

## Verification

The 34-input deterministic fixture pass exercised candidate selection and wrong-title rejection for every input. A separate Chromium run exercised all 34 inputs through the real retrieval coordinator. It found zero eligible results in this environment. Direct checks to LRCLIB, Unison and Better Lyrics failed DNS resolution. Chromium observed five LRCLIB and five Unison request errors, four each on the Better Lyrics routes, and cooldown or insufficient-metadata skips thereafter. This run provides no provider availability, recording-accuracy or lyric-coverage estimate. It also verified TTML syllable normalization, translation, background vocals and entity rejection against a controlled fixture.

The matrix includes pop, rock, rap, Hindi, Marathi, Tamil, Telugu, Malayalam, an instrumental control and specific live/remix variants. It includes the user-reported plain-only example. Which tracks are currently missing from LRCLIB needs live verification. Fill in known durations for entries marked unknown before comparing verified recording-level coverage.


The 48 frontend tests, TypeScript check, production Vite build, Cargo check and Windows Tauri debug build passed. Vite reported a 527.51 kB main chunk before compression. A separate Chromium UI smoke test used a controlled Unison response and confirmed the Lyrics Lab route, native syllable label and displayed line interval.

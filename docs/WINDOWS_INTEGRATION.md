# Windows Integration & Native Build Guide

This document explains how **Cadennce** integrates with Windows Global System Media Transport Controls (GSMTC), LRCLIB, and SQLite, and how to set up a Windows machine to build and run the native Tauri 2 binary.

---

## 1. Native Windows Build Prerequisites

To compile `src-tauri/` and run `npm run tauri dev` on Windows:

1. **Microsoft Visual Studio C++ Build Tools**
   - Install **Visual Studio Build Tools 2022** with the **"Desktop development with C++"** workload (includes `cl.exe`, MSVC v143+, and Windows 10/11 SDK).
2. **Rust Toolchain**
   - Install via `winget`:
     ```powershell
     winget install Rustlang.Rustup
     ```
   - Restart your terminal and verify:
     ```powershell
     rustc --version
     cargo --version
     ```
3. **WebView2 Runtime**
   - Pre-installed on Windows 11 (and included with Microsoft Edge on Windows 10).

Once installed, launch the native desktop application with:

```bash
npm install
npm run tauri dev
```

---

## 2. Windows GSMTC Architecture (`src-tauri/src/music/`)

Cadennce uses the official WinRT API via the Rust `windows` crate:
- `Windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager`

### Capabilities & Behavior
- **Session Enumeration & Selection:** Enumerates all active media sessions (`Spotify`, `Apple Music`, `Google Chrome`, `Microsoft Edge`, etc.). Users can pin a preferred app in **Settings**, or let Cadennce automatically pick the currently `Playing` session (falling back to `Paused`).
- **Metadata & Artwork:** Reads `Title`, `Artist`, `AlbumTitle`, and `Thumbnail` (`IRandomAccessStreamWithContentType`), validates image magic bytes (`PNG`, `JPEG`, `WEBP`), and encodes artwork as a data URL for the frontend.
- **Timeline & Transport:** Reads `PlaybackStatus`, `SupportedControls` (`play`, `pause`, `next`, `previous`, `seek`), and `TimelineProperties`. A lightweight background task (`spawn_session_watcher`) emits `cadennce://media-session-updated` events only when state changes.
- **Compatibility Notes:** Not every player exposes all fields—for example, some browser players omit `AlbumTitle` or disable `seek`. Cadennce checks `Controls` flags and handles missing artwork/metadata gracefully.

---

## 3. LRCLIB & SQLite Caching (`src/services/lyrics/`, `src-tauri/src/cache/`)

- **LRCLIB (`https://lrclib.net/api`):**
  1. Queries `/api/get` with exact `track_name`, `artist_name`, `album_name`, and `duration`.
  2. Falls back to `/api/search` with strict title, artist, and duration (`±12s`) verification to prevent mismatched lyrics.
  3. Parses retrieved `syncedLyrics` (Enhanced LRC or standard LRC) or `plainLyrics` through `parseLrc()`, preserving honest `timingPrecision` (`word`, `estimated`, or `unsynchronized`).
- **SQLite Cache (`cadennce_cache.db`):**
  - Stores lyrics records (`7-day` TTL for hits, `6-hour` TTL for misses) and user `preferred_music_app` preferences in the OS app data directory.

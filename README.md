# Cadennce

**Feel every word. See every beat.**

Cadennce is an open-source Windows desktop music companion built with **Tauri 2**, **Rust**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **GSAP**. It transforms music playback into an expressive visual experience through synchronized animated lyrics, a transparent desktop overlay, and an immersive full-screen mode.

---

## Architecture Overview

Cadennce separates its core concerns into independent, testable layers:

- **Native Layer (`src-tauri/src/`)**
  - `music/` — Music provider abstraction (Windows GSMTC integration in Milestone 4).
  - `windows/` — Borderless transparent desktop overlay, multi-monitor geometry, and click-through window management (Milestone 3).
  - `settings/` — Local persistence backed by SQLite.
  - `commands/` — Typed Tauri IPC bridge to the React frontend.
- **Timeline & Lyrics Engine (`src/engines/`)**
  - `lyrics/` — LRC parsing, word-level timing, and active-line/upcoming-line resolution independent of UI.
  - `playback/` — Playback position clock, pause/resume, seek, and speed adjustment.
  - `animation/` — Shared configuration & timing curves for the 6 lyric animation styles.
- **Presentation (`src/components/`, `src/pages/`, `src/themes/`)**
  - Six independent lyric animation renderers (`KaraokeGlow`, `KineticTypography`, `CinematicFade`, `WordBounce`, `LiquidGlass`, `Typewriter`).
  - Seven application experiences: Home (Now Playing), Lyrics Studio, Animation Gallery, Desktop Overlay Settings, Immersive Mode, Appearance & Themes, and General Settings.

---

## Development Milestones

- [x] **Milestone 1 — Foundation**: Project setup, Tauri 2 + React + TypeScript architecture, design system, application shell, navigation, and Lyrics Studio v1 with sample data.
- [ ] **Milestone 2 — Lyrics Engine**: Full LRC parser, timeline synchronization engine, and all six GSAP/Framer Motion lyric animation components.
- [ ] **Milestone 3 — Desktop Experience**: Transparent borderless overlay window, always-on-top, multi-monitor support, and Win32 click-through.
- [ ] **Milestone 4 — Real Music Integration**: Windows GSMTC media session detection (Spotify, Apple Music, browsers) and LRCLIB lyrics provider with local SQLite cache.
- [ ] **Milestone 5 — Immersive Experience**: Full-screen companion mode, album-art-driven dynamic backgrounds, clock/date, and final polish.

---

## Prerequisites & Local Development

### Frontend-only (UI & Lyrics Studio)
- **Node.js** 20+ and **npm** 10+

```bash
npm install
npm run dev
```

### Full Desktop App (Tauri 2 + Rust on Windows)
- **Rust** (`rustup` stable toolchain)
- **Microsoft Visual Studio C++ Build Tools** (MSVC + Windows 10/11 SDK)
- **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11)

```bash
npm run tauri dev
```

---

## License

MIT — see [LICENSE](./LICENSE).

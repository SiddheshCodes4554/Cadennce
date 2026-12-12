<h1 align="center">
  <img src="docs/design-review/cadennce-banner.svg" width="100%" alt="Cadennce — Feel every word. See every beat.">
</h1>

<p align="center">
  <strong>Synced lyrics and a spinning record for the music already playing on your desktop.</strong>
</p>

<p align="center">
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.exe"><img alt="Download for Windows x64" src="https://img.shields.io/badge/Windows_x64-Download_.exe-ff8056?style=for-the-badge&amp;labelColor=201c1b"></a>
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.dmg"><img alt="Download for macOS Universal" src="https://img.shields.io/badge/macOS_Universal-Download_.dmg-d8d0c5?style=for-the-badge&amp;labelColor=201c1b"></a>
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.deb"><img alt="Download experimental Debian and Ubuntu package" src="https://img.shields.io/badge/Linux_preview-Download_.deb-fcc27c?style=for-the-badge&amp;labelColor=201c1b"></a>
</p>

<p align="center">
  <a href="#get-started">Get started</a> &nbsp; · &nbsp;
  <a href="#lyrics-studio">Lyrics Studio</a> &nbsp; · &nbsp;
  <a href="#vinyl">Vinyl</a> &nbsp; · &nbsp;
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases">Releases</a> &nbsp; · &nbsp;
  <a href="#development">Development</a>
</p>

![Now Playing with the Kinetic Editorial style highlighting a word from Midnight Echoes](docs/design-review/now-playing.png)

Keep listening in Spotify, VLC, or a browser. Cadennce follows the track your player shares with the desktop. Follow the words as they light up, keep a line above your work in a Windows overlay, or give the whole screen to a turntable.

## Get started

| Platform | Download | Installation |
| --- | --- | --- |
| Windows x64 | [cadennce.exe](https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.exe) | Run the portable executable. Requires Microsoft Edge WebView2. |
| macOS (Apple Silicon & Intel) | [cadennce.dmg](https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.dmg) | Open the disk image and drag **Cadennce** to Applications. Supports Spotify and Apple Music. |
| Debian / Ubuntu · experimental | [cadennce.deb](https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.deb) | From the download folder, run `sudo apt install ./cadennce.deb`, then open Cadennce from the app menu. |

1. Start a song in a player that shares a Windows media session or a Linux MPRIS session.
2. Open **Now Playing**. If several players are running, pick one under **Settings → Playback & lyrics → Preferred Music App**.
3. Press **F11** to go immersive. Choose a lyrics layout or **Vinyl fullscreen** from the layout menu.

Want to try the visuals without playing music? Choose **Dev Simulator** in playback settings. The screenshots on this page use the built-in sample tracks.

> **Linux preview** needs WebKitGTK 4.1 (2.44 or newer) and a PulseAudio or PipeWire Pulse server for volume. The package and adapter have been checked with simulated devices. Live Linux playback still needs desktop testing. The floating overlay is Windows-only.

## Lyrics Studio

Compare six styles on the same passage in **Gallery**. Open **Lyrics Studio** to replay a tricky phrase, adjust the type and motion, and see how the words fit a different frame.

| Style gallery | Studio preview |
| :---: | :---: |
| [![Six typography styles on the same word](docs/design-review/gallery.png)](docs/design-review/gallery.png) | [![Lyrics Studio with a timed sample and typography controls](docs/design-review/studio.png)](docs/design-review/studio.png) |

**Timing depends on the recording.** Cadennce can follow individual words when the provider supplies their timestamps. Other tracks may have line timing, plain lyrics, or no match. The app looks up lyrics using track metadata through LRCLIB and Better Lyrics. Choosing **Translate to English** can send lyric text to Google Translate when a translation is missing.

## Vinyl

![Fullscreen walnut turntable playing Midnight Echoes with playback and volume controls](docs/design-review/vinyl.png)

The record turns at 33⅓ RPM with the cover art at its center. Pause to lift the arm, or switch from the framed player to a full-screen deck. Available transport controls depend on the connected player. **Volume and mute affect all apps on the default output.**

<details>
<summary><strong>Immersive keyboard shortcuts</strong></summary>

| Key | Action |
| --- | --- |
| F11 / Esc | Toggle immersive mode / return to Now Playing |
| Space | Play or pause |
| ← / → | Seek five seconds when supported |
| C | Cycle layouts |
| S | Cycle lyric styles in a lyrics layout |

</details>

## Development

The React and TypeScript frontend runs in Tauri 2 on Windows and a Python GTK/WebKit host on Linux. Use a current Node.js LTS release and npm.

```sh
npm ci
npm run dev
```

The browser preview uses the simulator. Run `npm run typecheck` and `npm test` before opening a pull request.

<details>
<summary><strong>Build the desktop packages</strong></summary>

**Windows** needs stable Rust, Visual Studio C++ Build Tools, the Windows SDK, and WebView2.

```sh
npm run tauri dev
npm run tauri build -- --no-bundle
```

The portable app is written to `src-tauri/target/release/cadennce.exe`.

**macOS** needs Xcode Command Line Tools and stable Rust (`aarch64-apple-darwin` and `x86_64-apple-darwin` targets for universal builds).

```sh
npm run tauri build -- --target universal-apple-darwin --bundles dmg
```

The disk image is written to `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`.

**Linux** needs Python 3.9+ to package the app. Install the resulting package with apt to resolve the desktop dependencies.

```sh
python3 -B linux/test_playback.py
npm run build:linux
```

The Debian package is written to `src-tauri/target/release/bundle/deb/`.

</details>

## Contributing

[Report a bug](https://github.com/SiddheshCodes4554/Cadennce/issues/new) or open a pull request. For a timing issue, include the track and artist, player, OS, and the timestamp where the words drift. For a layout issue, include the window size and a screenshot.

[MIT license](LICENSE) · Cadennce contributors

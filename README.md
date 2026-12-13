<h1 align="center">
  <img src="docs/design-review/cadennce-banner.svg" width="100%" alt="Cadennce — Feel every word. See every beat.">
</h1>

<p align="center">
  <strong>Synced lyrics and a spinning record for the music already playing on your desktop.</strong>
</p>

<p align="center">
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases/latest"><img alt="Windows downloads" src="https://img.shields.io/badge/Windows_x64-Downloads-ff8056?style=for-the-badge&amp;labelColor=201c1b"></a>
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases/latest"><img alt="Download for macOS Universal" src="https://img.shields.io/badge/macOS_Universal-Downloads-d8d0c5?style=for-the-badge&amp;labelColor=201c1b"></a>
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.deb"><img alt="Download experimental Debian and Ubuntu package" src="https://img.shields.io/badge/Linux_preview-Download_.deb-fcc27c?style=for-the-badge&amp;labelColor=201c1b"></a>
</p>

<p align="center">
  <a href="#get-started">Get started</a> &nbsp; · &nbsp;
  <a href="#updating-cadennce">Updates</a> &nbsp; · &nbsp;
  <a href="#lyrics-studio">Lyrics Studio</a> &nbsp; · &nbsp;
  <a href="#vinyl">Vinyl</a> &nbsp; · &nbsp;
  <a href="https://github.com/SiddheshCodes4554/Cadennce/releases">Releases</a> &nbsp; · &nbsp;
  <a href="#development">Development</a>
</p>

![Now Playing with the Kinetic Editorial style highlighting a word from Midnight Echoes](docs/design-review/now-playing.png)

Keep listening in Spotify, VLC, or a browser. Cadennce follows the track your player shares with the desktop. Follow the words as they light up, keep a line above your work in a Windows overlay, or give the whole screen to a turntable.

## Get started

[**Open the latest release**](https://github.com/SiddheshCodes4554/Cadennce/releases/latest) and choose a file under **Assets**. The **0.2.0** source adds Windows and Mac setup wizards and in-app updates. If the release still shows **0.1.0**, use the portable Windows app, Mac disk image or Linux package. That version needs one manual upgrade to get the updater.

| System | Guided installation | Other downloads |
| --- | --- | --- |
| Windows x64 | **Cadennce-Setup.exe** · 0.2.0+ | [Portable .exe](https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.exe) |
| macOS · Apple Silicon and Intel | **Cadennce-Setup.pkg** · 0.2.0+ | [Drag-and-drop .dmg](https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.dmg) |
| Debian and Ubuntu · preview | [**cadennce.deb**](https://github.com/SiddheshCodes4554/Cadennce/releases/latest/download/cadennce.deb) | Open with your package manager or use apt |

<p align="center">
  <img src="docs/design-review/windows-setup.png" width="680" alt="Windows setup showing the vinyl artwork, per-user installation folder and optional desktop shortcut">
</p>

<details>
<summary><strong>Windows · Install once and launch from Start</strong></summary>

Close any running portable copy. Run **Cadennce-Setup.exe**, choose whether to add a desktop shortcut, then select **Install Cadennce**. Select **Open Cadennce** when setup finishes. If prompted, install Microsoft Edge WebView2 first.

Setup installs to `%LOCALAPPDATA%\Programs\Cadennce` for your account. Use the Start menu shortcut to keep updating that copy. To uninstall, open **Settings → Apps → Installed apps** and find Cadennce. Your settings and lyrics cache stay on this PC.

</details>

<details>
<summary><strong>macOS · Choose the installer or disk image</strong></summary>

### If your Mac says “Apple could not verify”

Cadennce v0.2.0 has no Apple Developer ID signature or notarization. Both Mac downloads can trigger this warning. It means Apple couldn't verify the software. It doesn't establish whether the file is safe.

1. Choose **Done**. Confirm that you downloaded the file from the [official v0.2.0 release](https://github.com/SiddheshCodes4554/Cadennce/releases/tag/v0.2.0).
2. In Terminal, run `shasum -a 256 ~/Downloads/Cadennce-Setup.pkg` or `shasum -a 256 ~/Downloads/cadennce.dmg`. Compare the entire result with the matching entry in [SHA256SUMS](https://github.com/SiddheshCodes4554/Cadennce/releases/download/v0.2.0/SHA256SUMS). A match confirms the file is unchanged, not that it is safe.
3. **Stop** if the checksum differs, the file is reported as damaged, a scanner identifies malware, or you're unsure about the source. Otherwise, if you trust the download and accept the risk, Apple's [illustrated guide](https://support.apple.com/en-us/102445) explains the **Open Anyway** option for this file in **System Settings → Privacy & Security**. Leave Gatekeeper enabled.

```mermaid
flowchart TD
  A[Mac cannot verify the download] --> B[Choose Done and verify the source and checksum]
  B --> C{File matches and you trust it?}
  C -->|No or unsure| D[Stop installation]
  C -->|Yes| E{Damage or malware alert?}
  E -->|Yes| D
  E -->|No| F[Review Apple's instructions for this file]
```

### Install Cadennce

Quit Cadennce. Open **Cadennce-Setup.pkg** and follow the installer. In Finder, choose **Go → Home → Applications** to open Cadennce. The package targets `~/Applications` so updates can replace the app in place.

Prefer the disk image? Open **cadennce.dmg**, drag Cadennce to a writable Applications folder and eject the image before launching. Keep one copy to avoid opening an older version. To uninstall, quit and move the app to Trash.

</details>

<details>
<summary><strong>Debian / Ubuntu · Install with your software manager or apt</strong></summary>

Open **cadennce.deb** in your graphical package manager and choose **Install**. Alternatively, run this from the folder containing the download.

```sh
sudo apt install ./cadennce.deb
```

Open **Cadennce** from the application menu. Use `sudo apt remove cadennce` to uninstall. The Linux preview needs WebKitGTK 4.1 (2.44 or newer) and a PulseAudio or PipeWire Pulse server for volume. Live Linux playback still needs desktop testing.

</details>

### Your first track

1. Play a song in a Windows media player, Spotify or Music on macOS, or an MPRIS player on Linux.
2. Open **Now Playing**. If several players are running, choose **Settings → Playback & lyrics → Preferred Music App**.
3. Press **F11** for immersive mode. Pick a lyrics layout or **Vinyl fullscreen**.

Try **Dev Simulator** in playback settings to explore the sample tracks shown here. The floating desktop overlay is Windows-only.

### Updating Cadennce

In **0.2.0 and later**, open **Settings → Playback & lyrics → App updates** and select **Check for updates**. When a newer stable release appears, select **Update and restart**. Your settings and lyrics cache stay in place.

- Cadennce checks on launch and every six hours. You can switch off automatic checks and keep checking manually.
- Windows and macOS need a writable app folder. On Linux, approve the system installation prompt.
- Cadennce verifies file size and SHA-256 against GitHub release metadata over HTTPS. It does not independently verify a publisher signature.

### Checking an installer

Use the [official releases](https://github.com/SiddheshCodes4554/Cadennce/releases). If a scanner reports a threat, stop and keep the file quarantined. An unfamiliar publisher warning alone does not identify a specific threat. Check the [download verification guide](docs/release-verification.md) for checksums, GitHub attestations and reporting instructions. Older releases may lack these checks.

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

The React and TypeScript frontend runs in Tauri 2 on Windows and macOS and a Python GTK/WebKit host on Linux. Use a current Node.js LTS release and npm.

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
npm run build:setup
```

The setup build also needs PowerShell 7 and the Windows .NET Framework 4.x compiler. It tests installation, repair and removal in an isolated directory. The installer is written to `src-tauri/target/release/bundle/setup/Cadennce-Setup.exe`. The portable app is written to `src-tauri/target/release/cadennce.exe`.

**macOS** needs Xcode Command Line Tools and stable Rust (`aarch64-apple-darwin` and `x86_64-apple-darwin` targets for universal builds).

```sh
npm run build:macos
```

The build uses Python 3, `pkgbuild` and `productbuild`. Find `pkg/Cadennce-Setup.pkg` and the disk image under `src-tauri/target/universal-apple-darwin/release/bundle/`. The updater still uses the disk image. See [release signing](docs/release-verification.md) for the Windows and macOS credentials.

**Linux** needs Python 3.9+ to package the app. Install the resulting package with apt to resolve the desktop dependencies.

```sh
python3 -B -m unittest discover -s linux
npm run build:linux
```

The Debian package is written to `src-tauri/target/release/bundle/deb/`.

### Publishing an update

1. Set the same higher version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`. Refresh both lockfiles and commit the changes.
2. Push a new matching tag such as `v0.2.1`. Release Builds tests the tagged code and prepares a GitHub draft with `Cadennce-Setup.exe`, `cadennce.exe`, `cadennce.dmg` and `cadennce.deb`.
3. Review and test all five packages. Publish the draft as the latest stable release. Ordinary commits, drafts and prereleases don't trigger an update. Keep the filenames unchanged and use a new version for each release.

</details>

## Contributing

[Report a bug](https://github.com/SiddheshCodes4554/Cadennce/issues/new) or open a pull request. For a timing issue, include the track and artist, player, OS, and the timestamp where the words drift. For a layout issue, include the window size and a screenshot.

[MIT license](LICENSE) · Cadennce contributors

# Phase 8 · Live Lyrics Lab architecture

The existing Tauri WebView, GSMTC watcher, playback clock, LRCLIB cache, synchronized renderer and overlay continue to own production lyrics. The Windows capture sidecar and a separate local Lyrics Lab keep experimental transcripts out of production.

1. The Rust sidecar opens the default Windows render endpoint in WASAPI shared loopback mode. WASAPI downmixes and resamples to mono 16 kHz floating-point PCM. Packets carry the first frame's QPC time, discontinuity flags and endpoint generation. A bounded handoff protects the capture thread from inference stalls. Endpoint changes restart the stream.
2. The Lab reads either loopback packets or a streaming FFmpeg decoder. The file decoder supports FFmpeg-readable local formats including WAV, MP3, FLAC and Ogg. A file offset requires no decode from the beginning at the application layer.
3. The coordinator keeps a sample-indexed rolling window. Chunks overlap and retain absolute source offsets. Capture gaps and playback discontinuities reset the window and its provisional results. WASAPI capture time and media time have separate meanings. An optional GSMTC anchor describes the selected session approximately. The system mix has no verified session attribution.
4. A persistent local faster-whisper model estimates timestamped words and confidence. Model and alignment interfaces are independent. Words without timestamps are retained at phrase level with missing alignment. The coordinator revises the overlap and confirms words after they leave it. Confidence is a model score, not a calibrated probability of correctness.
5. The version 1 diagnostic stream contains capture/file offsets, optional approximate media positions, source, language, alignment and provisional state. It reports queue drops, inference time and elapsed processing time. The terminal interface is the initial development UI. Audio and provisional lyrics are not persisted. A later cache can persist user-reviewed text independently of LRCLIB.

## Model and capture choices

Native WASAPI exposes packet QPC time and invalidation directly. A PortAudio wrapper would add a second native dependency. Default endpoint capture includes all audible applications on that endpoint. Microsoft process loopback is a future option once a player process can be attributed reliably to a GSMTC session.

Faster-whisper runs multilingual Whisper through CTranslate2. Use a local multilingual small model and CPU int8 as the baseline, with explicit CUDA int8/float16 selection for the RTX 4060. Upstream benchmarks describe speech throughput, not singing accuracy. Whisper's Hindi and Marathi language tokens do not establish accuracy on either language. WhisperX supplies separate language-dependent forced alignment, adds PyTorch and per-language model dependencies, and needs evaluation on singing before adoption. Demucs is optional separation with a second inference pass and extra latency and memory. Lyrics-specific systems such as LyricWhiz demonstrate an evaluation direction but require separate review of runtime dependencies, weights and licenses before offline deployment. Whisper, faster-whisper and Demucs source are MIT. WhisperX is BSD-2-Clause. Verify individual model weight terms separately.

- Microsoft WASAPI https://learn.microsoft.com/en-us/windows/win32/coreaudio/loopback-recording
- Packet timestamps https://learn.microsoft.com/en-us/windows/win32/api/audioclient/nf-audioclient-iaudiocaptureclient-getbuffer
- Faster-whisper https://github.com/SYSTRAN/faster-whisper
- Whisper https://github.com/openai/whisper
- WhisperX https://github.com/m-bain/whisperX
- Demucs https://github.com/facebookresearch/demucs

## Run the development interface

Use Python 3.10 or later, a current Windows shared-mode render endpoint, and FFmpeg on PATH for local files. Install the requirements in a Python virtual environment. Provision a local CTranslate2 multilingual Whisper model directory with its tokenizer before running offline. Example commands from the repository root:

```powershell
cargo build --manifest-path src-tauri/Cargo.toml --bin cadennce-capture
python -m pip install -r tools/live_lyrics/requirements.txt
python tools/live_lyrics/lab.py --file C:/audio/song.flac --offset 155 --seconds 20 --model C:/models/faster-whisper-small --language hi
python tools/live_lyrics/lab.py --system --gsmtc --seconds 30 --model C:/models/faster-whisper-small --device cuda
```

Use **--probe** in place of **--model** for capture, buffering and decode checks. The commands print JSON Lines in the terminal. Each chunk includes phrases and words when inference is enabled. CPU int8 is the default. CUDA requires the CUDA and cuDNN versions supported by the installed CTranslate2 build. Language can autodetect or be pinned to English, Hindi or Marathi. Use **--seconds** to bound a run or Ctrl+C to stop. Capture packets are local sidecar IPC and are neither written to disk by the lab nor sent over the network.

A reproducible audio fixture can be generated and played without a model:

```powershell
ffmpeg -f lavfi -i "sine=frequency=440:sample_rate=44100:duration=7" -af "volume=0.14" -ac 2 probe.wav
python tools/live_lyrics/lab.py --probe --file probe.wav --offset 2 --seconds 4 --window 2 --overlap 0.5
# Start the next command, then play probe.wav in a Windows player on the default output.
python tools/live_lyrics/lab.py --probe --system --seconds 10 --window 2 --overlap 0.5
python -m unittest discover -s tools/live_lyrics -v
```

For singing evaluation, [this CC0 unaccompanied Auld Lang Syne recording](https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg) supplies a repeatable first reference. Follow it with licensed English, Hindi and Marathi singing over accompaniment. Collect reference text and independently annotated timestamps. Report word error rate, alignment error and latency separately by language and arrangement. The generated tone validates acquisition only.

## Version 1 output

Chunk start and end use file offset or the Windows packet QPC domain. Each word has text, start and end, model confidence, source, language, alignment and provisional or confirmed status. The phrase includes optional vocal source and mean available word confidence. Missing intervals are null. The approximate media coordinates derive from the optional sampled GSMTC anchor. Confirmed means the result has moved past the overlap, independently of accuracy or confidence. The bounded array of confirmed words is a recent snapshot. A consumer can key results by epoch and times. During analog or Bluetooth output, endpoint packet timestamps can lead audible delivery, so packet-arrival-to-result measures lab processing and queueing from receipt of the final packet, excluding acquisition of the window itself.

## Measured prototype results

- WASAPI captured a tone played through Windows SoundPlayer. A 15-second run captured 14.84 seconds over 1,484 packets, producing seven windows with one expected initialization reset and zero reported native queue drops. Three-second windows overlapped by one second. Full windows took 2.19–8.45 ms to process with inference disabled. Final-packet receipt to result was 2.28–8.63 ms. The lab and capture helper peaked at 17.8 and 11.7 MiB working set respectively. This was one default endpoint on one Windows machine.
- FFmpeg streamed a 44.1 kHz stereo WAV as 16 kHz mono. Decoding four seconds from offset 2 produced 2.0–4.0, 3.5–5.5, and 5.0–6.0 second windows. There were no discontinuities. The same offset test also exercised MP3 and FLAC.
- The host reported an NVIDIA RTX 4060 Laptop GPU with 8,188 MiB. PyPI and Hugging Face hostnames did not resolve in the execution environment. No compatible local inference package or model weights were available. CPU/CUDA inference, singing transcript output, lyric accuracy, model latency and inference VRAM remain unverified. The successful capture/decoder metrics exclude transcription.
- Automated tests cover overlap, sample continuity, start-from-middle, pause/resume, seek and track change, simulated device disconnection, format conversion, duplicates, silence and missing timestamps. The physical device switch and live GSMTC seeking/rate changes still need hardware/player validation. The lab estimates speed from successive GSMTC observations. Endpoint capture attributes neither processes nor vocal sources and can include unrelated sound.
- Source files are the Rust helper in src-tauri/src/bin, its Cargo settings and GSMTC snapshot wrapper, and the decoder, lab coordinator, model backend and tests in tools/live_lyrics. The existing LRCLIB and SQLite paths remain in production. There is no live transcript cache in this milestone.

## Build checks

The existing frontend suite passed all 36 tests, TypeScript passed, and the production frontend built with its existing bundle-size warning. Cargo check, the debug build of both binaries and the Cargo test command passed. The seven Python tests include a deterministic injected-model test for the versioned output contract. Its words and confidence are test data.

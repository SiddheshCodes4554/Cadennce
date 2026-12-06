#[cfg(windows)]
mod capture {
    use base64::{engine::general_purpose::STANDARD, Engine};
    use serde_json::json;
    use std::{
        io::{self, Read, Write},
        slice,
        sync::{
            atomic::{AtomicBool, Ordering::Relaxed},
            mpsc::{sync_channel, SyncSender},
            Arc,
        },
        thread,
        time::{Duration, Instant},
    };
    use windows::Win32::{
        Media::Audio::*,
        System::{Com::*, Performance::{QueryPerformanceCounter, QueryPerformanceFrequency}},
    };

    fn qpc_ms() -> windows::core::Result<f64> {
        let (mut now, mut frequency) = (0, 0);
        unsafe {
            QueryPerformanceCounter(&mut now)?;
            QueryPerformanceFrequency(&mut frequency)?;
        }
        Ok(now as f64 * 1000.0 / frequency as f64)
    }

    unsafe fn endpoint_id(device: &IMMDevice) -> windows::core::Result<String> {
        let id = device.GetId()?;
        let text = id.to_string();
        CoTaskMemFree(Some(id.0.cast()));
        text.map_err(Into::into)
    }

    unsafe fn stream(
        tx: &SyncSender<serde_json::Value>,
        generation: u64,
        stopped: &AtomicBool,
    ) -> windows::core::Result<()> {
        let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
        let device = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?;
        let id = endpoint_id(&device)?;
        let client: IAudioClient = device.Activate(CLSCTX_ALL, None)?;
        // WAVE_FORMAT_IEEE_FLOAT, mono, 16 kHz.
        let format = WAVEFORMATEX {
            wFormatTag: 3, nChannels: 1, nSamplesPerSec: 16_000, nAvgBytesPerSec: 64_000,
            nBlockAlign: 4, wBitsPerSample: 32, cbSize: 0,
        };
        client.Initialize(
            AUDCLNT_SHAREMODE_SHARED,
            AUDCLNT_STREAMFLAGS_LOOPBACK | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM |
                AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY,
            2_000_000, 0, &format, None,
        )?;
        let capture: IAudioCaptureClient = client.GetService()?;
        client.Start()?;
        let _ = tx.try_send(json!({"type":"endpoint","generation":generation,"state":"capturing"}));
        let result = (|| {
            let mut checked = Instant::now();
            let mut dropped = 0;
            while !stopped.load(Relaxed) {
                if checked.elapsed() >= Duration::from_millis(500) {
                    let current = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?;
                    if endpoint_id(&current)? != id { break; }
                    checked = Instant::now();
                }
                while capture.GetNextPacketSize()? > 0 {
                    let (mut data, mut frames, mut flags, mut qpc) = (std::ptr::null_mut(), 0, 0, 0);
                    capture.GetBuffer(&mut data, &mut frames, &mut flags, None, Some(&mut qpc))?;
                    let pcm = if flags & 2 != 0 || data.is_null() {
                        vec![0; frames as usize * 4]
                    } else {
                        slice::from_raw_parts(data, frames as usize * 4).to_vec()
                    };
                    capture.ReleaseBuffer(frames)?;
                    if frames == 0 { continue; }
                    let sent = tx.try_send(json!({
                        "type":"audio", "generation":generation, "qpcMs": qpc as f64 / 10_000.0,
                        "flags":flags, "dropped":dropped, "pcm":STANDARD.encode(pcm)
                    }));
                    dropped = if sent.is_ok() { 0 } else { dropped + 1 };
                }
                thread::sleep(Duration::from_millis(5));
            }
            Ok(())
        })();
        let _ = client.Stop();
        result
    }

    pub fn run() -> io::Result<()> {
        let (tx, rx) = sync_channel(128);
        let stopped = Arc::new(AtomicBool::new(false));
        if std::env::args().any(|arg| arg == "--stdin-stop") {
            let signal = stopped.clone();
            thread::spawn(move || {
                let _ = io::stdin().read(&mut [0]);
                signal.store(true, Relaxed);
            });
        }
        if std::env::args().any(|arg| arg == "--gsmtc") {
            let anchors = tx.clone();
            let signal = stopped.clone();
            thread::spawn(move || while !signal.load(Relaxed) {
                let snapshot = cadennce_lib::music::gsmtc::sample_default_session();
                if let Ok(now) = qpc_ms() {
                    let _ = anchors.try_send(json!({
                        "type":"anchor","qpcMs":now,"connected":snapshot.connected,
                        "track":[snapshot.app_id,snapshot.title,snapshot.artist,snapshot.album],
                        "status":snapshot.status,"positionMs":snapshot.position_ms,
                    }));
                }
                thread::sleep(Duration::from_millis(350));
            });
        }
        thread::spawn(move || {
            unsafe {
                if let Err(error) = CoInitializeEx(None, COINIT_MULTITHREADED).ok() {
                    let _ = tx.try_send(json!({"type":"fatal","message":error.to_string()}));
                    return;
                }
                for generation in 0.. {
                    if stopped.load(Relaxed) { break; }
                    let result = stream(&tx, generation, &stopped);
                    if stopped.load(Relaxed) { break; }
                    let _ = tx.try_send(json!({
                        "type":"endpoint","generation":generation,"state":"reconnecting",
                        "message":result.err().map(|error|error.to_string()),
                    }));
                    thread::sleep(Duration::from_millis(750));
                }
                CoUninitialize();
            }
        });
        let mut output = io::BufWriter::new(io::stdout().lock());
        for packet in rx {
            serde_json::to_writer(&mut output, &packet)?;
            writeln!(output)?;
            output.flush()?;
            if packet["type"] == "fatal" { break; }
        }
        Ok(())
    }
}

fn main() -> std::io::Result<()> {
    #[cfg(windows)]
    return capture::run();
    #[cfg(not(windows))]
    Err(std::io::Error::other("WASAPI capture requires Windows"))
}

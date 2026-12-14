#[cfg(windows)]
mod capture {
    use base64::{engine::general_purpose::STANDARD, Engine};
    use serde_json::json;
    use std::{
        io::{self, Read, Write},
        sync::{
            atomic::{AtomicBool, Ordering::Relaxed},
            mpsc::sync_channel,
            Arc,
        },
        thread,
        time::{Duration, Instant},
    };
    use windows::Win32::{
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
                    let mut dropped = 0;
                    let result = cadennce_lib::loopback::stream(|| stopped.load(Relaxed), |packet| {
                        if let Some((pcm, qpc, flags)) = packet {
                            let sent = tx.try_send(json!({
                                "type":"audio", "generation":generation, "qpcMs":qpc as f64 / 10_000.0,
                                "flags":flags, "dropped":dropped, "pcm":STANDARD.encode(pcm)
                            }));
                            dropped = if sent.is_ok() { 0 } else { dropped + 1 };
                        } else {
                            let _ = tx.try_send(json!({"type":"endpoint","generation":generation,"state":"capturing"}));
                        }
                    });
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

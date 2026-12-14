use serde::Serialize;
use std::time::{Duration, Instant};

#[derive(Clone, Default, Serialize)]
pub struct Frame {
    level: f32,
    bands: [f32; 32],
    beat: f32,
    state: &'static str,
}

#[cfg(any(windows, test))]
#[derive(Default)]
struct Meter {
    bass: f32,
    previous: f32,
    pulse: f32,
    cooldown: u8,
}

#[cfg(any(windows, test))]
impl Meter {
    // 32 ms Hann-windowed radix-2 FFT at the loopback stream's 16 kHz.
    fn measure(&mut self, samples: &[f32; 512]) -> Frame {
        use std::f32::consts::TAU;
        let mut real = [0.0; 512];
        let mut imag = [0.0; 512];
        let mut power = 0.0;
        for (i, &x) in samples.iter().enumerate() {
            power += x * x;
            real[i.reverse_bits() >> (usize::BITS - 9)] =
                x * (0.5 - 0.5 * (TAU * i as f32 / 511.0).cos());
        }
        for stage in 1..=9 {
            let size = 1 << stage;
            for j in 0..size / 2 {
                let (sin, cos) = (-TAU * j as f32 / size as f32).sin_cos();
                for k in (j..512).step_by(size) {
                    let h = k + size / 2;
                    let a = real[h] * cos - imag[h] * sin;
                    let b = real[h] * sin + imag[h] * cos;
                    real[h] = real[k] - a;
                    imag[h] = imag[k] - b;
                    real[k] += a;
                    imag[k] += b;
                }
            }
        }
        let mut bands = [0f32; 32];
        let mut bass = 0f32;
        for i in 1..256 {
            let mag = (real[i] * real[i] + imag[i] * imag[i]).sqrt() / 128.0;
            let bin = (((i as f32 + 5.0) / 6.0).ln() * 8.48) as usize;
            bands[bin] = bands[bin].max(mag);
            if i <= 6 {
                bass += mag;
            }
        }
        self.pulse *= 0.79;
        if self.cooldown == 0 && bass > self.previous * 1.18 && bass > self.bass * 1.65 + 0.018 {
            self.pulse = 1.0;
            self.cooldown = 6;
        }
        self.cooldown = self.cooldown.saturating_sub(1);
        self.previous = bass;
        self.bass += (bass - self.bass) * 0.12;
        Frame {
            level: (power / 512.0).sqrt(),
            bands,
            beat: self.pulse,
            state: "live",
        }
    }
}

#[cfg(windows)]
mod live {
    use super::*;
    use ::windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED};
    use std::sync::Mutex;
    struct Feed {
        requested: Instant,
        updated: Instant,
        frame: Frame,
    }
    static FEED: Mutex<Option<Feed>> = Mutex::new(None);

    // A short lease also stops capture on navigation, a closed webview or a crash.
    pub fn poll() -> Frame {
        let mut slot = FEED.lock().unwrap();
        let now = Instant::now();
        let feed = slot.get_or_insert_with(|| {
            std::thread::spawn(run);
            Feed {
                requested: now,
                updated: now,
                frame: Frame {
                    state: "starting",
                    ..Frame::default()
                },
            }
        });
        feed.requested = now;
        if feed.updated.elapsed() > Duration::from_millis(180) {
            return Frame {
                state: feed.frame.state,
                ..Frame::default()
            };
        }
        feed.frame.clone()
    }
    fn publish(frame: Frame) {
        if let Some(feed) = FEED.lock().unwrap().as_mut() {
            feed.updated = Instant::now();
            feed.frame = frame;
        }
    }
    fn expired() -> bool {
        FEED.lock()
            .unwrap()
            .as_ref()
            .is_none_or(|f| f.requested.elapsed() > Duration::from_millis(900))
    }
    fn run() {
        unsafe {
            let initialized = CoInitializeEx(None, COINIT_MULTITHREADED).ok().is_ok();
            while !expired() {
                let mut samples = [0f32; 512];
                let mut count = 0;
                let mut meter = Meter::default();
                if !initialized
                    || crate::loopback::stream(expired, |packet| {
                        let Some((pcm, _, flags)) = packet else {
                            publish(Frame {
                                state: "live",
                                ..Frame::default()
                            });
                            return;
                        };
                        if flags & 1 != 0 {
                            count = 0;
                        }
                        for bytes in pcm.chunks_exact(4) {
                            let x = f32::from_le_bytes(bytes.try_into().unwrap());
                            samples[count] = if x.is_finite() {
                                x.clamp(-1.0, 1.0)
                            } else {
                                0.0
                            };
                            count += 1;
                            if count == 512 {
                                publish(meter.measure(&samples));
                                count = 0;
                            }
                        }
                    })
                    .is_err()
                {
                    publish(Frame {
                        state: "retry",
                        ..Frame::default()
                    });
                    std::thread::sleep(Duration::from_millis(500));
                }
            }
            if initialized {
                CoUninitialize();
            }
        }
        *FEED.lock().unwrap() = None;
    }
}

#[tauri::command]
pub fn visualizer_frame(window: tauri::Window) -> Result<Frame, String> {
    if window.label() != "main" {
        return Err("Main window only".into());
    }
    #[cfg(windows)]
    return Ok(live::poll());
    #[cfg(not(windows))]
    Err("Live output requires Windows".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn tone(bin: usize, amplitude: f32) -> [f32; 512] {
        std::array::from_fn(|i| {
            amplitude * (std::f32::consts::TAU * (bin * i) as f32 / 512.0).sin()
        })
    }
    #[test]
    fn spectrum_and_volume() {
        let mut m = Meter::default();
        for i in 1..256 {
            let f = m.measure(&tone(i, 0.5));
            assert!((f.level - 0.35355).abs() < 0.001);
            let band = (((i as f32 + 5.0) / 6.0).ln() * 8.48) as usize;
            assert!((f.bands[band] - 0.5).abs() < 0.004);
        }
    }
    #[test]
    fn detects_bass_attacks_and_decays() {
        let mut m = Meter::default();
        assert_eq!(m.measure(&[0.0; 512]).level, 0.0);
        assert_eq!(m.measure(&tone(65, 0.2)).beat, 0.0);
        assert_eq!(m.measure(&tone(3, 0.2)).beat, 1.0);
        for _ in 0..24 {
            assert!(m.measure(&tone(3, 0.2)).beat < 1.0);
        }
        assert!(m.measure(&[0.0; 512]).beat < 0.01);
    }
}

#[cfg(all(test, windows))]
#[test]
#[ignore = "Requires a Windows output playing audio"]
fn live_output_smoke() {
    let mut peak = 0f32;
    let mut state = "";
    for _ in 0..100 {
        let f = live::poll();
        peak = peak.max(f.level);
        state = f.state;
        std::thread::sleep(Duration::from_millis(32));
    }
    println!("Loopback state {state}, maximum RMS {peak}");
    assert_eq!(state, "live");
    assert!(peak > 0.00001);
}

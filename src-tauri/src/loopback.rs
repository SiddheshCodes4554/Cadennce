use ::windows::Win32::{Media::Audio::*, System::Com::*};
use std::{
    slice, thread,
    time::{Duration, Instant},
};
unsafe fn endpoint_id(device: &IMMDevice) -> windows::core::Result<String> {
    let id = device.GetId()?;
    let text = id.to_string();
    CoTaskMemFree(Some(id.0.cast()));
    text.map_err(Into::into)
}

/// Sends None when the device opens, then 16 kHz mono f32 packets, QPC time and flags.
/// # Safety
/// The caller must initialize COM on this thread for the entire capture session.
pub unsafe fn stream(
    stopped: impl Fn() -> bool,
    mut packet: impl FnMut(Option<(Vec<u8>, u64, u32)>),
) -> windows::core::Result<()> {
    let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
    let device = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?;
    let id = endpoint_id(&device)?;
    let client: IAudioClient = device.Activate(CLSCTX_ALL, None)?;
    // WAVE_FORMAT_IEEE_FLOAT, mono, 16 kHz.
    let format = WAVEFORMATEX {
        wFormatTag: 3,
        nChannels: 1,
        nSamplesPerSec: 16_000,
        nAvgBytesPerSec: 64_000,
        nBlockAlign: 4,
        wBitsPerSample: 32,
        cbSize: 0,
    };
    client.Initialize(
        AUDCLNT_SHAREMODE_SHARED,
        AUDCLNT_STREAMFLAGS_LOOPBACK
            | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM
            | AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY,
        2_000_000,
        0,
        &format,
        None,
    )?;
    let capture: IAudioCaptureClient = client.GetService()?;
    client.Start()?;
    packet(None);
    let result = (|| {
        let mut checked = Instant::now();

        while !stopped() {
            if checked.elapsed() >= Duration::from_millis(500) {
                let current = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?;
                if endpoint_id(&current)? != id {
                    break;
                }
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
                if frames == 0 {
                    continue;
                }
                packet(Some((pcm, qpc, flags)));
            }
            thread::sleep(Duration::from_millis(5));
        }
        Ok(())
    })();
    let _ = client.Stop();
    result
}

#[derive(serde::Serialize)]
pub(crate) struct OutputVolume {
    level: u8,
    muted: bool,
}

// GSMTC provides transport controls, but no per-player volume. Bind to the
// default multimedia endpoint on every request so output switches are followed.
#[tauri::command]
pub(crate) async fn output_volume(
    level: Option<u8>,
    muted: Option<bool>,
) -> Result<OutputVolume, String> {
    #[cfg(windows)]
    {
        endpoint(level, muted).map_err(|error| error.to_string())
    }
    #[cfg(target_os = "macos")]
    {
        tokio::task::spawn_blocking(move || macos_volume(level, muted))
            .await
            .map_err(|error| error.to_string())?
    }
    #[cfg(not(any(windows, target_os = "macos")))]
    {
        let _ = (level, muted);
        Err("System audio volume is unavailable on this platform".into())
    }
}

#[cfg(target_os = "macos")]
fn macos_volume(level: Option<u8>, muted: Option<bool>) -> Result<OutputVolume, String> {
    use std::process::Command;

    if let Some(target) = level {
        let clamped = target.min(100);
        let out = Command::new("osascript")
            .args(["-e", &format!("set volume output volume {clamped}")])
            .output()
            .map_err(|e| e.to_string())?;
        if !out.status.success() {
            return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
        }
    }
    if let Some(mute) = muted {
        let state = if mute { "true" } else { "false" };
        let out = Command::new("osascript")
            .args(["-e", &format!("set volume output muted {state}")])
            .output()
            .map_err(|e| e.to_string())?;
        if !out.status.success() {
            return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
        }
    }

    let out = Command::new("osascript")
        .args(["-e", "get volume settings"])
        .output()
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    let text = String::from_utf8_lossy(&out.stdout);
    let mut parsed_level = 0u8;
    let mut parsed_muted = false;
    for part in text.split(',') {
        let part = part.trim();
        if let Some(val) = part.strip_prefix("output volume:") {
            if let Ok(n) = val.trim().parse::<u8>() {
                parsed_level = n.min(100);
            }
        } else if let Some(val) = part.strip_prefix("output muted:") {
            parsed_muted = val.trim() == "true";
        }
    }
    Ok(OutputVolume {
        level: parsed_level,
        muted: parsed_muted,
    })
}

#[cfg(windows)]
fn endpoint(level: Option<u8>, muted: Option<bool>) -> windows::core::Result<OutputVolume> {
    use windows::Win32::{
        Media::Audio::{
            eMultimedia, eRender, Endpoints::IAudioEndpointVolume, IMMDeviceEnumerator,
            MMDeviceEnumerator,
        },
        System::Com::{
            CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL, COINIT_MULTITHREADED,
        },
    };

    // No await between initialization and teardown on this worker thread.
    unsafe {
        CoInitializeEx(None, COINIT_MULTITHREADED).ok()?;
        let result = (|| {
            let devices: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
            let device = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?;
            let volume: IAudioEndpointVolume = device.Activate(CLSCTX_ALL, None)?;
            if let Some(value) = level {
                volume
                    .SetMasterVolumeLevelScalar(value.min(100) as f32 / 100., std::ptr::null())?;
            }
            if let Some(value) = muted {
                volume.SetMute(value, std::ptr::null())?;
            }
            Ok(OutputVolume {
                level: (volume.GetMasterVolumeLevelScalar()? * 100.).round() as u8,
                muted: volume.GetMute()?.as_bool(),
            })
        })();
        CoUninitialize();
        result
    }
}

#[cfg(windows)]
#[test]
#[ignore = "requires an active Windows audio endpoint"]
fn read_default_output() {
    let state = endpoint(None, None).unwrap();
    assert!(state.level <= 100);
}

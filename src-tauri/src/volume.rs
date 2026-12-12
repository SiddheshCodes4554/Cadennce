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
    #[cfg(not(windows))]
    {
        let _ = (level, muted);
        Err("Windows audio unavailable".into())
    }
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

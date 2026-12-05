//! Windows Global System Media Transport Controls (GSMTC) integration.
//!
//! Uses `Windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager`
//! to enumerate active Windows media sessions (Spotify, Apple Music, Chrome, Edge, etc.),
//! extract metadata, validate/encode album artwork, track timeline position, and
//! dispatch transport controls (play, pause, next, previous, seek).

use crate::music::{
    detect_image_mime, friendly_app_name, MediaSessionSnapshot, MusicSessionInfo,
    PlaybackStatus, SupportedControls,
};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use std::sync::Arc;
use tauri::{AppHandle, Emitter};
use tokio::sync::RwLock;

#[derive(Default)]
pub struct GsmtcState {
    pub preferred_app_id: RwLock<Option<String>>,
    pub last_snapshot: RwLock<MediaSessionSnapshot>,
}

#[cfg(target_os = "windows")]
mod win_impl {
    use super::*;
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSession,
        GlobalSystemMediaTransportControlsSessionManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    };
    use windows::Storage::Streams::{Buffer, DataReader, InputStreamOptions};

    fn map_status(
        status: GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    ) -> PlaybackStatus {
        match status {
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing => {
                PlaybackStatus::Playing
            }
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Paused => {
                PlaybackStatus::Paused
            }
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Stopped
            | GlobalSystemMediaTransportControlsSessionPlaybackStatus::Closed => {
                PlaybackStatus::Stopped
            }
            _ => PlaybackStatus::Unknown,
        }
    }

    fn read_thumbnail_data_url(
        session: &GlobalSystemMediaTransportControlsSession,
    ) -> Option<String> {
        let props = session.TryGetMediaPropertiesAsync().ok()?.get().ok()?;
        let thumb_ref = props.Thumbnail().ok()?;
        let stream = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
        let size = stream.Size().ok()? as u32;
        if size == 0 || size > 8 * 1024 * 1024 {
            return None;
        }
        let buffer = Buffer::Create(size).ok()?;
        stream
            .ReadAsync(&buffer, size, InputStreamOptions::None)
            .ok()?
            .get()
            .ok()?;

        let reader = DataReader::FromBuffer(&buffer).ok()?;
        let mut bytes = vec![0u8; size as usize];
        reader.ReadBytes(&mut bytes).ok()?;

        let mime = detect_image_mime(&bytes)?;
        Some(format!("data:{};base64,{}", mime, BASE64.encode(&bytes)))
    }

    fn select_session(
        sessions: &[GlobalSystemMediaTransportControlsSession],
        preferred_app: Option<&str>,
    ) -> Option<GlobalSystemMediaTransportControlsSession> {
        if sessions.is_empty() {
            return None;
        }

        if let Some(pref) = preferred_app {
            let pref_lower = pref.to_lowercase();
            if let Some(found) = sessions.iter().find(|s| {
                s.SourceAppUserModelId()
                    .map(|id| id.to_string().to_lowercase().contains(&pref_lower))
                    .unwrap_or(false)
            }) {
                return Some(found.clone());
            }
        }

        if let Some(playing) = sessions.iter().find(|s| {
            s.GetPlaybackInfo()
                .and_then(|i| i.PlaybackStatus())
                .map(|st| st == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing)
                .unwrap_or(false)
        }) {
            return Some(playing.clone());
        }

        if let Some(paused) = sessions.iter().find(|s| {
            s.GetPlaybackInfo()
                .and_then(|i| i.PlaybackStatus())
                .map(|st| st == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Paused)
                .unwrap_or(false)
        }) {
            return Some(paused.clone());
        }

        Some(sessions[0].clone())
    }

    pub fn capture_snapshot(preferred_app: Option<&str>) -> MediaSessionSnapshot {
        let Ok(manager_op) = GlobalSystemMediaTransportControlsSessionManager::RequestAsync() else {
            return MediaSessionSnapshot::default();
        };
        let Ok(manager) = manager_op.get() else {
            return MediaSessionSnapshot::default();
        };
        let Ok(raw_sessions) = manager.GetSessions() else {
            return MediaSessionSnapshot::default();
        };

        let mut sessions_vec = Vec::new();
        for i in 0..raw_sessions.Size().unwrap_or(0) {
            if let Ok(s) = raw_sessions.GetAt(i) {
                sessions_vec.push(s);
            }
        }

        let selected = select_session(&sessions_vec, preferred_app);
        let selected_id = selected
            .as_ref()
            .and_then(|s| s.SourceAppUserModelId().ok())
            .map(|id| id.to_string());

        let session_infos: Vec<MusicSessionInfo> = sessions_vec
            .iter()
            .filter_map(|s| {
                let app_id = s.SourceAppUserModelId().ok()?.to_string();
                let status = s
                    .GetPlaybackInfo()
                    .and_then(|i| i.PlaybackStatus())
                    .map(map_status)
                    .unwrap_or(PlaybackStatus::Unknown);
                Some(MusicSessionInfo {
                    display_name: friendly_app_name(&app_id),
                    is_active: selected_id.as_deref() == Some(app_id.as_str()),
                    app_id,
                    status,
                })
            })
            .collect();

        let Some(active) = selected else {
            return MediaSessionSnapshot {
                sessions: session_infos,
                ..Default::default()
            };
        };

        let app_id = active.SourceAppUserModelId().ok().map(|s| s.to_string());
        let source_app = app_id.as_deref().map(friendly_app_name);

        let (title, artist, album) = match active.TryGetMediaPropertiesAsync() {
            Ok(op) => match op.get() {
                Ok(props) => (
                    props.Title().ok().map(|s| s.to_string()).filter(|s| !s.is_empty()),
                    props.Artist().ok().map(|s| s.to_string()).filter(|s| !s.is_empty()),
                    props.AlbumTitle().ok().map(|s| s.to_string()).filter(|s| !s.is_empty()),
                ),
                Err(_) => (None, None, None),
            },
            Err(_) => (None, None, None),
        };

        let (status, controls) = match active.GetPlaybackInfo() {
            Ok(info) => {
                let st = info
                    .PlaybackStatus()
                    .map(map_status)
                    .unwrap_or(PlaybackStatus::Unknown);
                let ctrl = info
                    .Controls()
                    .map(|c| SupportedControls {
                        play: c.IsPlayEnabled().unwrap_or(false),
                        pause: c.IsPauseEnabled().unwrap_or(false),
                        next: c.IsNextEnabled().unwrap_or(false),
                        previous: c.IsPreviousEnabled().unwrap_or(false),
                        seek: c.IsPlaybackPositionEnabled().unwrap_or(false),
                    })
                    .unwrap_or_default();
                (st, ctrl)
            }
            Err(_) => (PlaybackStatus::Unknown, SupportedControls::default()),
        };

        let (position_ms, duration_ms) = match active.GetTimelineProperties() {
            Ok(tl) => {
                let pos_100ns = tl.Position().map(|t| t.Duration).unwrap_or(0).max(0) as u64;
                let end_100ns = tl.EndTime().map(|t| t.Duration).unwrap_or(0).max(0) as u64;
                (pos_100ns / 10_000, end_100ns / 10_000)
            }
            Err(_) => (0, 0),
        };

        let artwork_data_url = read_thumbnail_data_url(&active);

        MediaSessionSnapshot {
            connected: true,
            app_id,
            source_app,
            title,
            artist,
            album,
            artwork_data_url,
            status,
            position_ms,
            duration_ms,
            controls,
            sessions: session_infos,
        }
    }

    pub fn send_control(
        preferred_app: Option<&str>,
        action: &str,
        position_ms: Option<u64>,
    ) -> Result<(), String> {
        let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;
        let raw_sessions = manager.GetSessions().map_err(|e| e.to_string())?;
        let mut sessions_vec = Vec::new();
        for i in 0..raw_sessions.Size().unwrap_or(0) {
            if let Ok(s) = raw_sessions.GetAt(i) {
                sessions_vec.push(s);
            }
        }
        let session = select_session(&sessions_vec, preferred_app)
            .ok_or_else(|| "No active Windows media session".to_string())?;

        match action {
            "play" => {
                session
                    .TryPlayAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            "pause" => {
                session
                    .TryPauseAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            "next" => {
                session
                    .TrySkipNextAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            "previous" => {
                session
                    .TrySkipPreviousAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            "seek" => {
                let ms = position_ms.ok_or_else(|| "Missing seek position".to_string())?;
                let ticks = (ms as i64) * 10_000;
                session
                    .TryChangePlaybackPositionAsync(ticks)
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            _ => return Err(format!("Unsupported media control action: {action}")),
        }
        Ok(())
    }
}

#[cfg(not(target_os = "windows"))]
mod win_impl {
    use super::*;

    pub fn capture_snapshot(_preferred_app: Option<&str>) -> MediaSessionSnapshot {
        MediaSessionSnapshot::default()
    }

    pub fn send_control(
        _preferred_app: Option<&str>,
        _action: &str,
        _position_ms: Option<u64>,
    ) -> Result<(), String> {
        Err("Windows GSMTC is only available on Windows".to_string())
    }
}

pub async fn get_snapshot(state: &Arc<GsmtcState>) -> MediaSessionSnapshot {
    let pref = state.preferred_app_id.read().await.clone();
    let snapshot = tokio::task::spawn_blocking(move || win_impl::capture_snapshot(pref.as_deref()))
        .await
        .unwrap_or_default();
    *state.last_snapshot.write().await = snapshot.clone();
    snapshot
}

pub async fn dispatch_control(
    state: &Arc<GsmtcState>,
    action: &str,
    position_ms: Option<u64>,
) -> Result<(), String> {
    let pref = state.preferred_app_id.read().await.clone();
    let action_owned = action.to_string();
    tokio::task::spawn_blocking(move || {
        win_impl::send_control(pref.as_deref(), &action_owned, position_ms)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Spawns a lightweight background watcher that emits `cadennce://media-session-updated`
/// whenever Windows media session metadata, status, or timeline changes.
pub fn spawn_session_watcher(app: AppHandle, state: Arc<GsmtcState>) {
    tauri::async_runtime::spawn(async move {
        let mut last_key = String::new();
        loop {
            let snap = get_snapshot(&state).await;
            let key = format!(
                "{}|{:?}|{:?}|{:?}|{:?}|{}",
                snap.connected,
                snap.app_id,
                snap.title,
                snap.artist,
                snap.status,
                snap.position_ms / 500
            );
            if key != last_key {
                last_key = key;
                let _ = app.emit("cadennce://media-session-updated", &snap);
            }
            let sleep_ms = if snap.status == PlaybackStatus::Playing {
                500
            } else {
                1200
            };
            tokio::time::sleep(std::time::Duration::from_millis(sleep_ms)).await;
        }
    });
}

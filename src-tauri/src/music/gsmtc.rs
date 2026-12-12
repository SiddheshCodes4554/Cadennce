//! Windows Global System Media Transport Controls (GSMTC) integration.
//!
//! Uses `Windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager`
//! to enumerate active Windows media sessions (Spotify, Apple Music, Chrome, Edge, etc.),
//! extract metadata, validate/encode album artwork, track timeline position, and
//! dispatch transport controls (play, pause, next, previous, seek).

use crate::music::{
    MediaSessionSnapshot, MusicSessionInfo, PlaybackStatus, SupportedControls,
};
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
    use crate::music::{detect_image_mime, friendly_app_name};
    use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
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
                let raw_pos_ms = tl.Position().map(|t| t.Duration).unwrap_or(0).max(0) as u64 / 10_000;
                let end_ms = tl.EndTime().map(|t| t.Duration).unwrap_or(0).max(0) as u64 / 10_000;

                // Extrapolate elapsed time since GSMTC LastUpdatedTime when Playing
                // so Spotify / Windows sessions don't lag by 500ms-3000ms.
                let extrapolated = if status == PlaybackStatus::Playing {
                    let last_updated_100ns = tl
                        .LastUpdatedTime()
                        .map(|dt| dt.UniversalTime)
                        .unwrap_or(0);
                    if last_updated_100ns > 0 {
                        let now_unix_100ns = std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .map(|d| d.as_nanos() as i64 / 100)
                            .unwrap_or(0);
                        // Windows FILETIME epoch (1601-01-01) to Unix epoch (1970-01-01) in 100ns ticks
                        const WIN_TO_UNIX_TICKS: i64 = 116_444_736_000_000_000;
                        let now_win_100ns = now_unix_100ns + WIN_TO_UNIX_TICKS;
                        let delta_ms = (now_win_100ns - last_updated_100ns) / 10_000;
                        if delta_ms > 0 && delta_ms < 60_000 {
                            raw_pos_ms.saturating_add(delta_ms as u64)
                        } else {
                            raw_pos_ms
                        }
                    } else {
                        raw_pos_ms
                    }
                } else {
                    raw_pos_ms
                };

                let clamped_pos = if end_ms > 0 {
                    extrapolated.min(end_ms)
                } else {
                    extrapolated
                };
                (clamped_pos, end_ms)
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

#[cfg(target_os = "macos")]
mod win_impl {
    use super::*;
    use std::process::Command;

    const QUERY_JXA: &str = r#"
const se = Application("System Events");
const running = se.processes.name();
const candidates = [
  { proc: "Spotify", appId: "com.spotify.client", displayName: "Spotify" },
  { proc: "Music", appId: "com.apple.Music", displayName: "Apple Music" },
];
const sessions = [];
for (const c of candidates) {
  if (!running.includes(c.proc)) continue;
  try {
    const app = Application(c.proc);
    const rawState = String(app.playerState()).toLowerCase();
    const status = rawState === "playing" ? "playing" : rawState === "paused" ? "paused" : "stopped";
    let track = null;
    if (status === "playing" || status === "paused") {
      const t = app.currentTrack();
      const rawDur = Number(t.duration()) || 0;
      const durMs = c.proc === "Spotify" ? Math.round(rawDur) : Math.round(rawDur * 1000);
      const posMs = Math.round((Number(app.playerPosition()) || 0) * 1000);
      let artUrl = null;
      if (c.proc === "Spotify") {
        try { artUrl = t.artworkUrl() || null; } catch (_) {}
      }
      track = {
        title: String(t.name() || ""),
        artist: String(t.artist() || ""),
        album: String(t.album() || ""),
        positionMs: Math.max(0, posMs),
        durationMs: Math.max(0, durMs),
        artworkUrl: artUrl,
      };
    }
    sessions.push({
      appId: c.appId,
      displayName: c.displayName,
      status,
      track,
    });
  } catch (_) {}
}
JSON.stringify(sessions);
"#;

    #[derive(serde::Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct MacTrack {
        title: String,
        artist: String,
        album: String,
        position_ms: u64,
        duration_ms: u64,
        artwork_url: Option<String>,
    }

    #[derive(serde::Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct MacSession {
        app_id: String,
        display_name: String,
        status: String,
        track: Option<MacTrack>,
    }

    fn parse_status(s: &str) -> PlaybackStatus {
        match s {
            "playing" => PlaybackStatus::Playing,
            "paused" => PlaybackStatus::Paused,
            "stopped" => PlaybackStatus::Stopped,
            _ => PlaybackStatus::Unknown,
        }
    }

    fn query_sessions() -> Vec<MacSession> {
        let Ok(out) = Command::new("osascript")
            .args(["-l", "JavaScript", "-e", QUERY_JXA])
            .output()
        else {
            return Vec::new();
        };
        if !out.status.success() {
            return Vec::new();
        }
        serde_json::from_slice(&out.stdout).unwrap_or_default()
    }

    fn pick_active<'a>(
        sessions: &'a [MacSession],
        preferred_app: Option<&str>,
    ) -> Option<&'a MacSession> {
        if let Some(pref) = preferred_app {
            let pref_lower = pref.to_lowercase();
            if let Some(found) = sessions
                .iter()
                .find(|s| s.app_id.to_lowercase() == pref_lower || s.display_name.to_lowercase() == pref_lower)
            {
                return Some(found);
            }
        }
        sessions
            .iter()
            .find(|s| s.status == "playing")
            .or_else(|| sessions.iter().find(|s| s.status == "paused"))
            .or_else(|| sessions.first())
    }

    pub fn capture_snapshot(preferred_app: Option<&str>) -> MediaSessionSnapshot {
        let sessions = query_sessions();
        let Some(active) = pick_active(&sessions, preferred_app) else {
            return MediaSessionSnapshot::default();
        };

        let status = parse_status(&active.status);
        let session_infos = sessions
            .iter()
            .map(|s| MusicSessionInfo {
                app_id: s.app_id.clone(),
                display_name: s.display_name.clone(),
                status: parse_status(&s.status),
                is_active: s.app_id == active.app_id,
            })
            .collect();

        let (title, artist, album, position_ms, duration_ms, artwork_data_url) =
            if let Some(ref t) = active.track {
                (
                    (!t.title.is_empty()).then(|| t.title.clone()),
                    (!t.artist.is_empty()).then(|| t.artist.clone()),
                    (!t.album.is_empty()).then(|| t.album.clone()),
                    t.position_ms,
                    t.duration_ms,
                    t.artwork_url.clone(),
                )
            } else {
                (None, None, None, 0, 0, None)
            };

        MediaSessionSnapshot {
            connected: true,
            app_id: Some(active.app_id.clone()),
            source_app: Some(active.display_name.clone()),
            title,
            artist,
            album,
            artwork_data_url,
            status,
            position_ms,
            duration_ms,
            controls: SupportedControls {
                play: true,
                pause: true,
                next: true,
                previous: true,
                seek: true,
            },
            sessions: session_infos,
        }
    }

    pub fn send_control(
        preferred_app: Option<&str>,
        action: &str,
        position_ms: Option<u64>,
    ) -> Result<(), String> {
        let sessions = query_sessions();
        let active = pick_active(&sessions, preferred_app)
            .ok_or_else(|| "No active media player found".to_string())?;
        let proc_name = if active.app_id == "com.spotify.client" {
            "Spotify"
        } else {
            "Music"
        };

        let script = match action {
            "play" => format!("Application({proc_name:?}).play()"),
            "pause" => format!("Application({proc_name:?}).pause()"),
            "toggle" => format!("Application({proc_name:?}).playpause()"),
            "next" => format!("Application({proc_name:?}).nextTrack()"),
            "previous" => format!("Application({proc_name:?}).previousTrack()"),
            "seek" => {
                let pos_sec = position_ms
                    .ok_or_else(|| "seek requires positionMs".to_string())? as f64
                    / 1000.0;
                format!("Application({proc_name:?}).playerPosition = {pos_sec:.3}")
            }
            _ => return Err(format!("Unsupported media control action: {action}")),
        };

        let out = Command::new("osascript")
            .args(["-l", "JavaScript", "-e", &script])
            .output()
            .map_err(|e| e.to_string())?;
        if !out.status.success() {
            return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
        }
        Ok(())
    }
}

#[cfg(not(any(target_os = "windows", target_os = "macos")))]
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

pub fn sample_default_session() -> MediaSessionSnapshot {
    win_impl::capture_snapshot(None)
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

//! Music provider abstraction and Windows GSMTC integration for Cadennce.

pub mod gsmtc;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum PlaybackStatus {
    Playing,
    Paused,
    Stopped,
    Unknown,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct SupportedControls {
    pub play: bool,
    pub pause: bool,
    pub next: bool,
    pub previous: bool,
    pub seek: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MusicSessionInfo {
    pub app_id: String,
    pub display_name: String,
    pub status: PlaybackStatus,
    pub is_active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaSessionSnapshot {
    pub connected: bool,
    pub app_id: Option<String>,
    pub source_app: Option<String>,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub artwork_data_url: Option<String>,
    pub status: PlaybackStatus,
    pub position_ms: u64,
    pub duration_ms: u64,
    pub controls: SupportedControls,
    pub sessions: Vec<MusicSessionInfo>,
}

impl Default for MediaSessionSnapshot {
    fn default() -> Self {
        Self {
            connected: false,
            app_id: None,
            source_app: None,
            title: None,
            artist: None,
            album: None,
            artwork_data_url: None,
            status: PlaybackStatus::Stopped,
            position_ms: 0,
            duration_ms: 0,
            controls: SupportedControls::default(),
            sessions: Vec::new(),
        }
    }
}

/// Maps Windows AppUserModelId strings to clean human-readable player names.
pub fn friendly_app_name(app_id: &str) -> String {
    let lower = app_id.to_lowercase();
    if lower.contains("spotify") {
        "Spotify".to_string()
    } else if lower.contains("applemusic") || lower.contains("apple.music") {
        "Apple Music".to_string()
    } else if lower.contains("chrome") {
        "Google Chrome".to_string()
    } else if lower.contains("msedge") {
        "Microsoft Edge".to_string()
    } else if lower.contains("firefox") {
        "Mozilla Firefox".to_string()
    } else if lower.contains("zunemusic") {
        "Windows Media Player".to_string()
    } else if lower.contains("foobar") {
        "foobar2000".to_string()
    } else {
        app_id
            .split('!')
            .next()
            .unwrap_or(app_id)
            .trim_end_matches(".exe")
            .to_string()
    }
}

/// Validates image magic bytes and returns the corresponding MIME type.
pub fn detect_image_mime(bytes: &[u8]) -> Option<&'static str> {
    if bytes.len() >= 8 && &bytes[0..8] == b"\x89PNG\r\n\x1a\n" {
        Some("image/png")
    } else if bytes.len() >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF {
        Some("image/jpeg")
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some("image/webp")
    } else {
        None
    }
}

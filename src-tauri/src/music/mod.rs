//! Music provider abstraction for Cadennce.
//!
//! Milestone 4 will implement Windows Global System Media Transport Controls (GSMTC)
//! via the `windows` crate (`Windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager`)
//! to stream live metadata, artwork, playback state, and transport controls from
//! Spotify, Apple Music, browsers, and other Windows media sessions.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum PlaybackStatus {
    Playing,
    Paused,
    Stopped,
    Unknown,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaSessionSnapshot {
    pub title: String,
    pub artist: String,
    pub album: String,
    pub status: PlaybackStatus,
    pub position_ms: u64,
    pub duration_ms: u64,
    pub source_app: Option<String>,
}

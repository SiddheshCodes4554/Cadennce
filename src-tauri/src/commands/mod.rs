use crate::cache::{CacheDb, CachedLyricsRecord};
use crate::music::gsmtc::{self, GsmtcState};
use crate::music::MediaSessionSnapshot;
use serde::Serialize;
use std::sync::Arc;
use tauri::State;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: &'static str,
    pub version: &'static str,
    pub platform: &'static str,
    pub milestone: &'static str,
}

#[tauri::command]
pub fn get_app_info() -> AppInfo {
    AppInfo {
        name: "Cadennce",
        version: env!("CARGO_PKG_VERSION"),
        platform: std::env::consts::OS,
        milestone: "Phase 3 & 4 — Windows GSMTC & Live Lyrics",
    }
}

#[tauri::command]
pub fn health_check() -> bool {
    true
}

#[tauri::command]
pub async fn gsmtc_get_snapshot(
    state: State<'_, Arc<GsmtcState>>,
) -> Result<MediaSessionSnapshot, String> {
    Ok(gsmtc::get_snapshot(&state).await)
}

#[tauri::command]
pub async fn gsmtc_control(
    state: State<'_, Arc<GsmtcState>>,
    action: String,
    position_ms: Option<u64>,
) -> Result<(), String> {
    gsmtc::dispatch_control(&state, &action, position_ms).await
}

#[tauri::command]
pub async fn gsmtc_set_preferred_app(
    state: State<'_, Arc<GsmtcState>>,
    cache: State<'_, Arc<CacheDb>>,
    app_id: Option<String>,
) -> Result<(), String> {
    *state.preferred_app_id.write().await = app_id.clone();
    if let Some(id) = app_id {
        let _ = cache.set_preference("preferred_music_app", &id);
    }
    Ok(())
}

#[tauri::command]
pub fn cache_get_lyrics(
    cache: State<'_, Arc<CacheDb>>,
    cache_key: String,
) -> Result<Option<CachedLyricsRecord>, String> {
    cache.get_lyrics(&cache_key)
}

#[tauri::command]
pub fn cache_save_lyrics(
    cache: State<'_, Arc<CacheDb>>,
    record: CachedLyricsRecord,
) -> Result<(), String> {
    cache.save_lyrics(&record)
}

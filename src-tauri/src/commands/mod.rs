use crate::cache::{CacheDb, CachedLyricsRecord};
use crate::music::gsmtc::{self, GsmtcState};
use crate::music::MediaSessionSnapshot;
use crate::windows::{
    self, MonitorInfo, OverlayState, OverlayWindowConfig,
};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tauri::{AppHandle, State};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: &'static str,
    pub version: &'static str,
    pub platform: &'static str,
    pub milestone: &'static str,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutConfig {
    pub toggle_overlay: String,
    pub toggle_click_through: String,
    pub next_style: String,
    pub toggle_controls: String,
}

impl Default for ShortcutConfig {
    fn default() -> Self {
        Self {
            toggle_overlay: "Ctrl+Shift+L".to_string(),
            toggle_click_through: "Ctrl+Shift+K".to_string(),
            next_style: "Ctrl+Shift+Right".to_string(),
            toggle_controls: "Ctrl+Shift+O".to_string(),
        }
    }
}

#[tauri::command]
pub fn get_app_info() -> AppInfo {
    AppInfo {
        name: "Cadennce",
        version: env!("CARGO_PKG_VERSION"),
        platform: std::env::consts::OS,
        milestone: "Phase 5 — Native Windows Desktop Lyrics Overlay",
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

#[tauri::command]
pub async fn overlay_get_config(
    overlay_state: State<'_, Arc<OverlayState>>,
) -> Result<OverlayWindowConfig, String> {
    Ok(overlay_state.config.read().await.clone())
}

#[tauri::command]
pub async fn overlay_set_config(
    app: AppHandle,
    cache: State<'_, Arc<CacheDb>>,
    overlay_state: State<'_, Arc<OverlayState>>,
    config: OverlayWindowConfig,
) -> Result<OverlayWindowConfig, String> {
    windows::apply_overlay_config(&app, config, &cache, &overlay_state).await
}

#[tauri::command]
pub fn overlay_list_monitors(app: AppHandle) -> Vec<MonitorInfo> {
    windows::list_monitors(&app)
}

#[tauri::command]
pub async fn overlay_toggle_visibility(
    app: AppHandle,
    cache: State<'_, Arc<CacheDb>>,
    overlay_state: State<'_, Arc<OverlayState>>,
) -> Result<OverlayWindowConfig, String> {
    let mut cfg = overlay_state.config.read().await.clone();
    cfg.enabled = !cfg.enabled;
    windows::apply_overlay_config(&app, cfg, &cache, &overlay_state).await
}

#[tauri::command]
pub async fn overlay_toggle_click_through(
    app: AppHandle,
    cache: State<'_, Arc<CacheDb>>,
    overlay_state: State<'_, Arc<OverlayState>>,
) -> Result<OverlayWindowConfig, String> {
    let mut cfg = overlay_state.config.read().await.clone();
    cfg.click_through = !cfg.click_through;
    windows::apply_overlay_config(&app, cfg, &cache, &overlay_state).await
}

#[tauri::command]
pub fn shortcuts_get_config(cache: State<'_, Arc<CacheDb>>) -> ShortcutConfig {
    cache
        .get_preference("shortcuts_config")
        .ok()
        .flatten()
        .and_then(|json| serde_json::from_str(&json).ok())
        .unwrap_or_default()
}

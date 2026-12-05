//! Native Tauri 2 desktop lyrics overlay window management,
//! multi-monitor positioning, DPI-aware bounds clamping, and click-through control.

use crate::cache::CacheDb;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tauri::{
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, Monitor, Position, Size,
    WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tokio::sync::RwLock;

pub const OVERLAY_PREF_KEY: &str = "overlay_window_config";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfo {
    pub id: String,
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub x: i32,
    pub y: i32,
    pub scale_factor: f64,
    pub is_primary: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OverlayWindowConfig {
    pub enabled: bool,
    pub always_on_top: bool,
    pub click_through: bool,
    pub opacity: f32,
    pub blur_background: bool,
    pub x: Option<i32>,
    pub y: Option<i32>,
    pub width: u32,
    pub height: u32,
    pub position_preset: String,
    pub alignment: String,
    pub font_size_px: u32,
    pub monitor_id: String,
    pub no_session_behavior: String, // "hide" | "keep-last" | "idle"
    pub auto_hide_when_paused: bool,
    pub show_controls: bool,
}

impl Default for OverlayWindowConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            always_on_top: true,
            click_through: false,
            opacity: 0.92,
            blur_background: true,
            x: None,
            y: None,
            width: 760,
            height: 170,
            position_preset: "bottom-center".to_string(),
            alignment: "center".to_string(),
            font_size_px: 28,
            monitor_id: "primary".to_string(),
            no_session_behavior: "idle".to_string(),
            auto_hide_when_paused: false,
            show_controls: true,
        }
    }
}

pub struct OverlayState {
    pub config: RwLock<OverlayWindowConfig>,
}

impl Default for OverlayState {
    fn default() -> Self {
        Self {
            config: RwLock::new(OverlayWindowConfig::default()),
        }
    }
}

pub fn list_monitors(app: &AppHandle) -> Vec<MonitorInfo> {
    let primary = app.primary_monitor().ok().flatten();
    let primary_name = primary.as_ref().and_then(|m| m.name().cloned());

    app.available_monitors()
        .unwrap_or_default()
        .into_iter()
        .enumerate()
        .map(|(idx, m)| {
            let name = m
                .name()
                .cloned()
                .unwrap_or_else(|| format!("Display {}", idx + 1));
            let pos = m.position();
            let size = m.size();
            let is_primary = primary_name.as_deref() == Some(name.as_str()) || idx == 0;
            MonitorInfo {
                id: format!("display-{}", idx + 1),
                name,
                width: size.width,
                height: size.height,
                x: pos.x,
                y: pos.y,
                scale_factor: m.scale_factor(),
                is_primary,
            }
        })
        .collect()
}

fn find_target_monitor(app: &AppHandle, monitor_id: &str) -> Option<Monitor> {
    let monitors = app.available_monitors().unwrap_or_default();
    if monitors.is_empty() {
        return None;
    }

    if monitor_id != "primary" {
        if let Some(idx_str) = monitor_id.strip_prefix("display-") {
            if let Ok(idx) = idx_str.parse::<usize>() {
                if idx >= 1 && idx <= monitors.len() {
                    return Some(monitors[idx - 1].clone());
                }
            }
        }
    }

    app.primary_monitor()
        .ok()
        .flatten()
        .or_else(|| monitors.into_iter().next())
}

/// Computes DPI-safe logical (x, y) coordinates clamped inside the selected monitor.
pub fn compute_overlay_position(
    app: &AppHandle,
    cfg: &OverlayWindowConfig,
) -> (f64, f64) {
    let Some(monitor) = find_target_monitor(app, &cfg.monitor_id) else {
        return (120.0, 680.0);
    };

    let scale = monitor.scale_factor().max(1.0);
    let mon_x = monitor.position().x as f64 / scale;
    let mon_y = monitor.position().y as f64 / scale;
    let mon_w = monitor.size().width as f64 / scale;
    let mon_h = monitor.size().height as f64 / scale;

    let w = cfg.width as f64;
    let h = cfg.height as f64;
    let margin = 28.0;
    let taskbar_margin = 64.0;

    let (raw_x, raw_y) = if let (Some(x), Some(y)) = (cfg.x, cfg.y) {
        (x as f64, y as f64)
    } else {
        match cfg.position_preset.as_str() {
            "top-center" => (mon_x + (mon_w - w) / 2.0, mon_y + margin),
            "bottom-left" => (mon_x + margin, mon_y + mon_h - h - taskbar_margin),
            "bottom-right" => (
                mon_x + mon_w - w - margin,
                mon_y + mon_h - h - taskbar_margin,
            ),
            "center" => (mon_x + (mon_w - w) / 2.0, mon_y + (mon_h - h) / 2.0),
            _ => (
                mon_x + (mon_w - w) / 2.0,
                mon_y + mon_h - h - taskbar_margin,
            ),
        }
    };

    let min_x = mon_x;
    let max_x = (mon_x + mon_w - w).max(min_x);
    let min_y = mon_y;
    let max_y = (mon_y + mon_h - h).max(min_y);

    (raw_x.clamp(min_x, max_x), raw_y.clamp(min_y, max_y))
}

pub fn ensure_overlay_window(
    app: &AppHandle,
    cfg: &OverlayWindowConfig,
    cache: Arc<CacheDb>,
    overlay_state: Arc<OverlayState>,
) -> Result<WebviewWindow, String> {
    if let Some(existing) = app.get_webview_window("overlay") {
        return Ok(existing);
    }

    let (x, y) = compute_overlay_position(app, cfg);

    let win = WebviewWindowBuilder::new(
        app,
        "overlay",
        WebviewUrl::App("index.html?window=overlay".into()),
    )
    .title("Cadennce Lyrics Overlay")
    .transparent(true)
    .decorations(false)
    .shadow(false)
    .skip_taskbar(true)
    .resizable(false)
    .always_on_top(cfg.always_on_top)
    .inner_size(cfg.width as f64, cfg.height as f64)
    .position(x, y)
    .visible(cfg.enabled)
    .build()
    .map_err(|e| e.to_string())?;

    let _ = win.set_ignore_cursor_events(cfg.click_through);

    // Persist dragged position when user moves the overlay in normal mode
    let app_handle = app.clone();
    win.on_window_event(move |event| {
        if let WindowEvent::Moved(phys_pos) = event {
            let scale = app_handle
                .get_webview_window("overlay")
                .and_then(|w| w.scale_factor().ok())
                .unwrap_or(1.0)
                .max(1.0);
            let lx = (phys_pos.x as f64 / scale).round() as i32;
            let ly = (phys_pos.y as f64 / scale).round() as i32;

            let st = app_handle.state::<Arc<OverlayState>>();
            let db = app_handle.state::<Arc<CacheDb>>();
            let st_clone = st.inner().clone();
            let db_clone = db.inner().clone();
            let app_clone = app_handle.clone();

            tauri::async_runtime::spawn(async move {
                let mut guard = st_clone.config.write().await;
                guard.x = Some(lx);
                guard.y = Some(ly);
                if let Ok(json) = serde_json::to_string(&*guard) {
                    let _ = db_clone.set_preference(OVERLAY_PREF_KEY, &json);
                }
                let _ = app_clone.emit("cadennce://overlay-config-updated", &*guard);
            });
        }
    });

    let _ = (cache, overlay_state);
    Ok(win)
}

pub async fn apply_overlay_config(
    app: &AppHandle,
    cfg: OverlayWindowConfig,
    cache: &Arc<CacheDb>,
    overlay_state: &Arc<OverlayState>,
) -> Result<OverlayWindowConfig, String> {
    *overlay_state.config.write().await = cfg.clone();
    if let Ok(json) = serde_json::to_string(&cfg) {
        let _ = cache.set_preference(OVERLAY_PREF_KEY, &json);
    }

    if cfg.enabled {
        let win = ensure_overlay_window(
            app,
            &cfg,
            cache.clone(),
            overlay_state.clone(),
        )?;
        let _ = win.set_size(Size::Logical(LogicalSize::new(
            cfg.width as f64,
            cfg.height as f64,
        )));
        let (x, y) = compute_overlay_position(app, &cfg);
        let _ = win.set_position(Position::Logical(LogicalPosition::new(x, y)));
        let _ = win.set_always_on_top(cfg.always_on_top);
        let _ = win.set_ignore_cursor_events(cfg.click_through);
        let _ = win.show();
    } else if let Some(win) = app.get_webview_window("overlay") {
        let _ = win.hide();
    }

    let _ = app.emit("cadennce://overlay-config-updated", &cfg);
    Ok(cfg)
}

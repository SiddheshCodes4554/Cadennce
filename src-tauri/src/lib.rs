pub mod cache;
pub mod commands;
pub mod music;
pub mod settings;
mod translation;
mod volume;
#[cfg(windows)]
pub mod loopback;
mod visualizer;
mod wallpaper;
mod updates;
pub mod windows;

use cache::CacheDb;
use commands::ShortcutConfig;
use music::gsmtc::{self, GsmtcState};
use std::sync::Arc;
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use windows::{OverlayState, OverlayWindowConfig, OVERLAY_PREF_KEY};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() != ShortcutState::Pressed {
                        return;
                    }
                    let sc_str = shortcut.to_string().to_lowercase();
                    let cache = app.state::<Arc<CacheDb>>().inner().clone();
                    let overlay_state = app.state::<Arc<OverlayState>>().inner().clone();
                    let app_handle = app.clone();

                    let cfg: ShortcutConfig = cache
                        .get_preference("shortcuts_config")
                        .ok()
                        .flatten()
                        .and_then(|j| serde_json::from_str(&j).ok())
                        .unwrap_or_default();

                    if sc_str == cfg.toggle_overlay.to_lowercase() {
                        tauri::async_runtime::spawn(async move {
                            let mut cur = overlay_state.config.read().await.clone();
                            cur.enabled = !cur.enabled;
                            let _ = windows::apply_overlay_config(
                                &app_handle,
                                cur,
                                &cache,
                                &overlay_state,
                            )
                            .await;
                        });
                    } else if sc_str == cfg.toggle_click_through.to_lowercase() {
                        tauri::async_runtime::spawn(async move {
                            let mut cur = overlay_state.config.read().await.clone();
                            cur.click_through = !cur.click_through;
                            let _ = windows::apply_overlay_config(
                                &app_handle,
                                cur,
                                &cache,
                                &overlay_state,
                            )
                            .await;
                        });
                    } else if sc_str == cfg.next_style.to_lowercase() {
                        let _ = app_handle.emit("cadennce://shortcut-next-style", ());
                    } else if sc_str == cfg.toggle_controls.to_lowercase() {
                        tauri::async_runtime::spawn(async move {
                            let mut cur = overlay_state.config.read().await.clone();
                            cur.show_controls = !cur.show_controls;
                            let _ = windows::apply_overlay_config(
                                &app_handle,
                                cur,
                                &cache,
                                &overlay_state,
                            )
                            .await;
                        });
                    }
                })
                .build(),
        )
        .setup(|app| {
            #[cfg(windows)]
            updates::refresh_installed_version();
            let app_data = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("cadennce"));
            let cache_db = Arc::new(
                CacheDb::open(app_data.join("cadennce_cache.db"))
                    .expect("failed to initialize Cadennce SQLite cache"),
            );
            let gsmtc_state = Arc::new(GsmtcState::default());

            if let Ok(Some(pref)) = cache_db.get_preference("preferred_music_app") {
                if !pref.is_empty() {
                    let st = gsmtc_state.clone();
                    tauri::async_runtime::spawn(async move {
                        *st.preferred_app_id.write().await = Some(pref);
                    });
                }
            }

            // Load persisted overlay config
            let initial_overlay: OverlayWindowConfig = cache_db
                .get_preference(OVERLAY_PREF_KEY)
                .ok()
                .flatten()
                .and_then(|json| serde_json::from_str(&json).ok())
                .unwrap_or_default();
            let overlay_state = Arc::new(OverlayState {
                config: tokio::sync::RwLock::new(initial_overlay.clone()),
            });

            if initial_overlay.enabled {
                let _ = windows::ensure_overlay_window(
                    app.handle(),
                    &initial_overlay,
                    cache_db.clone(),
                    overlay_state.clone(),
                );
            }

            // Register global shortcuts (ignore individual registration failures cleanly)
            let sc_cfg = ShortcutConfig::default();
            let gs = app.global_shortcut();
            let _ = gs.register(sc_cfg.toggle_overlay.as_str());
            let _ = gs.register(sc_cfg.toggle_click_through.as_str());
            let _ = gs.register(sc_cfg.next_style.as_str());
            let _ = gs.register(sc_cfg.toggle_controls.as_str());

            gsmtc::spawn_session_watcher(app.handle().clone(), gsmtc_state.clone());

            app.manage(cache_db);
            app.manage(gsmtc_state);
            app.manage(overlay_state);
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "main" && matches!(event, tauri::WindowEvent::Destroyed) {
                if let Some(wall) = window.app_handle().get_webview_window("wallpaper") {
                    let _ = wall.destroy();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            wallpaper::wallpaper,
            visualizer::visualizer_frame,
            updates::check_update,
            updates::install_update,
            volume::output_volume,
            commands::get_app_info,
            commands::health_check,
            commands::gsmtc_get_snapshot,
            commands::gsmtc_control,
            commands::gsmtc_set_preferred_app,
            commands::cache_get_lyrics,
            commands::cache_save_lyrics,
            commands::overlay_get_config,
            commands::overlay_set_config,
            commands::overlay_list_monitors,
            commands::overlay_toggle_visibility,
            commands::overlay_toggle_click_through,
            commands::shortcuts_get_config,
            translation::translate_lyric_chunk,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Cadennce Tauri application");
}

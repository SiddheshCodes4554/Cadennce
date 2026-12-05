pub mod cache;
pub mod commands;
pub mod music;
pub mod settings;
pub mod windows;

use cache::CacheDb;
use music::gsmtc::{self, GsmtcState};
use std::sync::Arc;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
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

            gsmtc::spawn_session_watcher(app.handle().clone(), gsmtc_state.clone());

            app.manage(cache_db);
            app.manage(gsmtc_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::health_check,
            commands::gsmtc_get_snapshot,
            commands::gsmtc_control,
            commands::gsmtc_set_preferred_app,
            commands::cache_get_lyrics,
            commands::cache_save_lyrics,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Cadennce Tauri application");
}

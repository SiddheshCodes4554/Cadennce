pub mod commands;
pub mod music;
pub mod settings;
pub mod windows;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::health_check,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Cadennce Tauri application");
}

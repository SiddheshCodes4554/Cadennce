use serde::Serialize;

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
        milestone: "Milestone 1 — Foundation",
    }
}

#[tauri::command]
pub fn health_check() -> bool {
    true
}

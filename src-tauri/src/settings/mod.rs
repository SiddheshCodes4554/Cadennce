//! Local settings persistence (SQLite planned for Milestone 3+).
//!
//! Stores user preferences for animation styles, typography, overlay geometry,
//! themes, and cached lyrics metadata.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneralSettings {
    pub launch_on_startup: bool,
    pub minimize_to_tray: bool,
    pub preferred_lyrics_provider: String,
}

impl Default for GeneralSettings {
    fn default() -> Self {
        Self {
            launch_on_startup: false,
            minimize_to_tray: true,
            preferred_lyrics_provider: "lrclib".to_string(),
        }
    }
}

//! Desktop window and transparent overlay management.
//!
//! Milestone 3 will manage the borderless transparent desktop lyrics overlay window,
//! multi-monitor positioning, always-on-top state, and Win32 click-through (`WS_EX_TRANSPARENT`).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OverlayWindowConfig {
    pub enabled: bool,
    pub always_on_top: bool,
    pub click_through: bool,
    pub opacity: f32,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

impl Default for OverlayWindowConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            always_on_top: true,
            click_through: false,
            opacity: 0.92,
            x: 120,
            y: 720,
            width: 760,
            height: 180,
        }
    }
}

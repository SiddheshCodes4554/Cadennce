use tauri::{AppHandle, Manager};

#[tauri::command]
pub async fn wallpaper(app: AppHandle, enabled: Option<bool>) -> Result<bool, String> {
    let current = app.get_webview_window("wallpaper");
    match enabled {
        None => Ok(current.is_some()),
        Some(false) => {
            if let Some(window) = current {
                window.destroy().map_err(|e| e.to_string())?;
            }
            Ok(false)
        }
        Some(true) if current.is_some() => Ok(true),
        Some(true) => launch(&app),
    }
}

#[cfg(not(windows))]
fn launch(_: &AppHandle) -> Result<bool, String> {
    Err("Desktop wallpaper currently requires Windows.".into())
}

#[cfg(windows)]
fn launch(app: &AppHandle) -> Result<bool, String> {
    use tauri::{WebviewUrl, WebviewWindowBuilder};
    let window = WebviewWindowBuilder::new(
        app,
        "wallpaper",
        WebviewUrl::App("index.html?window=wallpaper".into()),
    )
    .title("Cadennce Wallpaper")
    .visible(false)
    .focused(false)
    .focusable(false)
    .decorations(false)
    .shadow(false)
    .skip_taskbar(true)
    .resizable(false)
    .build()
    .map_err(|e| e.to_string())?;
    if let Err(error) = attach(&window) {
        let _ = window.destroy();
        return Err(error);
    }
    Ok(true)
}

#[cfg(windows)]
fn attach(window: &tauri::WebviewWindow) -> Result<(), String> {
    use std::ptr::null_mut;
    use windows_sys::{
        core::w,
        Win32::{Foundation::POINT, Graphics::Gdi::ScreenToClient, UI::WindowsAndMessaging::*},
    };
    let hwnd = window.hwnd().map_err(|e| e.to_string())?.0;
    let unavailable =
        "Windows Explorer has no compatible wallpaper layer. Restart Explorer and try again.";
    // Explorer owns both the icon view and the backing WorkerW. Never fall back
    // to a top-level window or change the user's system wallpaper.
    unsafe {
        let shell = FindWindowW(w!("Progman"), null_mut());
        if shell.is_null() {
            return Err(unavailable.into());
        }
        SendMessageTimeoutW(shell, 0x052c, 0xd, 1, SMTO_ABORTIFHUNG, 1000, null_mut());
        let mut shell_pid = 0;
        GetWindowThreadProcessId(shell, &mut shell_pid);
        let mut owner = null_mut();
        let icons = loop {
            owner = FindWindowExW(null_mut(), owner, null_mut(), null_mut());
            if owner.is_null() {
                return Err(unavailable.into());
            }
            let mut owner_pid = 0;
            GetWindowThreadProcessId(owner, &mut owner_pid);
            if owner_pid != shell_pid {
                continue;
            }
            let view = FindWindowExW(owner, null_mut(), w!("SHELLDLL_DefView"), null_mut());
            if !view.is_null() {
                break view;
            }
        };
        // On newer Windows 11 builds the backing surface is a child of Progman.
        let raised = owner == shell
            && !FindWindowExW(shell, null_mut(), w!("WorkerW"), null_mut()).is_null();
        let (parent, after) = if raised {
            (shell, icons)
        } else {
            (
                FindWindowExW(null_mut(), owner, w!("WorkerW"), null_mut()),
                HWND_TOP,
            )
        };
        let mut parent_pid = 0;
        GetWindowThreadProcessId(parent, &mut parent_pid);
        if parent.is_null() || shell_pid == 0 || parent_pid != shell_pid {
            return Err(unavailable.into());
        }
        let mut origin = POINT { x: 0, y: 0 };
        if ScreenToClient(parent, &mut origin) == 0 {
            return Err(unavailable.into());
        }
        let style = GetWindowLongW(hwnd, GWL_STYLE) as u32;
        SetWindowLongW(hwnd, GWL_STYLE, ((style & !WS_POPUP) | WS_CHILD) as i32);
        SetParent(hwnd, parent);
        if GetParent(hwnd) != parent {
            return Err(unavailable.into());
        }
        window
            .set_ignore_cursor_events(true)
            .map_err(|e| e.to_string())?;
        if SetWindowPos(
            hwnd,
            after,
            origin.x,
            origin.y,
            GetSystemMetrics(SM_CXSCREEN),
            GetSystemMetrics(SM_CYSCREEN),
            SWP_FRAMECHANGED | SWP_NOACTIVATE | SWP_SHOWWINDOW,
        ) == 0
        {
            return Err(unavailable.into());
        }
    }
    Ok(())
}

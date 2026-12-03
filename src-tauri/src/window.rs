//! Main-window chrome: applying the native-title-bar preference.
//!
//! `set_decorations` is reached only on Linux. Elsewhere the preference is
//! stored but the window is never touched — [`apply_decorations`] returns the
//! neutral `true` there.

use crate::commands::app_session::read_native_title_bar;
use crate::ports::db::AppSettingsRepository;
use tauri::Manager;

/// Set the main window's decorations and return the requested value once
/// `set_decorations` succeeds.
///
/// Do not return an `is_decorated()` read-back from here. On Linux tao only
/// queues the `set_decorations` request for the next turn of the main loop,
/// while `is_decorated()` reads GTK directly, so a getter called from the main
/// thread right after it answers with the previous state. Sending a second
/// window message first does not guarantee the request has been applied.
pub fn apply_decorations<R: tauri::Runtime, M: Manager<R>>(
    manager: &M,
    decorated: bool,
) -> Result<bool, tauri::Error> {
    #[cfg(target_os = "linux")]
    {
        let window = manager
            .get_webview_window(crate::MAIN_WINDOW)
            .ok_or(tauri::Error::WindowNotFound)?;
        window.set_decorations(decorated)?;
        Ok(decorated)
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = (manager, decorated);
        Ok(true)
    }
}

/// Startup path for a main window that was created hidden: apply the persisted
/// preference, then show.
///
/// `show` runs whatever happened before it, since nothing else would ever reveal
/// the window. An unreadable preference applies nothing, which leaves the window
/// decorated. It returns nothing so that `setup` cannot abort over window chrome;
/// failures are logged.
pub fn apply_persisted_then_show(
    store: &dyn AppSettingsRepository,
    apply: impl FnOnce(bool) -> Result<bool, String>,
    show: impl FnOnce() -> Result<(), String>,
) {
    if let Err(e) = read_native_title_bar(store).and_then(apply) {
        eprintln!("[demeteo] native title bar not applied: {e}");
    }
    if let Err(e) = show() {
        eprintln!("[demeteo] main window not shown: {e}");
    }
}

/// [`apply_persisted_then_show`] against the real main window. Linux only,
/// because only `src-tauri/tauri.linux.conf.json` creates that window hidden.
#[cfg(target_os = "linux")]
pub fn show_main_window_at_startup<R: tauri::Runtime, M: Manager<R>>(
    manager: &M,
    store: &dyn AppSettingsRepository,
) {
    apply_persisted_then_show(
        store,
        |decorated| apply_decorations(manager, decorated).map_err(|e| e.to_string()),
        || {
            manager
                .get_webview_window(crate::MAIN_WINDOW)
                .ok_or(tauri::Error::WindowNotFound)
                .and_then(|window| window.show())
                .map_err(|e| e.to_string())
        },
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn missing_main_window_is_an_error_on_linux_and_neutral_elsewhere() {
        let app = tauri::test::mock_app();
        let result = apply_decorations(app.handle(), false);
        if cfg!(target_os = "linux") {
            assert!(result.is_err());
        } else {
            assert_eq!(result.ok(), Some(true));
        }
    }
}

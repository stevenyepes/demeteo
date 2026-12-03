use crate::error::AppError;
use crate::ports::db::AppSettingsRepository;
use crate::state::AppContext;
use tauri::{Manager, State};

const WORKSPACE_BASE_DIR_KEY: &str = "workspace_base_dir";

/// Canonical `app_session` key for the run-in-background / minimize-to-tray
/// preference. The single source of truth — the tray close-path reader
/// ([`crate::tray::run_in_background_enabled`]) and the integration tests read
/// through this constant so the key can never drift between writer and readers.
pub const RUN_IN_BACKGROUND_KEY: &str = "run_in_background";

/// Interpret the stored `run_in_background` app_session value as a bool.
///
/// Pure so it can be unit-tested without a live `AppContext`: an absent key
/// (or any value other than the string `"true"`) is treated as `false`. Shared
/// with [`crate::tray::run_in_background_enabled`] so the decode has one
/// definition.
pub fn parse_run_in_background(value: Option<String>) -> bool {
    matches!(value.as_deref(), Some("true"))
}

/// Command core for [`get_run_in_background`], factored out to take the settings
/// port directly so an integration test can exercise the *exact* key + decode
/// against a real store without constructing an `AppContext` (whose ~25-port
/// constructor is Tauri-internal). Returns `false` when the key is absent.
pub fn read_run_in_background(store: &dyn AppSettingsRepository) -> Result<bool, String> {
    store
        .get_app_session(RUN_IN_BACKGROUND_KEY)
        .map(parse_run_in_background)
}

/// Command core for [`set_run_in_background`]: persist the preference as the
/// canonical `"true"`/`"false"` string. Shared with the integration test so the
/// encoding under real test is the one the command actually writes.
pub fn write_run_in_background(
    store: &dyn AppSettingsRepository,
    enabled: bool,
) -> Result<(), String> {
    let value = if enabled { "true" } else { "false" };
    store.set_app_session(RUN_IN_BACKGROUND_KEY, value)
}

/// `app_session` key for the native-title-bar preference. Deliberately not
/// prefixed `ui.`: that namespace is the frontend's own UI-state store, and this
/// one is read by the Rust window setup before any webview exists.
pub const NATIVE_TITLE_BAR_KEY: &str = "native_title_bar";

/// Interpret the stored `native_title_bar` value as a bool.
///
/// The default is the inverse of [`parse_run_in_background`]: only the exact
/// string `"false"` turns the native title bar off, so an absent, empty or
/// corrupt row can never strip the user's window controls. The preference only
/// takes effect on Linux, but the decode compiles everywhere so the stored
/// value means the same thing on every target.
pub fn parse_native_title_bar(value: Option<String>) -> bool {
    !matches!(value.as_deref(), Some("false"))
}

/// Command core for the native-title-bar read, taking the settings port directly
/// for the same reason as [`read_run_in_background`]. Returns `true` when absent.
pub fn read_native_title_bar(store: &dyn AppSettingsRepository) -> Result<bool, String> {
    store
        .get_app_session(NATIVE_TITLE_BAR_KEY)
        .map(parse_native_title_bar)
}

/// Command core for the native-title-bar write: persist the canonical
/// `"true"`/`"false"` string that [`parse_native_title_bar`] decodes.
pub fn write_native_title_bar(
    store: &dyn AppSettingsRepository,
    enabled: bool,
) -> Result<(), String> {
    let value = if enabled { "true" } else { "false" };
    store.set_app_session(NATIVE_TITLE_BAR_KEY, value)
}

/// Identity bundle returned to the frontend on startup.
///
/// The frontend renders these on the About screen: `version` comes from
/// `CARGO_PKG_VERSION` (always matches `tauri.conf.json`); `channel` comes
/// from the compile-time `DEMETEO_RELEASE_CHANNEL` env var, defaulting to
/// `"stable"`.
#[derive(Debug, Clone, serde::Serialize)]
pub struct AppInfo {
    pub version: String,
    pub channel: String,
}

#[tauri::command]
pub fn get_app_session(
    ctx: State<'_, AppContext>,
    key: String,
) -> Result<Option<String>, AppError> {
    ctx.app_settings
        .get_app_session(&key)
        .map_err(AppError::from)
}

#[tauri::command]
pub fn set_app_session(
    ctx: State<'_, AppContext>,
    key: String,
    value: String,
) -> Result<(), AppError> {
    ctx.app_settings
        .set_app_session(&key, &value)
        .map_err(AppError::from)
}

#[tauri::command]
pub fn delete_app_session(ctx: State<'_, AppContext>, key: String) -> Result<(), AppError> {
    ctx.app_settings
        .delete_app_session(&key)
        .map_err(AppError::from)
}

/// Returns the binary's version + release channel for the About screen.
///
/// Pure constants — no `State` lookup required.
#[tauri::command]
pub fn get_app_info() -> AppInfo {
    AppInfo {
        version: env!("CARGO_PKG_VERSION").to_string(),
        channel: crate::RELEASE_CHANNEL.to_string(),
    }
}

/// Returns the **effective** workspace directory currently in use.
/// This is the resolved value (override if set, otherwise app data dir).
#[tauri::command]
pub fn get_workspace_dir(ctx: State<'_, AppContext>) -> String {
    ctx.workspace_dir.to_string_lossy().to_string()
}

/// Returns the stored workspace directory override (or `None` if using default).
#[tauri::command]
pub fn get_workspace_dir_setting(ctx: State<'_, AppContext>) -> Result<Option<String>, AppError> {
    ctx.app_settings
        .get_app_session(WORKSPACE_BASE_DIR_KEY)
        .map(|v| v.filter(|s| !s.trim().is_empty()))
        .map_err(AppError::from)
}

/// Persist a workspace directory override.
///
/// Pass `None` (or an empty string) to clear the override and revert to
/// the default app data directory. The change takes effect after restarting
/// the app; existing projects remain in their current location until
/// re-bootstrapped.
#[tauri::command]
pub fn set_workspace_dir_setting(
    ctx: State<'_, AppContext>,
    path: Option<String>,
) -> Result<(), AppError> {
    let value = path
        .map(|p| p.trim().to_string())
        .filter(|p| !p.is_empty())
        .unwrap_or_default();
    ctx.app_settings
        .set_app_session(WORKSPACE_BASE_DIR_KEY, &value)
        .map_err(AppError::from)
}

/// Read the `run_in_background` preference.
///
/// Returns `false` when the key was never set; otherwise parses the stored
/// `"true"`/`"false"` string (see [`parse_run_in_background`]).
#[tauri::command]
pub fn get_run_in_background(ctx: State<'_, AppContext>) -> Result<bool, AppError> {
    read_run_in_background(ctx.app_settings.as_ref()).map_err(AppError::from)
}

/// Persist the `run_in_background` preference as the string `"true"`/`"false"`.
#[tauri::command]
pub fn set_run_in_background(ctx: State<'_, AppContext>, enabled: bool) -> Result<(), AppError> {
    write_run_in_background(ctx.app_settings.as_ref(), enabled).map_err(AppError::from)
}

/// Window-chrome state for Settings. `supported` is false off Linux, where the
/// preference is stored but never applied.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowChrome {
    pub supported: bool,
    pub native_title_bar: bool,
    pub decorated: bool,
}

/// Command core for [`get_window_chrome`]. `window_decorated` is `None` when
/// there is no main window to ask.
///
/// Infallible on purpose: `supported` and `decorated` do not depend on the
/// preference read, and failing the whole answer over it would hide the
/// replacement controls of a window that startup already left undecorated. An
/// unreadable preference is reported as whatever the window shows.
pub fn read_window_chrome(
    store: &dyn AppSettingsRepository,
    supported: bool,
    window_decorated: Option<bool>,
) -> WindowChrome {
    let native_title_bar = read_native_title_bar(store).unwrap_or_else(|e| {
        eprintln!("[demeteo] native title bar preference unreadable: {e}");
        window_decorated.unwrap_or(true)
    });
    WindowChrome {
        supported,
        native_title_bar,
        decorated: window_decorated.unwrap_or(native_title_bar),
    }
}

/// The preference plus what the main window is actually showing.
#[tauri::command]
pub fn get_window_chrome(
    app: tauri::AppHandle,
    ctx: State<'_, AppContext>,
) -> Result<WindowChrome, AppError> {
    let window_decorated = app
        .get_webview_window(crate::MAIN_WINDOW)
        .and_then(|w| w.is_decorated().ok());
    Ok(read_window_chrome(
        ctx.app_settings.as_ref(),
        cfg!(target_os = "linux"),
        window_decorated,
    ))
}

/// Command core for [`set_native_title_bar`]. Applies first and persists only
/// once the apply succeeded, so a failed apply never leaves the store holding a
/// value the user was told did not take. If the persist then fails, the window
/// is put back to the previously stored value on a best-effort basis and the
/// persist error is returned.
///
/// The persisted value is `enabled`, not what `apply` returns: the preference
/// is what the next launch applies, whatever the window reported this time.
pub fn apply_then_persist(
    store: &dyn AppSettingsRepository,
    enabled: bool,
    apply: impl Fn(bool) -> Result<bool, String>,
) -> Result<bool, String> {
    let previous = read_native_title_bar(store)?;
    let decorated = apply(enabled)?;
    if let Err(persist_err) = write_native_title_bar(store, enabled) {
        let _ = apply(previous);
        return Err(persist_err);
    }
    Ok(decorated)
}

/// Apply the preference live on Linux, then persist it, and return the
/// decoration state [`crate::window::apply_decorations`] reports. Nothing is
/// persisted when the apply fails. Off Linux it only persists and returns
/// `true`.
#[tauri::command]
pub fn set_native_title_bar(
    app: tauri::AppHandle,
    ctx: State<'_, AppContext>,
    enabled: bool,
) -> Result<bool, AppError> {
    apply_then_persist(ctx.app_settings.as_ref(), enabled, |d| {
        crate::window::apply_decorations(&app, d).map_err(|e| e.to_string())
    })
    .map_err(AppError::from)
}

#[cfg(test)]
#[path = "../../tests/infrastructure/app_session.rs"]
mod tests;

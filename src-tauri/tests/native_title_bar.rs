//! The `native_title_bar` preference against a real SQLite store, driving the
//! production command cores rather than a copy of them.

use std::cell::RefCell;

use demeteo_core::adapters::database::SqliteAdapter;
use demeteo_core::domain::ids::ProviderId;
use demeteo_core::domain::models::ProviderInstance;
use demeteo_core::ports::db::AppSettingsRepository;
use demeteo_lib::commands::app_session::{
    apply_then_persist, read_native_title_bar, read_window_chrome, write_native_title_bar,
    WindowChrome, NATIVE_TITLE_BAR_KEY,
};
use demeteo_lib::window::{apply_decorations, apply_persisted_then_show};
use serde_json::Value;

fn temp_app_settings() -> (SqliteAdapter, std::path::PathBuf) {
    let dir = demeteo_core::test_dir::scratch("demeteo-native-title-bar-test");
    let conn = demeteo_core::db::init_db(dir.clone()).expect("init temp db");
    let adapter = SqliteAdapter::new(conn).expect("build sqlite adapter");
    (adapter, dir)
}

#[test]
fn native_title_bar_fresh_store_reads_true() {
    let (store, dir) = temp_app_settings();
    assert!(read_native_title_bar(&store).expect("read"));
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn native_title_bar_write_false_then_true_round_trips() {
    let (store, dir) = temp_app_settings();

    write_native_title_bar(&store, false).expect("write false");
    assert_eq!(
        store
            .get_app_session(NATIVE_TITLE_BAR_KEY)
            .unwrap()
            .as_deref(),
        Some("false")
    );
    assert!(!read_native_title_bar(&store).expect("read"));

    write_native_title_bar(&store, true).expect("write true");
    assert_eq!(
        store
            .get_app_session(NATIVE_TITLE_BAR_KEY)
            .unwrap()
            .as_deref(),
        Some("true")
    );
    assert!(read_native_title_bar(&store).expect("read"));
    let _ = std::fs::remove_dir_all(dir);
}

/// A store that answers `native_title_bar` reads from a fixed result, fails every
/// write, and errors on every other call it was not told to expect.
struct StrictStore(Result<Option<String>, String>);

impl AppSettingsRepository for StrictStore {
    fn add_provider_instance(&self, _: ProviderInstance) -> Result<(), String> {
        Err("unexpected add_provider_instance".into())
    }
    fn get_provider_instances(&self) -> Result<Vec<ProviderInstance>, String> {
        Err("unexpected get_provider_instances".into())
    }
    fn delete_provider_instance(&self, _: &ProviderId) -> Result<(), String> {
        Err("unexpected delete_provider_instance".into())
    }
    fn get_app_session(&self, key: &str) -> Result<Option<String>, String> {
        assert_eq!(key, NATIVE_TITLE_BAR_KEY);
        self.0.clone()
    }
    fn set_app_session(&self, _: &str, _: &str) -> Result<(), String> {
        Err("disk full".into())
    }
    fn delete_app_session(&self, _: &str) -> Result<(), String> {
        Err("unexpected delete_app_session".into())
    }
    fn app_setting_get(&self, _: &str) -> Result<Option<String>, String> {
        Err("unexpected app_setting_get".into())
    }
    fn app_setting_set(&self, _: &str, _: &str) -> Result<(), String> {
        Err("unexpected app_setting_set".into())
    }
}

#[test]
fn failed_apply_leaves_a_fresh_store_unchanged() {
    let (store, dir) = temp_app_settings();

    let err = apply_then_persist(&store, false, |_| Err("WindowNotFound".to_string()))
        .expect_err("apply failure must surface");

    assert_eq!(err, "WindowNotFound");
    assert_eq!(store.get_app_session(NATIVE_TITLE_BAR_KEY).unwrap(), None);
    assert!(read_native_title_bar(&store).expect("read"));
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn failed_apply_leaves_a_stored_false_unchanged() {
    let (store, dir) = temp_app_settings();
    write_native_title_bar(&store, false).expect("seed false");

    apply_then_persist(&store, true, |_| Err("WindowNotFound".to_string()))
        .expect_err("apply failure must surface");

    assert!(!read_native_title_bar(&store).expect("read"));
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn successful_apply_persists_and_returns_the_apply_result() {
    let (store, dir) = temp_app_settings();
    let applied = RefCell::new(Vec::new());

    let decorated = apply_then_persist(&store, false, |d| {
        applied.borrow_mut().push(d);
        Ok(d)
    })
    .expect("apply ok");

    assert!(!decorated);
    assert_eq!(*applied.borrow(), vec![false]);
    assert!(!read_native_title_bar(&store).expect("read"));
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn successful_apply_persists_the_request_when_the_apply_result_differs() {
    let (store, dir) = temp_app_settings();

    let decorated = apply_then_persist(&store, false, |_| Ok(true)).expect("apply ok");

    assert!(decorated, "the apply result is returned, not the request");
    assert!(
        !read_native_title_bar(&store).expect("read"),
        "the requested value is what the next launch applies"
    );
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn failed_persist_reapplies_the_previous_value_and_returns_the_persist_error() {
    let store = StrictStore(Ok(Some("false".to_string())));
    let applied = RefCell::new(Vec::new());

    let err = apply_then_persist(&store, true, |d| {
        applied.borrow_mut().push(d);
        Ok(d)
    })
    .expect_err("persist failure must surface");

    assert_eq!(err, "disk full");
    assert_eq!(*applied.borrow(), vec![true, false]);
}

#[test]
fn window_chrome_reports_a_stored_false_beside_what_the_window_shows() {
    let (store, dir) = temp_app_settings();
    write_native_title_bar(&store, false).expect("seed false");

    assert_eq!(
        read_window_chrome(&store, true, Some(true)),
        WindowChrome {
            supported: true,
            native_title_bar: false,
            decorated: true,
        }
    );
    assert_eq!(
        read_window_chrome(&store, false, None),
        WindowChrome {
            supported: false,
            native_title_bar: false,
            decorated: false,
        }
    );
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn window_chrome_survives_a_failed_preference_read() {
    let store = StrictStore(Err("database is locked".to_string()));

    for (window_decorated, expected) in [(Some(false), false), (Some(true), true), (None, true)] {
        assert_eq!(
            read_window_chrome(&store, true, window_decorated),
            WindowChrome {
                supported: true,
                native_title_bar: expected,
                decorated: expected,
            },
            "window_decorated: {window_decorated:?}"
        );
    }
}

/// `MockRuntime`'s `is_decorated()` answers `false` whatever was set, which
/// stands in for the getter that on Linux still holds the pre-change value.
#[test]
fn stale_getter_does_not_override_the_requested_decorations() {
    let (store, dir) = temp_app_settings();
    let app = tauri::test::mock_app();
    tauri::WebviewWindowBuilder::new(&app, demeteo_lib::MAIN_WINDOW, Default::default())
        .build()
        .expect("build mock main window");
    let apply = |d| apply_decorations(app.handle(), d).map_err(|e| e.to_string());

    assert_eq!(apply_then_persist(&store, true, apply), Ok(true));
    if cfg!(target_os = "linux") {
        assert_eq!(apply_then_persist(&store, false, apply), Ok(false));
    }
    let _ = std::fs::remove_dir_all(dir);
}

/// Runs the startup path and returns the window calls in the order it made them.
fn startup_calls(
    store: &dyn AppSettingsRepository,
    apply_result: Result<(), &'static str>,
) -> Vec<String> {
    let calls = RefCell::new(Vec::new());
    apply_persisted_then_show(
        store,
        |decorated| {
            calls.borrow_mut().push(format!("apply({decorated})"));
            apply_result.map(|()| decorated).map_err(String::from)
        },
        || {
            calls.borrow_mut().push("show".to_string());
            Ok(())
        },
    );
    calls.into_inner()
}

#[test]
fn startup_applies_a_stored_false_before_showing() {
    let (store, dir) = temp_app_settings();
    write_native_title_bar(&store, false).expect("seed false");

    assert_eq!(startup_calls(&store, Ok(())), ["apply(false)", "show"]);
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn startup_applies_the_default_on_a_fresh_store_before_showing() {
    let (store, dir) = temp_app_settings();

    assert_eq!(startup_calls(&store, Ok(())), ["apply(true)", "show"]);
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn startup_shows_the_window_when_the_apply_fails() {
    let (store, dir) = temp_app_settings();
    write_native_title_bar(&store, false).expect("seed false");

    assert_eq!(
        startup_calls(&store, Err("WindowNotFound")),
        ["apply(false)", "show"]
    );
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn startup_shows_the_window_untouched_when_the_read_fails() {
    let store = StrictStore(Err("database is locked".to_string()));

    assert_eq!(startup_calls(&store, Ok(())), ["show"]);
}

fn has_key(value: &Value, key: &str) -> bool {
    match value {
        Value::Object(map) => map.contains_key(key) || map.values().any(|v| has_key(v, key)),
        Value::Array(items) => items.iter().any(|v| has_key(v, key)),
        _ => false,
    }
}

/// Tauri merges the platform file with JSON Merge Patch, which replaces arrays,
/// so the Linux file has to repeat every window setting of the base one.
#[test]
fn linux_window_config_only_adds_a_hidden_main_window() {
    let base: Value = serde_json::from_str(include_str!("../tauri.conf.json")).expect("base");
    let linux: Value =
        serde_json::from_str(include_str!("../tauri.linux.conf.json")).expect("linux");

    let mut expected = base["app"]["windows"]
        .as_array()
        .expect("base windows")
        .clone();
    let main = expected
        .iter_mut()
        .find(|w| w["label"] == demeteo_lib::MAIN_WINDOW)
        .expect("base declares the main window");
    assert_eq!(
        main.get("visible"),
        None,
        "only Linux has the startup show that a hidden window needs"
    );
    main["visible"] = Value::Bool(false);

    assert_eq!(linux["app"]["windows"], Value::Array(expected));
    assert!(!has_key(&base, "decorations"));
    assert!(!has_key(&linux, "decorations"));
}

// Tests extracted from `src-tauri/src/commands/app_session.rs` (mirrored-tests convention). `super` = that module.

use super::*;

/// `get_app_info` must surface both `CARGO_PKG_VERSION` and the
/// compile-time `RELEASE_CHANNEL` constant.
#[test]
fn app_info_matches_constants() {
    let info = get_app_info();
    assert_eq!(info.version, env!("CARGO_PKG_VERSION"));
    assert_eq!(info.channel, crate::RELEASE_CHANNEL);
}

/// Default channel is `"stable"` when `DEMETEO_RELEASE_CHANNEL` is not
/// set at compile time. Override the constant via env to verify the
/// fallback path; since the constant is baked at compile time, this
/// test simply ensures the chosen value is one of the two known
/// channels (a regression guard, not a true env-driven test).
#[test]
fn release_channel_is_a_known_value() {
    let c = crate::RELEASE_CHANNEL;
    assert!(
        c == "stable" || c == "nightly",
        "unexpected release channel: {c}"
    );
}

/// The serialized payload must use snake-case-friendly field names so
/// the TS wrapper can decode without manual renaming.
#[test]
fn app_info_serializes_field_names() {
    let info = AppInfo {
        version: "0.1.0".to_string(),
        channel: "nightly".to_string(),
    };
    let json = serde_json::to_value(&info).expect("serialize");
    assert_eq!(json["version"], "0.1.0");
    assert_eq!(json["channel"], "nightly");
    assert!(json.get("version").is_some());
    assert!(json.get("channel").is_some());
}

/// An absent `run_in_background` key defaults to `false` (background mode is
/// opt-in — see spec AC-2 / Constraint 5).
#[test]
fn run_in_background_absent_key_is_false() {
    assert!(!parse_run_in_background(None));
}

/// The stored booleans round-trip through the string encoding the
/// `set_run_in_background` command writes.
#[test]
fn run_in_background_parses_stored_booleans() {
    assert!(parse_run_in_background(Some("true".to_string())));
    assert!(!parse_run_in_background(Some("false".to_string())));
}

/// Any unexpected value is treated as OFF rather than erroring, so a corrupt
/// or legacy row can never flip the app into background mode.
#[test]
fn run_in_background_unknown_value_is_false() {
    assert!(!parse_run_in_background(Some(String::new())));
    assert!(!parse_run_in_background(Some("1".to_string())));
    assert!(!parse_run_in_background(Some("TRUE".to_string())));
}

/// Unlike `run_in_background`, an absent `native_title_bar` key means ON.
#[test]
fn native_title_bar_absent_key_is_true() {
    assert!(parse_native_title_bar(None));
}

#[test]
fn native_title_bar_only_exact_false_is_off() {
    assert!(!parse_native_title_bar(Some("false".to_string())));
    assert!(parse_native_title_bar(Some("true".to_string())));
}

/// A corrupt or legacy row must never strip the user's window controls.
#[test]
fn native_title_bar_unknown_value_is_true() {
    assert!(parse_native_title_bar(Some(String::new())));
    assert!(parse_native_title_bar(Some("0".to_string())));
    assert!(parse_native_title_bar(Some("FALSE".to_string())));
}

#[test]
fn native_title_bar_key_is_outside_the_ui_namespace() {
    assert!(!NATIVE_TITLE_BAR_KEY.starts_with("ui."));
}

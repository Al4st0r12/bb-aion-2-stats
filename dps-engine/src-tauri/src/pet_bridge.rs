//! Hands the pet tracker's data (`capture::pets`) to the BB-AION desktop
//! app, which draws the overlay and keeps the collection.
//!
//! Files only, in the desktop app's own data folder, nothing over a network:
//!
//! - `pet-control.json`, written by the desktop app while the pet radar is
//!   on: `{ "enabled": true, "at": <unix ms> }`. Older than `CONTROL_MS`, the
//!   app is gone and the radar counts as off.
//! - `pet-events.json`: your collection, souls and levels as the game sent
//!   them, numbered, rewritten when one comes.
//! - `pet-live.json`: the map, your position and the monsters in range, at
//!   four times a second, and only while the radar is on.
//! - `dps-design.json`: the design chosen for the meter, `{ "format": 1, "theme": "abyss" }`,
//!   so that the radar and its map wear it too.
//! - `dps-stop.json`, written by the desktop app's "stop" button: the meter
//!   closes itself, as by its own menu. It runs with administrator rights, so
//!   the app could only end it through another Windows prompt.

use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;

use serde_json::json;

use crate::combat::data_storage::DataStorage;

const TICK: Duration = Duration::from_millis(250);
const CONTROL_MS: i64 = 20_000;
const STOP_MS: i64 = 15_000;
/// With nothing new, `pet-live.json` still says every so often that the
/// meter is there.
const HEARTBEAT_MS: i64 = 2_000;

pub fn start(storage: Arc<DataStorage>, app_data_dir: &Path, quit: impl Fn() + Send + 'static) {
    let Some(dir) = app_data_dir.parent().map(|p| p.join("bb-aion-2-stats-desktop")) else { return };
    let spawned = std::thread::Builder::new().name("pet-bridge".into()).spawn(move || {
        let mut bridge = Bridge::new(dir, crate::clock::now_ms());
        loop {
            std::thread::sleep(TICK);
            if bridge.stop_asked(crate::clock::now_ms()) {
                tracing::info!("The desktop app asked the meter to close");
                quit();
                return;
            }
            bridge.tick(&storage, crate::clock::now_ms(), crate::platform::window_detector::is_aion2_foreground);
        }
    });
    if let Err(e) = spawned {
        tracing::warn!("The pet tracker's bridge did not start: {e}");
    }
}

/// Hands the meter's design to the desktop app; written only when it changes.
pub fn write_design(app_data_dir: &Path, theme: &str) -> bool {
    let Some(dir) = app_data_dir.parent().map(|p| p.join("bb-aion-2-stats-desktop")) else { return false };
    let known = (3..=20).contains(&theme.len()) && theme.bytes().all(|b| b.is_ascii_lowercase());
    if !known || !dir.is_dir() {
        return false;
    }
    let (path, text) = (dir.join("dps-design.json"), json!({ "format": 1, "theme": theme }).to_string());
    std::fs::read_to_string(&path).is_ok_and(|old| old == text) || crate::atomic_file::write(&path, text.as_bytes()).is_ok()
}

struct Bridge {
    dir: PathBuf,
    /// Tells this run's event numbers from an earlier run's.
    session: i64,
    events_rev: u64,
    around_rev: Option<u64>,
    last_live: i64,
    game_active: bool,
}

impl Bridge {
    fn new(dir: PathBuf, now: i64) -> Self {
        Self { dir, session: now, events_rev: 0, around_rev: None, last_live: 0, game_active: false }
    }

    /// Only a fresh request made while this meter runs counts, and only once.
    fn stop_asked(&self, now: i64) -> bool {
        let path = self.dir.join("dps-stop.json");
        let Ok(text) = std::fs::read_to_string(&path) else { return false };
        let _ = std::fs::remove_file(&path);
        let at = serde_json::from_str::<serde_json::Value>(&text).ok().and_then(|v| v["stop"].as_i64());
        at.is_some_and(|at| at >= self.session && (now - at).abs() <= STOP_MS)
    }

    fn wanted(&self, now: i64) -> bool {
        let Ok(text) = std::fs::read_to_string(self.dir.join("pet-control.json")) else { return false };
        let Ok(control) = serde_json::from_str::<serde_json::Value>(&text) else { return false };
        control["enabled"] == true && control["at"].as_i64().is_some_and(|at| (now - at).abs() <= CONTROL_MS)
    }

    fn tick(&mut self, storage: &DataStorage, now: i64, game_active: impl Fn() -> bool) {
        let who = storage.pet_owner();
        let pets = storage.pets();
        pets.settle(now, who.clone());
        // No desktop app on this PC: nothing to hand over.
        if !self.dir.is_dir() {
            return;
        }
        if let Some((rev, events)) = pets.events_since(self.events_rev)
            && self.write("pet-events.json", &json!({ "format": 1, "session": self.session, "events": events }))
        {
            self.events_rev = rev;
        }
        let on = self.wanted(now);
        pets.set_around(on);
        if !on {
            self.around_rev = None;
            return;
        }
        let active = game_active();
        let rev = pets.around_rev();
        if self.around_rev == Some(rev) && active == self.game_active && now - self.last_live < HEARTBEAT_MS {
            return;
        }
        let live = json!({
            "format": 1, "session": self.session, "at": now, "who": who, "gameActive": active,
            "around": pets.surroundings(),
        });
        if self.write("pet-live.json", &live) {
            (self.around_rev, self.game_active, self.last_live) = (Some(rev), active, now);
        }
    }

    fn write(&self, name: &str, value: &serde_json::Value) -> bool {
        crate::atomic_file::write(&self.dir.join(name), value.to_string().as_bytes()).is_ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn read(dir: &Path, name: &str) -> serde_json::Value {
        serde_json::from_slice(&std::fs::read(dir.join(name)).unwrap()).unwrap()
    }

    #[test]
    fn events_always_go_over_and_the_surroundings_only_while_the_radar_is_on() {
        let dir = std::env::temp_dir().join(format!("bb-pet-bridge-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let storage = DataStorage::new();
        storage.set_local_identity_from_game(7, Some("Alastor".into()));
        storage.note_self_server(1301);
        let mut bridge = Bridge::new(dir.clone(), 5);
        storage.pets().frame(include_bytes!("capture/genus_sample.bin"), 1_000, || Some(7));
        bridge.tick(&storage, 2_000, || true);
        let events = read(&dir, "pet-events.json");
        assert_eq!(events["events"][0]["type"], "list");
        assert_eq!(events["events"][0]["who"], json!({ "name": "Alastor", "server": 1301 }));
        assert!(!dir.join("pet-live.json").exists(), "radar off: nothing about the surroundings");

        std::fs::write(dir.join("pet-control.json"), r#"{"enabled":true,"at":2000}"#).unwrap();
        bridge.tick(&storage, 2_500, || true);
        let live = read(&dir, "pet-live.json");
        assert_eq!((&live["gameActive"], &live["session"]), (&json!(true), &json!(5)));
        bridge.tick(&storage, 3_000, || true);
        assert_eq!(read(&dir, "pet-live.json")["at"], 2_500, "nothing new: not written again");
        bridge.tick(&storage, 40_000, || true);
        assert_eq!(read(&dir, "pet-live.json")["at"], 2_500, "the desktop app is gone: off");
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn the_design_goes_to_the_desktop_app_only_if_it_is_there() {
        let root = std::env::temp_dir().join(format!("bb-pet-bridge-design-{}", std::process::id()));
        let own = root.join("meter");
        std::fs::create_dir_all(&own).unwrap();
        assert!(!write_design(&own, "reef"), "no desktop app");
        let dir = root.join("bb-aion-2-stats-desktop");
        std::fs::create_dir_all(&dir).unwrap();
        assert!(write_design(&own, "reef"));
        assert_eq!(read(&dir, "dps-design.json"), json!({ "format": 1, "theme": "reef" }), "the app reads format 1 only");
        assert!(!write_design(&own, "../x"));
        assert_eq!(read(&dir, "dps-design.json")["theme"], "reef");
        std::fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn it_closes_only_for_a_fresh_request() {
        let dir = std::env::temp_dir().join(format!("bb-pet-bridge-stop-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let bridge = Bridge::new(dir.clone(), 1_000);
        let ask = |at: i64| std::fs::write(dir.join("dps-stop.json"), format!("{{\"stop\":{at}}}")).unwrap();
        assert!(!bridge.stop_asked(2_000));
        ask(900);
        assert!(!bridge.stop_asked(2_000), "meant for the run before");
        ask(3_000);
        assert!(!bridge.stop_asked(60_000), "too old");
        ask(3_000);
        assert!(bridge.stop_asked(3_200));
        assert!(!bridge.stop_asked(3_300), "only once");
        let _ = std::fs::remove_dir_all(&dir);
    }
}

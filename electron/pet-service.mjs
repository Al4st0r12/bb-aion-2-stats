import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { writeFileAtomically } from "./atomic-file.mjs";
import { createSettingsStore } from "./settings-store.mjs";
import { activeCollection, applyPetEvents, cleanPetStore, cleanSpots, collectionView, createCatalog, emptySession, learnSpots, MAX_LEVEL, nearAlerts, petMapView, radarView } from "./pet-tracker.mjs";

// Connects the pet tracker to the DPS meter through three small files in the
// program's own data folder (see dps-engine/src-tauri/src/pet_bridge.rs), and
// keeps the collection. With the radar off only a rare look at the events
// file remains, so souls picked up meanwhile are not lost.
const LIVE_POLL_MS = 250;
const CONTROL_MS = 5_000;
const EVENTS_POLL_ON_MS = 1_000;
const EVENTS_POLL_OFF_MS = 5_000;
const SPOTS_SAVE_MS = 60_000;
const MAX_FILE_BYTES = 4 * 1024 * 1024;

async function readJson(path) {
  try {
    if ((await stat(path)).size > MAX_FILE_BYTES) return null;
    const value = JSON.parse(await readFile(path, "utf8"));
    return value?.format === 1 ? value : null;
  } catch { return null; }
}

export async function createPetService(options) {
  const { folder, getSettings, onView, onLive, onChange, onNotice, onDesign } = options;
  const now = options.now || Date.now;
  const paths = {
    control: join(folder, "pet-control.json"), live: join(folder, "pet-live.json"), events: join(folder, "pet-events.json"), spots: join(folder, "pet-spots.json"), design: join(folder, "dps-design.json")
  };
  const catalog = createCatalog(JSON.parse(await readFile(options.catalogPath, "utf8")));
  // Size of the map pictures in assets/maps.
  const pictures = options.mapsPath ? JSON.parse(await readFile(options.mapsPath, "utf8")) : {};
  // Where you have seen pet monsters. Can be lost without harm.
  const known = await readJson(paths.spots);
  const spots = cleanSpots(known?.spots, catalog);
  // The open region you were in last: what the "worth it" list starts with.
  let here = pictures[known?.here] ? Number(known.here) : null;
  const alerted = new Map();
  let spotsChanged = false;
  let spotsSavedAt = 0;
  async function saveSpots() {
    if (!spotsChanged) return;
    spotsChanged = false;
    spotsSavedAt = now();
    await writeFileAtomically(paths.spots, JSON.stringify({ format: 1, here, spots })).catch((error) => console.error("Pet places:", error));
  }
  const store = createSettingsStore({
    path: join(folder, "pet-collection.json"), clean: cleanPetStore, now,
    isValid: (value) => Boolean(value && Array.isArray(value.collections)),
    essential: (state) => JSON.stringify(state.collections.map((c) => [c.id, c.characters, c.syncedAt, c.favourites, c.goals]))
  });
  let live = null;
  let liveStamp = 0;
  let eventsStamp = 0;
  // The DPS meter's design; it stays when the meter is closed.
  let design = "";
  let designStamp = 0;
  let enabled = false;
  let stopped = false;
  let timers = [];
  let eventsBusy = false;
  let liveBusy = false;
  let lastView = "";

  async function view() {
    const settings = await getSettings();
    return radarView({ catalog, store: await store.peek(), live, settings: settings.petTracker, language: settings.language, now: now() });
  }
  // Only what the player can see changing goes to the window.
  async function publish(force = false) {
    if (!enabled || stopped) return;
    const next = await view();
    if ((await getSettings()).petTracker.nearAlert) for (const alert of nearAlerts(next, alerted, now())) onNotice?.(alert);
    const text = JSON.stringify(next);
    if (!force && text === lastView) return;
    lastView = text;
    onView?.(next);
  }

  async function pollEvents() {
    if (eventsBusy || stopped) return;
    eventsBusy = true;
    try {
      const stamp = (await stat(paths.events).catch(() => null))?.mtimeMs || 0;
      if (!stamp || stamp === eventsStamp) return;
      const file = await readJson(paths.events);
      if (!file) return;
      let result = null;
      await store.mutate((state) => {
        result = applyPetEvents(state, file);
        return result.changed ? state : null;
      });
      // Only now: a failed save is tried again.
      eventsStamp = stamp;
      if (!result.changed) return;
      const { language } = await getSettings();
      for (const notice of result.notices) {
        const pet = catalog.byId.get(notice.pet);
        // Not for what happened while the program was closed.
        if (pet && now() - notice.at < 60_000) onNotice?.({ ...notice, name: catalog.petName(pet, language), complete: notice.level >= MAX_LEVEL });
      }
      onChange?.();
      await publish();
    } catch (error) { console.error("Pet events:", error); }
    finally { eventsBusy = false; }
  }

  async function pollDesign() {
    const stamp = (await stat(paths.design).catch(() => null))?.mtimeMs || 0;
    if (stamp === designStamp) return;
    const file = stamp ? await readJson(paths.design) : null;
    if (stamp && !file) return;
    designStamp = stamp;
    const next = /^[a-z]{3,20}$/.test(file?.theme) ? file.theme : "";
    if (next === design) return;
    design = next;
    onDesign?.(design);
  }

  async function pollLive() {
    if (liveBusy || stopped) return;
    liveBusy = true;
    try {
      const stamp = (await stat(paths.live).catch(() => null))?.mtimeMs || 0;
      if (stamp !== liveStamp) {
        const next = stamp ? await readJson(paths.live) : null;
        if (next || !stamp) { live = next; liveStamp = stamp; }
        if (next && learnSpots(spots, next, catalog)) spotsChanged = true;
        const map = next?.around?.map;
        if (pictures[map] && map !== here) { here = map; spotsChanged = true; onChange?.(); }
      }
      await pollDesign();
      if (now() - spotsSavedAt >= SPOTS_SAVE_MS) await saveSpots();
      await publish();
      onLive?.();
    } catch (error) { console.error("Pet radar:", error); }
    finally { liveBusy = false; }
  }

  const control = (on) => writeFileAtomically(paths.control, JSON.stringify({ enabled: on, at: now() }))
    .catch((error) => console.error("Pet radar control:", error));

  function schedule() {
    for (const timer of timers) clearInterval(timer);
    timers = stopped ? [] : [setInterval(pollEvents, enabled ? EVENTS_POLL_ON_MS : EVENTS_POLL_OFF_MS)];
    if (enabled && !stopped) timers.push(setInterval(pollLive, LIVE_POLL_MS), setInterval(() => control(true), CONTROL_MS));
  }

  async function changeCollection(mutator) {
    const changed = await store.mutate((state) => {
      const collection = activeCollection(state, live && now() - live.at < 7_000 && live.who ? live : null);
      return collection && mutator(collection) !== false ? state : null;
    });
    if (changed) { onChange?.(); await publish(); }
    return Boolean(changed);
  }

  return {
    catalog,
    async start() { await store.peek(); await pollEvents(); schedule(); },
    async setEnabled(on) {
      if (enabled === on) return;
      enabled = on;
      lastView = "";
      live = null;
      liveStamp = 0;
      schedule();
      await control(on);
      if (on) await pollLive();
    },
    view, publish,
    design: () => design,
    async collection() {
      const settings = await getSettings();
      // The tab also works with the radar off: then without who is playing.
      return collectionView({ catalog, store: await store.peek(), live: enabled ? live : null, language: settings.language, now: now(), enabled, here });
    },
    async map(id) {
      const settings = await getSettings();
      return petMapView({ catalog, live: enabled ? live : null, language: settings.language, now: now(), id, spots, pictures });
    },
    setFavourite: (id, on) => changeCollection((c) => {
      if (!catalog.byId.has(id)) return false;
      c.favourites = c.favourites.filter((pet) => pet !== id);
      if (on) c.favourites.push(id);
    }),
    setGoal: (id, level) => changeCollection((c) => {
      if (!catalog.byId.has(id)) return false;
      if (level >= 1 && level <= MAX_LEVEL) c.goals[id] = level; else delete c.goals[id];
    }),
    async resetSession() {
      await store.mutate((state) => { state.session = emptySession(now()); return state; });
      onChange?.();
    },
    takeRecovery: () => store.takeRecovery(),
    async stop() {
      stopped = true;
      schedule();
      if (enabled) await control(false);
      await saveSpots();
      await store.close();
    }
  };
}

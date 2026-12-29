import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { t as translate } from "../electron/i18n.mjs";
import { createPetService } from "../electron/pet-service.mjs";
import { createPetPortraits } from "../electron/pet-portraits.mjs";
import { applyPetEvents, cleanPetSettings, cleanPetStore, cleanSpots, collectionView, createCatalog, learnSpots, locate, nearAlerts, petMapView, petState, radarStatus, radarView, worthView } from "../electron/pet-tracker.mjs";

const now = 50_000;

const catalogPath = fileURLToPath(new URL("../electron/data/pet-catalog.json", import.meta.url));
const data = JSON.parse(await readFile(catalogPath, "utf8"));
const catalog = createCatalog(data);
const A = { name: "Alastor", server: 1301 };
const list = (seq, who, levels, points = [], at = 1_000) => ({ seq, at, who, type: "list", levels, points });
const souls = (seq, who, pairs, at = 2_000) => ({ seq, at, who, type: "souls", souls: pairs });
const feed = (store, events, session = 100) => applyPetEvents(store, { format: 1, session, events });
const fresh = () => cleanPetStore({});
const settings = (more) => cleanPetSettings({ enabled: true, ...more });

test("the catalog is complete: every pet has a name, a family and valid sources", () => {
  assert.equal(data.pets.length, 207);
  assert.equal(new Set(data.pets.map((p) => p.id)).size, 207);
  assert.deepEqual(data.levels, [5, 25, 75]);
  for (const pet of data.pets) {
    assert.ok(pet.name.en && data.genus[pet.genus], "#" + pet.id);
    for (const drop of pet.drops) assert.ok(data.texts[drop.name]?.en && data.maps[drop.map], "#" + pet.id);
  }
});

test("every monster in the catalog has the name the DPS engine's own game data gives it", async () => {
  const npcs = JSON.parse(await readFile(new URL("../dps-engine/src/data/i18n/npcs/en.json", import.meta.url), "utf8"));
  for (const pet of data.pets) for (const drop of pet.drops) assert.equal(npcs[drop.npc]?.name, data.texts[drop.name].en, String(drop.npc));
});

test("souls raise a pet at 5, 25 and 75, and souls past a step stay", () => {
  const store = fresh();
  feed(store, [list(1, A, [], [[1005, 4]]), souls(2, A, [[1005, 1]]), souls(3, A, [[1005, 24]]), souls(4, A, [[1005, 5]])]);
  const [c] = store.collections;
  assert.deepEqual([c.levels[1005], c.points[1005]], [2, 4]);
  assert.deepEqual([petState(c, 1005).toNext, petState(c, 1005).toMax], [71, 71]);
  feed(store, [souls(5, A, [[1005, 71]])]);
  assert.equal(petState(c, 1005).state, "complete");
  assert.equal(petState(c, 1005).toMax, 0);
  assert.deepEqual([store.session.unlocked, store.session.levelUps], [1, 2]);
});

test("a level the game reports after its souls is not counted twice", () => {
  const store = fresh();
  const result = feed(store, [list(1, A, [[1005, 1]], [[1005, 24]]), souls(2, A, [[1005, 2]]), { seq: 3, at: 2_001, who: A, type: "level", pet: 1005, level: 2 }]);
  assert.deepEqual([store.collections[0].levels[1005], store.collections[0].points[1005]], [2, 1]);
  assert.equal(result.notices.length, 1);
});

test("events are applied once, also when the same file is read again", () => {
  const store = fresh();
  const events = [list(1, A, [], []), souls(2, A, [[1005, 3]])];
  assert.equal(feed(store, events).changed, true);
  assert.equal(feed(store, events).changed, false);
  assert.equal(store.collections[0].points[1005], 3);
  const restarted = cleanPetStore(JSON.parse(JSON.stringify(store)));
  assert.equal(feed(restarted, events).changed, false, "also after a restart");
});

test("a login's list replaces drifted counts", () => {
  const store = fresh();
  feed(store, [list(1, A, [[1005, 1]], [[1005, 20]]), souls(2, A, [[1005, 1]]), list(3, A, [[1005, 1]], [[1005, 23]])]);
  assert.equal(store.collections[0].points[1005], 23);
});

test("servers and accounts are never mixed; an alt of the same account shares the collection", () => {
  const store = fresh();
  feed(store, [list(1, A, [[1005, 2]], [[1007, 3]])]);
  feed(store, [list(2, { name: "Alastor", server: 2301 }, [[1010, 1]])]);
  feed(store, [list(3, { name: "Twink", server: 1301 }, [[1005, 2]], [[1007, 4]])]);
  feed(store, [list(4, { name: "Zweitkonto", server: 1301 }, [[1005, 1]])]);
  assert.deepEqual(store.collections.map((c) => [c.server, c.characters]), [[1301, ["Alastor", "Twink"]], [2301, ["Alastor"]], [1301, ["Zweitkonto"]]]);
  assert.equal(store.collections[0].points[1007], 4);
});

test("a list without a known owner changes nothing, and a soul for an unknown character is not filed", () => {
  const store = fresh();
  feed(store, [list(1, A, [[1005, 1]])]);
  const before = JSON.stringify(store.collections);
  feed(store, [list(2, null, [[1010, 3]]), souls(3, { name: "Fremd", server: 1301 }, [[1005, 1]])]);
  assert.equal(JSON.stringify(store.collections), before);
  feed(store, [souls(1, null, [[1005, 1]])], 999);
  assert.equal(JSON.stringify(store.collections), before, "a new run has no confirmed character yet");
});

const live = (more = {}) => ({ format: 1, session: 100, at: 50_000, who: A, gameActive: true, ...more });
const npc = (entity, id, x, y, at = 40_000) => ({ entity, npc: id, pos: [x, y, 0], at });

test("status never calls old or missing data live", () => {
  const store = fresh();
  const status = (l, now = 50_000, enabled = true) => radarStatus({ enabled, live: l, store, now });
  assert.equal(status(live(), 50_000, false), "off");
  assert.equal(status(null), "no-meter");
  assert.equal(status(live(), 60_000), "no-meter");
  assert.equal(status(live({ who: null })), "waiting");
  assert.equal(status(live()), "waiting");
  feed(store, [list(1, A, [[1005, 1]])]);
  assert.equal(status(live()), "live");
  assert.equal(status(live({ session: 101 })), "saved", "a new run has not confirmed it yet");
});

test("the radar groups monsters by pet, hides complete pets and keeps favourites", () => {
  const store = fresh();
  const krall = data.pets.find((p) => p.id === 1002);
  const other = data.pets.find((p) => p.id === 1003);
  feed(store, [list(1, A, [[1002, 1], [1003, 3]], [[1002, 10]])]);
  const around = { map: 1010, me: { pos: [0, 0, 0], at: 49_000 }, npcs: [
    npc(1, krall.drops[0].npc, 0, -3_000), npc(2, krall.drops[0].npc, 1_000, 0), npc(3, other.drops[0].npc, 100, 100), npc(4, 2_000_000, 1, 1)
  ] };
  const view = (more, l = live({ around })) => radarView({ catalog, store, live: l, settings: settings(more), language: "de", now: 50_000 });
  const [row, ...rest] = view().rows;
  assert.equal(rest.length, 0, "one row per pet, the complete one hidden");
  assert.deepEqual([row.id, row.near, row.toNext, row.toMax], [1002, 2, 15, 90]);
  assert.equal(row.name, "Fronarbeiter (Krall)");
  assert.equal(view().map, "Verteron");
  assert.equal(view({ hideComplete: false }).rows.length, 2);
  store.collections[0].favourites = [1003, 1010];
  assert.deepEqual(view().rows.map((r) => r.id), [1003, 1010, 1002], "favourites first, also when not around");
  for (const shown of view().rows) assert.ok(!("distance" in shown || "direction" in shown), "no distances in the radar");
  store.collections[0].favourites = [];
  assert.equal(view({}, live({ around: { map: 1110, me: around.me, npcs: [] } })).rows.length, 0, "gone after a zone change");
  assert.equal(view({}, live({ around, at: 30_000 })).rows.length, 0, "old surroundings are not shown");
});

test("an estimated position is marked, and monsters show without one", () => {
  assert.equal(locate({ me: null, npcs: [] }, 0), null);
  assert.equal(locate({ me: { pos: [0, 0, 0], at: 0 }, npcs: [] }, 1_000).estimated, false);
  assert.equal(locate({ me: { pos: [0, 0, 0], at: 0 }, npcs: [] }, 60_000).estimated, true);
  assert.equal(locate({ me: { pos: [0, 0, 0], at: 0 }, npcs: [npc(1, 1, 4_000, 0, 5_000), npc(2, 1, 4_200, 0, 5_500)] }, 6_000).estimated, true);
  const store = fresh();
  const krall = data.pets.find((p) => p.id === 1002).drops[0].npc;
  const [row] = radarView({ catalog, store, live: live({ around: { map: 1010, me: null, npcs: [npc(1, krall, 5, 5)] } }), settings: settings(), language: "en", now: 50_000 }).rows;
  assert.deepEqual([row.near, row.state, row.toMax], [1, "unknown", null], "unknown progress is not shown as zero");
});

test("the collection view counts only pets that take souls", () => {
  const store = fresh();
  feed(store, [list(1, A, [[1002, 3], [1003, 1], [1001, 1]])]);
  const view = collectionView({ catalog, store, live: null, language: "de", now: 0, enabled: false });
  assert.deepEqual(view.summary, { total: 197, unlocked: 2, complete: 1, soulsDone: 110, soulsTotal: 197 * 105 });
  assert.equal(view.pets.find((p) => p.id === 1001).state, "complete");
  assert.equal(collectionView({ catalog, store: fresh(), live: null, language: "de", now: 0, enabled: false }).summary, null);
});

test("settings stay within their limits and damaged ones fall back", () => {
  assert.deepEqual(cleanPetSettings(null), { enabled: false, opacity: 0.92, fontScale: 100, rowHeight: 58, width: 380, height: 420, locked: false, clickThrough: false, onlyInGame: false, hideComplete: true, sort: "missing", nearAlert: true, notifyLevelUps: true, showArea: true, pictures: true });
  const wild = cleanPetSettings({ opacity: 0, fontScale: 9999, width: "x", sort: "<b>", x: 1.4, y: 2 });
  assert.deepEqual([wild.opacity, wild.fontScale, wild.width, wild.sort, wild.x], [0.3, 150, 380, "missing", 1]);
});

test("every text of the pet windows has an English translation", async () => {
  const read = (file) => readFile(new URL("../electron/" + file, import.meta.url), "utf8");
  const html = await read("index.html");
  const code = await read("pet-collection.js") + await read("pet-radar.js") + await read("pet-map.js");
  const map = await read("pet-map.html");
  // Every string in the code that a German reader would recognise as one.
  const texts = [...code.matchAll(/(?<=[(\s:?,[])"([^"\n]+)"/g)].map((m) => m[1])
    .filter((text) => /[ÄÖÜäöüß]|^[A-ZÄÖÜ{][a-zäöü{]/.test(text) && !/^(ArrowUp|Escape|M\d)/.test(text));
  const panel = html.slice(html.indexOf('id="pets-view"'), html.indexOf("</section>", html.indexOf('id="pets-view"')));
  texts.push(...[...panel.matchAll(/>([^<>]*[A-Za-zÄÖÜäöü]{3}[^<>]*)</g)].map((m) => m[1].trim()));
  texts.push(...[...map.matchAll(/(?:title="|<span>|<small>)([^"<]+)/g)].map((m) => m[1]));
  assert.ok(texts.length > 60, String(texts.length));
  const same = new Set(["Name"]);
  for (const text of texts) if (!same.has(text)) assert.notEqual(translate("en", text), text, text);
});

test("the service follows the meter's files, saves the collection and signals the radar", async (context) => {
  const folder = await mkdtemp(join(tmpdir(), "bb-pets-"));
  context.after(() => rm(folder, { recursive: true, force: true }));
  const views = [];
  const notices = [];
  const at = Date.now();
  await writeFile(join(folder, "pet-events.json"), JSON.stringify({ format: 1, session: 5, events: [list(1, A, [[1002, 1]], [[1002, 24]], at), souls(2, A, [[1002, 1]], at)] }));
  const open = () => createPetService({ folder, assetsFolder: join(folder, "none"), catalogPath, getSettings: async () => ({ language: "de", petTracker: settings() }), onView: (v) => views.push(v), onNotice: (n) => notices.push(n) });
  const service = await open();
  await service.start();
  assert.deepEqual(notices.map((n) => [n.pet, n.level, n.name]), [[1002, 2, "Fronarbeiter (Krall)"]]);
  assert.equal((await service.view()).status, "no-meter");
  await writeFile(join(folder, "pet-live.json"), JSON.stringify(live({ session: 5, at: Date.now(), around: { map: 1010, me: null, npcs: [] } })));
  await service.setEnabled(true);
  assert.equal(JSON.parse(await readFile(join(folder, "pet-control.json"), "utf8")).enabled, true);
  assert.equal(views.at(-1).status, "live");
  assert.equal(await service.setFavourite(1002, true), true);
  assert.equal(await service.setGoal(1002, 3), true);
  assert.equal(await service.setGoal(4711, 3), false);
  assert.equal(views.at(-1).rows[0].favourite, true);
  await service.stop();
  assert.equal(JSON.parse(await readFile(join(folder, "pet-control.json"), "utf8")).enabled, false);
  const again = await open();
  await again.start();
  const saved = (await again.collection()).pets.find((p) => p.id === 1002);
  assert.deepEqual([saved.level, saved.favourite, saved.goal], [2, true, 3]);
  assert.equal(notices.length, 1, "nothing is announced twice");
  await again.stop();
});

test("the radar lists the other pets of the area, fewest missing souls first", () => {
  const store = fresh();
  feed(store, [list(1, A, [[1002, 3]], [[1003, 4]])]);
  const krall = catalog.byId.get(1003).drops.find((d) => d.map === 1010) || catalog.data.pets.find((p) => p.id !== 1002 && p.drops.some((d) => d.map === 1010)).drops.find((d) => d.map === 1010);
  const view = (settings_) => radarView({ catalog, store, live: live({ around: { map: 1010, me: { pos: [krall.at[0], krall.at[1], 0], at: now }, npcs: [] } }), settings: { ...settings(), ...settings_ }, language: "de", now });
  const { area } = view({});
  assert.ok(area.count > 40 && area.rows.length === 40);
  assert.equal(area.rows[0].id, 1003);
  assert.ok(area.rows.every((r) => r.level === 0), "the pet's level, not the monster's");
  assert.ok(area.rows.every((r, i) => !i || r.toMax >= area.rows[i - 1].toMax && !("distance" in r)));
  assert.ok(!area.rows.some((r) => r.id === 1002), "complete pets stay hidden");
  assert.deepEqual(view({ showArea: false }).area, { count: area.count, rows: [] });
});

test("the map of a pet holds its spawns, the ones seen and you", () => {
  const pictures = JSON.parse(readFileSync(new URL("../electron/data/map-areas.json", import.meta.url)));
  const view = (more) => petMapView({ catalog, live: null, language: "de", now, id: 1002, pictures, ...more });
  const [map] = view({ live: live({ around: { map: 1010, me: { pos: [0, 0, 0], at: now }, npcs: [] } }), spots: { 2100075: [[-9000, 9000]] } }).maps;
  assert.deepEqual(map.me, { pos: [0, 0], estimated: false });
  assert.deepEqual(map.picture, { tiles: 4, size: 819200 });
  assert.equal(map.spawns.length, 3);
  assert.ok(map.spawns.some((s) => JSON.stringify(s.points) === "[[-10505,9810],[-9000,9000]]"));
  assert.equal(view().maps[0].me, null);
  assert.equal(view({ id: 9999 }), null);
});

test("places seen are learned once, on the right map only", () => {
  const spots = {};
  const seen = (map, pos) => learnSpots(spots, { around: { map, npcs: [{ npc: 2100075, pos }, { npc: 1, pos }] } }, catalog);
  assert.equal(seen(1010, [0, 0, 5]), true);
  assert.equal(seen(1010, [500, 0, 5]), false);
  assert.equal(seen(1110, [9000, 0, 5]), false);
  assert.equal(seen(1010, [5000, 0, 5]), true);
  assert.deepEqual(spots, { 2100075: [[0, 0], [5000, 0]] });
  assert.deepEqual(cleanSpots({ 2100075: [[1, 2], ["x", 3]], 5: [[1, 1]] }, catalog), { 2100075: [[1, 2]] });
});

test("every pet has its own portrait name", () => {
  const names = catalog.data.pets.map((p) => p.portrait);
  assert.equal(new Set(names).size, catalog.data.pets.length);
  assert.ok(names.every((n) => /^[A-Za-z]+(_[A-Z]{0,2}\d{2})+$/.test(n)));
});

test("portraits are loaded once, checked, kept, and never without permission", async (context) => {
  const folder = await mkdtemp(join(tmpdir(), "bb-portraits-"));
  context.after(() => rm(folder, { recursive: true, force: true }));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("x")]);
  const calls = [];
  let answer = () => new Response(png);
  let allowed = false;
  const open = () => createPetPortraits({ folder: join(folder, "p"), assetsFolder: join(folder, "own"), catalogPath, fetch: async (url) => { calls.push(url); return answer(); }, shrink: (d) => d, isAllowed: async () => allowed });
  let portraits = open();
  assert.equal(await portraits.get(1002), null);
  assert.equal(calls.length, 0);
  allowed = true;
  const both = await Promise.all([portraits.get(1002), portraits.get(1002)]);
  assert.ok(both.every((d) => d.equals(png)));
  assert.deepEqual(calls, ["https://assets.playnccdn.com/static-aion2-gamedata/resources/UT_Vehicle_Portrait_KrallReg_01.png"]);
  allowed = false;
  assert.ok((await open().get(1002)).equals(png), "kept ones need no network");
  allowed = true;
  portraits = open();
  const quiet = context.mock.method(console, "error", () => {});
  answer = () => new Response("<html>");
  assert.equal(await portraits.get(1003), null);
  assert.equal(await portraits.get(1003), null);
  assert.equal(calls.length, 2, "a failed one is not asked for again at once");
  assert.equal(quiet.mock.callCount(), 1);
  for (const id of [9999, 5, "../x", NaN]) assert.equal(await portraits.get(id), null);
});

test("every open region with pets has its whole map picture", () => {
  const pictures = JSON.parse(readFileSync(new URL("../electron/data/map-areas.json", import.meta.url)));
  const maps = new Set(catalog.data.pets.flatMap((p) => p.drops.filter((d) => d.at).map((d) => d.map)));
  for (const map of maps) {
    const has = (name) => existsSync(new URL("../assets/maps/" + map + "/" + name + ".webp", import.meta.url));
    assert.ok(has("overview"));
    for (let x = 0; x < pictures[map].tiles; x += 1) for (let y = 0; y < pictures[map].tiles; y += 1) assert.ok(has(x + "_" + y));
  }
});

test("running alone, the monsters coming and going keep the place up to date", () => {
  let seed = 7;
  const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const monsters = Array.from({ length: 900 }, (_, i) => ({ entity: i, npc: 2100075, pos: [random() * 120_000, random() * 30_000, 0] }));
  const me = { pos: [5_000, 15_000, 0], at: 0 };
  const visible = new Map();
  const errors = [];
  for (let at = 0; at <= 150_000; at += 250) {
    const real = [5_000 + at / 1000 * 700, 15_000 + Math.sin(at / 9000) * 6_000, 0];
    for (const m of monsters) {
      const far = Math.hypot(m.pos[0] - real[0], m.pos[1] - real[1]);
      if (!visible.has(m.entity) && far < 2_600) visible.set(m.entity, { ...m, at });
      else if (visible.has(m.entity) && far > 4_200) visible.delete(m.entity);
    }
    if (at > 10_000) {
      const place = locate({ me, npcs: [...visible.values()] }, at);
      assert.equal(place.estimated, true);
      errors.push(Math.hypot(place.pos[0] - real[0], place.pos[1] - real[1]) / 100);
    }
  }
  errors.sort((a, b) => a - b);
  assert.ok(errors[errors.length >> 1] < 20 && errors[Math.floor(errors.length * 0.95)] < 40, errors[errors.length >> 1] + " / " + errors[Math.floor(errors.length * 0.95)]);
});

test("what is worth it: fewest missing souls per spawn first, finished pets left out", () => {
  const store = fresh();
  feed(store, [list(1, A, catalog.collectable.map((p) => [p.id, 1]), [])]);
  const collection = store.collections[0];
  const before = worthView({ catalog, collection, language: "de" });
  assert.equal(before.length, 4, "the four open regions");
  for (const map of before) {
    assert.ok(map.name && map.pets.length <= 12 && map.pets.length > 0);
    map.pets.forEach((pet, i) => {
      assert.ok(pet.spawns > 0 && pet.monster && pet.name && pet.toMax === 100);
      if (i) assert.ok(pet.rounds >= map.pets[i - 1].rounds);
    });
  }
  const first = before[0].pets[0];
  collection.levels[first.id] = 3;
  const next = worthView({ catalog, collection, language: "de" });
  assert.ok(next.every((m) => m.pets.every((p) => p.id !== first.id)));
  const last = next[0].pets.at(-1);
  collection.levels[last.id] = 2; collection.points[last.id] = 74;
  assert.equal(worthView({ catalog, collection, language: "de" })[0].pets[0].id, last.id, "one soul left goes to the top");
  assert.deepEqual(worthView({ catalog, collection: null, language: "de" }), []);
});

test("the old sorting by distance becomes the one by missing souls", () => {
  assert.equal(cleanPetSettings({ sort: "distance" }).sort, "missing");
  assert.equal(cleanPetSettings({ sort: "progress" }).sort, "progress");
});

test("a favourite nearby is announced once, and again only after it was away", () => {
  const row = { id: 1, name: "Karpi", favourite: true, near: true, state: "partial", monsters: [{ name: "Karpfen" }] };
  const seen = new Map();
  const at = (minutes, more) => nearAlerts({ position: "exact", rows: [{ ...row, ...more }] }, seen, minutes * 60_000);
  assert.deepEqual(at(0), [{ kind: "near", pet: 1, name: "Karpi", monster: "Karpfen" }]);
  assert.equal(at(1).length, 0);
  assert.equal(at(2, { near: false }).length, 0);
  assert.equal(at(3).length, 0, "only out of sight for a moment");
  for (let m = 4; m < 20; m += 1) assert.equal(at(m).length, 0, "stays quiet while it is there");
  assert.equal(at(25).length, 1);
  assert.equal(at(60, { favourite: false }).length, 0);
  assert.equal(at(60, { state: "complete" }).length, 0);
});

test("the whole list counts at once, also before the game has named the character", () => {
  const store = fresh();
  feed(store, [list(1, A, [[1005, 2], [1007, 1]], [[1005, 40]])]);
  const nameless = { format: 1, session: 200, at: 50_000, who: null, gameActive: true };
  const status = () => radarStatus({ enabled: true, live: nameless, store, now: 50_000 });
  assert.equal(status(), "waiting", "a new run has not confirmed anything");
  feed(store, [list(1, null, [[1005, 2], [1007, 2]], [[1005, 60]])], 200);
  assert.equal(status(), "live");
  assert.deepEqual([store.collections[0].levels[1007], store.collections[0].points[1005]], [2, 60]);
  feed(store, [souls(2, null, [[1005, 5]]), { seq: 3, at: 3_000, who: A, type: "owner" }], 200);
  assert.equal(store.collections.length, 1);
  assert.equal(store.collections[0].points[1005], 65, "counted once");
  assert.equal(store.unowned, null);
});

test("a list without a name that fits no collection waits for its owner and touches no other", () => {
  let store = fresh();
  feed(store, [list(1, A, [[1005, 1]])]);
  const before = JSON.stringify(store.collections);
  const far = Array.from({ length: 20 }, (_, i) => [1005 + i, 3]);
  feed(store, [list(1, null, far), souls(2, null, [[1090, 6]])], 200);
  assert.equal(JSON.stringify(store.collections), before, "far past it: another account's");
  store = cleanPetStore(JSON.parse(JSON.stringify(store)));
  feed(store, [{ seq: 3, at: 3_000, who: { name: "Neu", server: 2301 }, type: "owner" }], 200);
  assert.equal(JSON.stringify([store.collections[0]]), before);
  assert.deepEqual([store.collections[1].server, store.collections[1].levels[1090], store.collections[1].points[1090]], [2301, 1, 1]);
  assert.equal(store.activeId, store.collections[1].id);
});

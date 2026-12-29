// The pet tracker's rules, without files, windows or a clock, so tests can
// run them alone. What the game sends and how souls count toward a level is
// ported from Shugo's Ledger (taengu/A2Tools-Plugins, pet-souls, GPL-3.0).
//
// Only what the game itself confirmed is counted: the whole list at login or
// on a map load, and each soul, level and unlock after it. Nothing is ever
// filled in: without a list for a character its collection is unknown.
export const LEVEL_COSTS = Object.freeze([5, 25, 75]);
export const MAX_LEVEL = LEVEL_COSTS.length;
export const TOTAL_SOULS = LEVEL_COSTS.reduce((sum, n) => sum + n, 0);
// pet-live.json is written at least every 2 s while the meter runs.
export const LIVE_MAX_AGE_MS = 7_000;
const FARMING_MS = 5 * 60_000;
// A break longer than this doesn't count as farming time.
const SESSION_BREAK_MS = 10 * 60_000;
const EXACT_MS = 3_000;
const ARRIVALS_MS = 8_000;
const STALE_POSITION_MS = 20_000;
const FORGET_M = 200;
const AREA_ROWS = 40;
// How far a list without a name may be past a collection to be taken for it.
const SAME_SOULS = 300;

const whole = (value, max = 1e9) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 && number <= max ? number : 0;
};
const isPetId = (id) => /^[1-9]\d{3}$/.test(String(id));
const text = (value, length) => String(value ?? "").trim().slice(0, length);

function cleanCounts(input, max) {
  const counts = {};
  for (const [id, value] of Object.entries(input && typeof input === "object" ? input : {})) {
    if (isPetId(id) && whole(value, max) > 0) counts[id] = whole(value, max);
  }
  return counts;
}

export function emptySession(at = 0) {
  return { startedAt: at, lastAt: 0, activeMs: 0, souls: {}, levelUps: 0, unlocked: 0 };
}

export function cleanPetStore(input) {
  const collections = (Array.isArray(input?.collections) ? input.collections : []).slice(0, 60).map((c) => ({
    id: text(c?.id, 60), server: whole(c?.server, 9999),
    characters: [...new Set((Array.isArray(c?.characters) ? c.characters : []).map((n) => text(n, 60)).filter(Boolean))].slice(0, 60),
    levels: cleanCounts(c?.levels, 20), points: cleanCounts(c?.points, 1_000_000),
    syncedAt: whole(c?.syncedAt, 1e14), updatedAt: whole(c?.updatedAt, 1e14),
    favourites: [...new Set((Array.isArray(c?.favourites) ? c.favourites : []).map(Number).filter(isPetId))],
    goals: cleanCounts(c?.goals, MAX_LEVEL),
    lastGains: cleanCounts(c?.lastGains, 1e14)
  })).filter((c) => c.id && c.server);
  const s = input?.session || {};
  return {
    format: 1,
    cursor: { session: whole(input?.cursor?.session, 1e14), seq: whole(input?.cursor?.seq, 1e12) },
    activeId: collections.some((c) => c.id === input?.activeId) ? input.activeId : null,
    // The run of the meter in which each collection was last confirmed.
    syncedRun: whole(input?.syncedRun, 1e14), syncedId: text(input?.syncedId, 60),
    // The last list that came without a name, until it is said whose it is.
    unowned: input?.unowned ? {
      run: whole(input.unowned.run, 1e14), at: whole(input.unowned.at, 1e14),
      levels: cleanCounts(input.unowned.levels, 20), points: cleanCounts(input.unowned.points, 1_000_000)
    } : null,
    collections,
    session: {
      startedAt: whole(s.startedAt, 1e14), lastAt: whole(s.lastAt, 1e14), activeMs: whole(s.activeMs, 1e12),
      souls: cleanCounts(s.souls, 1_000_000), levelUps: whole(s.levelUps), unlocked: whole(s.unlocked)
    }
  };
}

export function cleanPetSettings(input) {
  const number = (value, min, max, fallback) => Number.isFinite(Number(value)) && value !== null && value !== "" && value !== undefined
    ? Math.min(max, Math.max(min, Number(value))) : fallback;
  const point = Number.isFinite(input?.x) && Number.isFinite(input?.y) ? { x: Math.round(input.x), y: Math.round(input.y) } : {};
  return {
    enabled: input?.enabled === true,
    opacity: number(input?.opacity, 0.3, 1, 0.92),
    fontScale: Math.round(number(input?.fontScale, 80, 150, 100)),
    rowHeight: Math.round(number(input?.rowHeight, 44, 88, 58)),
    width: Math.round(number(input?.width, 280, 720, 380)),
    height: Math.round(number(input?.height, 160, 1000, 420)),
    locked: input?.locked === true,
    clickThrough: input?.clickThrough === true,
    onlyInGame: input?.onlyInGame === true,
    hideComplete: input?.hideComplete !== false,
    sort: input?.sort === "progress" ? "progress" : "missing",
    notifyLevelUps: input?.notifyLevelUps !== false,
    showArea: input?.showArea !== false,
    nearAlert: input?.nearAlert !== false,
    pictures: input?.pictures !== false,
    ...point
  };
}

// ---- Places seen -----------------------------------------------------------

const SPOT_GAP_M = 12;
const SPOTS_PER_NPC = 80;

/** Remembers where the game showed pet monsters. Returns whether a place is new. */
export function learnSpots(spots, live, catalog) {
  let changed = false;
  for (const npc of live?.around?.npcs || []) {
    const drop = catalog.byNpc.get(npc.npc)?.drop;
    if (!drop?.at || drop.map !== live.around.map) continue;
    const list = spots[npc.npc] ??= [];
    if (list.length >= SPOTS_PER_NPC || list.some((p) => metres(p, npc.pos) < SPOT_GAP_M)) continue;
    list.push([Math.round(npc.pos[0]), Math.round(npc.pos[1])]);
    changed = true;
  }
  return changed;
}

export function cleanSpots(input, catalog) {
  const spots = {};
  for (const [npc, list] of Object.entries(input && typeof input === "object" ? input : {})) {
    if (!catalog.byNpc.has(Number(npc)) || !Array.isArray(list)) continue;
    spots[npc] = list.filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).slice(0, SPOTS_PER_NPC);
  }
  return spots;
}

// ---- Collections ----------------------------------------------------------

const soulsDone = (level, points) => level >= MAX_LEVEL ? TOTAL_SOULS
  : Math.min(TOTAL_SOULS, LEVEL_COSTS.slice(0, level).reduce((sum, n) => sum + n, 0) + Math.min(points, LEVEL_COSTS[level]));

function countsOf(event) {
  const levels = {};
  const points = {};
  for (const [pet, level] of Array.isArray(event.levels) ? event.levels : []) if (isPetId(pet)) levels[pet] = whole(level, 20);
  for (const [pet, count] of Array.isArray(event.points) ? event.points : []) if (isPetId(pet)) points[pet] = whole(count, 1_000_000);
  return { levels, points };
}

// A game account shares one pet collection per server, and the game does not
// name the account. A character seen before belongs where it was. A new one
// joins a collection of its server only if its list is that collection or
// further on (souls are never lost); otherwise it is another account's.
const progressOf = (c) => [...new Set([...Object.keys(c.levels), ...Object.keys(c.points)])]
  .reduce((sum, id) => sum + soulsDone(c.levels[id] || 0, c.points[id] || 0), 0);
const continues = (counts, c) => progressOf(c) > 0 && Object.keys({ ...c.levels, ...c.points }).every((id) =>
  soulsDone(counts.levels[id] || 0, counts.points[id] || 0) >= soulsDone(c.levels[id] || 0, c.points[id] || 0));

// A list without a name: the one collection it continues, and only when it is
// hardly past it. Another account's list differs far more.
function sameCollection(store, counts) {
  const near = store.collections.filter((c) => continues(counts, c) && progressOf(counts) - progressOf(c) <= SAME_SOULS);
  return near.length === 1 ? near[0] : null;
}

function collectionFor(store, who, counts) {
  const onServer = store.collections.filter((c) => c.server === who.server);
  const known = onServer.find((c) => c.characters.includes(who.name));
  if (known || !counts) return known || null;
  const match = onServer.find((c) => continues(counts, c));
  if (match) { match.characters.push(who.name); return match; }
  let number = 1;
  while (store.collections.some((c) => c.id === who.server + "-" + number)) number += 1;
  const created = {
    id: who.server + "-" + number, server: who.server, characters: [who.name], levels: {}, points: {},
    syncedAt: 0, updatedAt: 0, favourites: [], goals: {}, lastGains: {}
  };
  store.collections.push(created);
  return created;
}

// Souls that reach what the level needs raise it; those past it stay.
function levelUp(collection, pet) {
  let raised = false;
  let level = collection.levels[pet] || 0;
  while (level < MAX_LEVEL && (collection.points[pet] || 0) >= LEVEL_COSTS[level]) {
    collection.points[pet] -= LEVEL_COSTS[level];
    level += 1;
    raised = true;
  }
  collection.levels[pet] = level;
  return raised;
}

function setLevel(collection, pet, level, paid) {
  const before = collection.levels[pet] || 0;
  if (before >= level) return false;
  collection.levels[pet] = level;
  if (paid) {
    const cost = LEVEL_COSTS.slice(before, level).reduce((sum, n) => sum + n, 0);
    collection.points[pet] = Math.max(0, (collection.points[pet] || 0) - cost);
  }
  return true;
}

/** Apply the meter's events not seen yet. Changes `store`; returns the level-ups. */
export function applyPetEvents(store, file) {
  const run = whole(file?.session, 1e14);
  if (!run || !Array.isArray(file.events)) return { changed: false, notices: [] };
  const newRun = store.cursor.session !== run;
  let last = newRun ? 0 : store.cursor.seq;
  const notices = [];
  let changed = false;
  for (const event of file.events) {
    const seq = whole(event?.seq, 1e12);
    if (seq <= last) continue;
    last = seq;
    changed = true;
    const at = whole(event.at, 1e14);
    const who = text(event.who?.name, 60) && whole(event.who?.server, 9999)
      ? { name: text(event.who.name, 60), server: whole(event.who.server, 9999) } : null;
    if (event.type === "list") {
      const counts = countsOf(event);
      // Without a name it is kept until the meter says whose it is
      // ("owner"), and shown at once where there is no doubt.
      store.unowned = who ? null : { run, at, levels: { ...counts.levels }, points: { ...counts.points } };
      const collection = who ? collectionFor(store, who, counts) : sameCollection(store, counts);
      if (!collection) { store.syncedRun = 0; continue; }
      Object.assign(collection, counts, { syncedAt: at, updatedAt: at });
      store.activeId = collection.id;
      store.syncedRun = run;
      store.syncedId = collection.id;
      continue;
    }
    if (event.type === "owner") {
      const list = store.unowned;
      store.unowned = null;
      if (!who || list?.run !== run) continue;
      const collection = collectionFor(store, who, list);
      Object.assign(collection, { levels: list.levels, points: list.points, syncedAt: list.at, updatedAt: at });
      store.activeId = collection.id;
      store.syncedRun = run;
      store.syncedId = collection.id;
      continue;
    }
    // What comes before the name counts for the list it follows.
    const unowned = who || store.unowned?.run !== run ? null : store.unowned;
    // Without a name: only while this run already has a confirmed collection.
    const collection = who ? collectionFor(store, who, null)
      : store.syncedRun === run ? store.collections.find((c) => c.id === store.syncedId) : null;
    const session = store.session;
    if (!session.startedAt) session.startedAt = at;
    if (session.lastAt && at > session.lastAt) session.activeMs += at - session.lastAt <= SESSION_BREAK_MS ? at - session.lastAt : 0;
    session.lastAt = Math.max(session.lastAt, at);
    const notice = (pet) => {
      const level = collection.levels[pet];
      if (level === 1) session.unlocked += 1; else session.levelUps += 1;
      notices.push({ pet: Number(pet), level, at });
    };
    if (event.type === "souls") {
      for (const [pet, amount] of Array.isArray(event.souls) ? event.souls : []) {
        if (!isPetId(pet) || !whole(amount, 1000)) continue;
        session.souls[pet] = (session.souls[pet] || 0) + amount;
        if (unowned) {
          unowned.points[pet] = (unowned.points[pet] || 0) + amount;
          levelUp(unowned, pet);
        }
        if (!collection) continue;
        collection.points[pet] = (collection.points[pet] || 0) + amount;
        collection.lastGains[pet] = at;
        if (levelUp(collection, pet)) notice(pet);
      }
    } else if (isPetId(event.pet) && (event.type === "level" || event.type === "unlocked")) {
      if (unowned) setLevel(unowned, event.pet, whole(event.level, 20), event.type === "level");
      if (collection && setLevel(collection, event.pet, whole(event.level, 20), event.type === "level")) notice(event.pet);
    }
    if (collection) {
      collection.updatedAt = Math.max(collection.updatedAt, at);
      store.activeId = collection.id;
    }
  }
  if (newRun || last !== store.cursor.seq) { store.cursor = { session: run, seq: last }; changed = true; }
  return { changed, notices };
}

// ---- Views ----------------------------------------------------------------

export function petState(collection, id) {
  if (!collection) return { known: false, level: 0, souls: 0, need: 0, toNext: null, toMax: null, progress: 0, total: 0, state: "unknown" };
  const level = Math.min(MAX_LEVEL, collection.levels[id] || 0);
  const complete = level >= MAX_LEVEL;
  const need = complete ? 0 : LEVEL_COSTS[level];
  const souls = complete ? 0 : Math.min(need, collection.points[id] || 0);
  const done = soulsDone(level, collection.points[id] || 0);
  return {
    known: true, level, souls, need, toNext: need - souls, toMax: TOTAL_SOULS - done,
    progress: complete ? 1 : souls / need, total: done / TOTAL_SOULS,
    state: complete ? "complete" : level === 0 ? "new" : "partial"
  };
}

export function createCatalog(data) {
  const byId = new Map(data.pets.map((pet) => [pet.id, pet]));
  const byNpc = new Map();
  for (const pet of data.pets) {
    for (const drop of pet.drops) {
      if (!byNpc.has(drop.npc)) byNpc.set(drop.npc, { drop, pets: [] });
      byNpc.get(drop.npc).pets.push(pet);
    }
  }
  // it and pl have no game texts: English, as the game itself shows there.
  const pick = (words, language) => words ? words[language === "pt-BR" ? "pt" : language] || words.en || "" : "";
  return {
    data, byId, byNpc,
    // Special pets come complete and pets not released yet can't be had.
    collectable: data.pets.filter((pet) => pet.genus !== "special" && !pet.unreleased),
    petName: (pet, language) => pick(pet.name, language) || "#" + pet.id,
    genusName: (genus, language) => pick(data.genus[genus], language),
    text: (id, language) => pick(data.texts[id], language),
    mapName: (id, language) => pick(data.texts[data.maps[id]?.name], language)
  };
}

const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / 100;

// Where you are. The game states it when you fight, dodge, mount, glide,
// teleport or change maps, never for running alone. In between, the monsters
// in view follow you: one comes into view within ENTER_M of you and stays in
// view until you are farther away than KEEP_M, so each that is there, comes
// or goes moves the place along. Always marked as estimated.
const ENTER_M = 33;
const KEEP_M = 45;
export function locate(around, now) {
  const me = around?.me || null;
  if (me && now - me.at <= EXACT_MS) return { pos: me.pos, estimated: me.rough === true, at: me.at };
  const npcs = around?.npcs || [];
  const recent = npcs.filter((n) => (!me || n.at > me.at) && now - n.at <= ARRIVALS_MS
    && (!me || metres(n.pos, me.pos) <= 60 + 15 * (n.at - me.at) / 1000));
  const middleOf = (list) => [0, 1].map((i) => list.reduce((sum, n) => sum + n.pos[i], 0) / list.length);
  let start = me?.pos.slice(0, 2) || null;
  if (recent.length >= 2) {
    // They come into view mostly ahead of you.
    const middle = middleOf(recent);
    const [dx, dy] = me ? [me.pos[0] - middle[0], me.pos[1] - middle[1]] : [0, 0];
    const length = Math.hypot(dx, dy);
    const back = Math.min(1500, length);
    start = length ? [middle[0] + dx / length * back, middle[1] + dy / length * back] : middle;
  } else if (!start) {
    if (npcs.length < 2) return null;
    start = middleOf([...npcs].sort((a, b) => b.at - a.at).slice(0, 6));
  } else if (npcs.length >= 3) {
    // Far from everything in view: you have moved on since.
    const near = npcs.map((n) => metres(n.pos, start)).sort((a, b) => a - b);
    if (near[near.length >> 1] > 2 * KEEP_M) start = middleOf([...npcs].sort((a, b) => b.at - a.at).slice(0, 6));
  }
  const pos = [...start];
  // One whose leaving was missed must not hold the place back.
  const bounds = npcs.filter((n) => metres(n.pos, start) <= 3 * KEEP_M)
    .map((n) => ({ pos: n.pos, limit: (now - n.at <= 2_000 ? ENTER_M : KEEP_M) * 100 }));
  for (let round = 0; round < 25; round += 1) {
    let moved = 0;
    for (const { pos: other, limit } of bounds) {
      const [dx, dy] = [other[0] - pos[0], other[1] - pos[1]];
      const length = Math.hypot(dx, dy);
      if (length <= limit) continue;
      const step = (length - limit) / length / 2;
      pos[0] += dx * step;
      pos[1] += dy * step;
      moved += length - limit;
    }
    if (moved < 50) break;
  }
  const shifted = !me || metres(pos, me.pos) > 1;
  return { pos, estimated: shifted || now - me.at > STALE_POSITION_MS, at: shifted ? now : me.at };
}

export function radarStatus({ enabled, live, store, now }) {
  if (!enabled) return "off";
  if (!live || Math.abs(now - whole(live.at, 1e14)) > LIVE_MAX_AGE_MS) return "no-meter";
  const collection = activeCollection(store, live);
  if (!collection || (!live.who && store.syncedRun !== live.session)) return "waiting";
  return store.syncedRun === live.session && store.syncedId === collection.id ? "live" : "saved";
}

// The collection of who is playing; without the meter, the last one shown.
export function activeCollection(store, live) {
  if (live?.who?.name) return store.collections.find((c) => c.server === live.who.server && c.characters.includes(live.who.name.trim())) || null;
  return store.collections.find((c) => c.id === store.activeId) || null;
}

// Pets of the map you are on whose monsters are not in view, each with the
// monster that has the most spawns there; the fewest missing souls first.
function areaRows({ catalog, collection, settings, language, map, skip }) {
  const rows = [];
  for (const pet of catalog.data.pets) {
    if (skip.has(pet.id) || pet.unreleased) continue;
    const drops = pet.drops.filter((d) => d.map === map);
    if (!drops.length) continue;
    const state = petState(collection, pet.id);
    if (state.state === "complete" && settings.hideComplete) continue;
    const best = drops.reduce((a, b) => (b.spawns || 0) > (a.spawns || 0) ? b : a);
    rows.push({
      id: pet.id, name: catalog.petName(pet, language), genus: pet.genus, genusName: catalog.genusName(pet.genus, language), ...state,
      monster: catalog.text(best.name, language), zone: catalog.text(best.zones[0], language)
    });
  }
  rows.sort((a, b) => orders[settings.sort](a, b) || a.id - b.id);
  return { count: rows.length, rows: settings.showArea ? rows.slice(0, AREA_ROWS) : [] };
}

const last = (value) => value ?? Infinity;
const orders = {
  missing: (a, b) => (last(a.toMax) > last(b.toMax)) - (last(a.toMax) < last(b.toMax)),
  progress: (a, b) => b.total - a.total
};

export function radarView({ catalog, store, live, settings, language, now }) {
  const status = radarStatus({ enabled: settings.enabled, live, store, now });
  const fresh = status !== "off" && status !== "no-meter";
  const collection = activeCollection(store, fresh ? live : null);
  const around = fresh ? live.around : null;
  const place = around ? locate(around, now) : null;
  const near = new Map();
  for (const npc of around?.npcs || []) {
    const entry = catalog.byNpc.get(npc.npc);
    if (!entry) continue;
    if (place && metres(place.pos, npc.pos) > FORGET_M) continue;
    for (const pet of entry.pets) {
      if (!near.has(pet.id)) near.set(pet.id, []);
      near.get(pet.id).push({ npc: npc.npc, drop: entry.drop });
    }
  }
  const favourites = new Set(collection?.favourites || []);
  const farmed = Object.entries(collection?.lastGains || {}).filter(([, at]) => fresh && now - at <= FARMING_MS).map(([id]) => Number(id));
  const rows = [...new Set([...near.keys(), ...favourites, ...farmed])].map((id) => {
    const pet = catalog.byId.get(id);
    if (!pet) return null;
    const state = petState(collection, id);
    const favourite = favourites.has(id);
    if (state.state === "complete" && settings.hideComplete && !favourite) return null;
    const monsters = near.get(id) || [];
    const kinds = new Map();
    for (const m of monsters) kinds.set(m.npc, { ...(kinds.get(m.npc) || { name: catalog.text(m.drop.name, language), level: m.drop.level, count: 0 }), count: (kinds.get(m.npc)?.count || 0) + 1 });
    return {
      id, name: catalog.petName(pet, language), genus: pet.genus, genusName: catalog.genusName(pet.genus, language), ...state,
      favourite, goal: collection?.goals[id] || 0, farming: farmed.includes(id), near: monsters.length,
      monsters: [...kinds.values()].sort((a, b) => b.count - a.count).slice(0, 3)
    };
  }).filter(Boolean);
  // What is in view comes before favourites that are not.
  rows.sort((a, b) => b.favourite - a.favourite || (b.near > 0) - (a.near > 0) || orders[settings.sort](a, b) || a.id - b.id);
  return {
    status, rows, area: around?.map ? areaRows({ catalog, collection, settings, language, map: around.map, skip: new Set(rows.map((row) => row.id)) }) : { count: 0, rows: [] },
    map: fresh && around?.map ? catalog.mapName(around.map, language) || null : null, mapId: around?.map || null,
    character: fresh ? live.who?.name || null : null, syncedAt: collection?.syncedAt || null,
    gameActive: fresh ? live.gameActive === true : null
  };
}

/**
 * Favourites whose monsters have just come into view. `seen` remembers, per
 * pet, when its monsters were last there: one that is only out of sight for a
 * moment is not announced again.
 */
const ALERT_AGAIN_MS = 3 * 60_000;
export function nearAlerts(view, seen, now) {
  const alerts = [];
  for (const row of view.rows) {
    if (!row.favourite || !row.near || row.state === "complete") continue;
    if (now - (seen.get(row.id) ?? -Infinity) > ALERT_AGAIN_MS) {
      alerts.push({ kind: "near", pet: row.id, name: row.name, monster: row.monsters[0]?.name || "" });
    }
    seen.set(row.id, now);
  }
  return alerts;
}

/**
 * What is quickest to finish, per open region: the souls still missing over
 * the spawns of the monster that has the most of them there. Every one of
 * these monsters drops souls for sure (chance 100 %), but the game does not
 * say how many, so this is an order, not a time.
 */
export function worthView({ catalog, collection, language, rows = 12 }) {
  if (!collection) return [];
  const maps = new Map();
  for (const pet of catalog.collectable) {
    const state = petState(collection, pet.id);
    if (state.state === "complete") continue;
    const best = new Map();
    for (const drop of pet.drops) {
      if (drop.at && drop.spawns && drop.spawns > (best.get(drop.map)?.spawns || 0)) best.set(drop.map, drop);
    }
    for (const [map, drop] of best) {
      if (!maps.has(map)) maps.set(map, []);
      maps.get(map).push({
        id: pet.id, name: catalog.petName(pet, language), genus: pet.genus, ...state, monster: catalog.text(drop.name, language), monsterLevel: drop.level,
        zone: catalog.text(drop.zones[0], language), spawns: drop.spawns, rounds: state.toMax / drop.spawns, favourite: collection.favourites.includes(pet.id)
      });
    }
  }
  return [...maps].map(([id, list]) => ({
    id, name: catalog.mapName(id, language), open: list.length,
    pets: list.sort((a, b) => a.rounds - b.rounds || a.toMax - b.toMax || a.id - b.id).slice(0, rows)
  })).sort((a, b) => b.open - a.open || a.id - b.id);
}

/** The map of one pet: per region the places its monsters are known to spawn at, and you. */
export function petMapView({ catalog, live, language, now, id, spots, pictures }) {
  const pet = catalog.byId.get(id);
  if (!pet) return null;
  const around = live && Math.abs(now - whole(live.at, 1e14)) <= LIVE_MAX_AGE_MS ? live.around : null;
  const place = around ? locate(around, now) : null;
  const ids = [...new Set(pet.drops.map((d) => d.map))].sort((a, b) => (b === around?.map) - (a === around?.map));
  const maps = [];
  for (const map of ids) {
    const name = catalog.mapName(map, language);
    // An instance is a map of its own per difficulty.
    if (!pictures?.[map] && maps.some((m) => m.name === name)) continue;
    maps.push({
      id: map, name, picture: pictures?.[map] || null,
      spawns: pet.drops.filter((d) => d.map === map && d.at).map((d) => ({
        name: catalog.text(d.name, language), level: d.level, chance: d.chance, count: d.spawns,
        zone: d.zones.map((z) => catalog.text(z, language)).filter(Boolean).join(", "), points: [d.at, ...(spots?.[d.npc] || [])]
      })),
      me: map === around?.map && place ? { pos: place.pos.slice(0, 2).map(Math.round), estimated: place.estimated } : null
    });
  }
  return { id: pet.id, name: catalog.petName(pet, language), genus: pet.genus, genusName: catalog.genusName(pet.genus, language), maps, chests: pet.chests.length };
}

export function collectionView({ catalog, store, live, language, now, enabled, here }) {
  const fresh = live && Math.abs(now - whole(live.at, 1e14)) <= LIVE_MAX_AGE_MS;
  const collection = activeCollection(store, fresh && live.who ? live : null);
  const pets = catalog.data.pets.filter((pet) => !pet.unreleased || (collection?.levels[pet.id] || 0) > 0).map((pet) => ({
    id: pet.id, name: catalog.petName(pet, language), genus: pet.genus, genusName: catalog.genusName(pet.genus, language),
    ...petState(collection, pet.id), special: pet.genus === "special",
    favourite: collection?.favourites.includes(pet.id) || false, goal: collection?.goals[pet.id] || 0,
    regions: [...new Set(pet.drops.map((d) => catalog.mapName(d.map, language)).filter(Boolean))],
    drops: pet.drops.map((d) => ({
      name: catalog.text(d.name, language), level: d.level, chance: d.chance, spawns: d.spawns,
      map: catalog.mapName(d.map, language), zones: d.zones.map((z) => catalog.text(z, language)).filter(Boolean)
    })),
    chests: pet.chests.map((c) => catalog.text(c, language))
  }));
  // Special pets come complete: they take no souls and don't count here.
  for (const pet of pets) if (pet.special && pet.known) Object.assign(pet, { toNext: null, toMax: null, need: 0, souls: 0, state: pet.level > 0 ? "complete" : "new", progress: pet.level > 0 ? 1 : 0 });
  const counted = pets.filter((pet) => !pet.special);
  const session = store.session;
  const souls = Object.values(session.souls).reduce((sum, n) => sum + n, 0);
  return {
    status: radarStatus({ enabled: true, live, store, now }), radar: enabled,
    collection: collection ? { id: collection.id, server: collection.server, characters: collection.characters, syncedAt: collection.syncedAt } : null,
    summary: collection ? {
      total: counted.length, unlocked: counted.filter((p) => p.level > 0).length, complete: counted.filter((p) => p.level >= MAX_LEVEL).length,
      soulsDone: counted.reduce((sum, p) => sum + TOTAL_SOULS - p.toMax, 0), soulsTotal: counted.length * TOTAL_SOULS
    } : null,
    genus: Object.keys(catalog.data.genus).map((id) => ({ id, name: catalog.genusName(id, language) })),
    pets,
    session: {
      startedAt: session.startedAt || null, souls, levelUps: session.levelUps, unlocked: session.unlocked, activeMs: session.activeMs,
      // Too short a time gives a meaningless rate.
      perHour: session.activeMs >= 5 * 60_000 ? Math.round(souls * 3_600_000 / session.activeMs) : null,
      top: Object.entries(session.souls).sort((a, b) => b[1] - a[1]).slice(0, 5)
        .map(([id, count]) => ({ id: Number(id), name: catalog.byId.has(Number(id)) ? catalog.petName(catalog.byId.get(Number(id)), language) : "#" + id, count }))
    },
    worth: worthView({ catalog, collection, language }), here: here || null,
    source: catalog.data.source
  };
}

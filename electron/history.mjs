// The history of a character: a snapshot of its values and equipment each time
// they changed.
//
// Nothing is cut off at a number of entries. Older than KEEP_ALL_MS, a day
// keeps its last snapshot and every change of equipment; past MAX_ENTRIES the
// oldest are thinned further. The first one always stays.
//
// On disk (packHistory) each item is written once and the snapshots point to
// it: hundreds of snapshots share a few dozen items.
const DAY_MS = 24 * 60 * 60_000;
const KEEP_ALL_MS = 30 * DAY_MS;
const MAX_ENTRIES = 3_000;
const MAX_ITEMS = 40;
const FORMAT = 2;

export function safeImageUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || (url.hostname !== "profileimg.plaync.com" && !url.hostname.endsWith(".playnccdn.com"))) return "";
    return url.href.slice(0, 1200);
  } catch { return ""; }
}

export function cleanHistoryItem(input) {
  if (!input || typeof input !== "object") return null;
  const slotPos = Number.isSafeInteger(input.slotPos) ? input.slotPos : null;
  return {
    id: String(input.id || "").slice(0, 100),
    slotPos: slotPos,
    slotPosName: String(input.slotPosName || "Ausrüstung").slice(0, 80),
    name: String(input.name || "Unbekanntes Item").slice(0, 120),
    grade: String(input.grade || "").slice(0, 60),
    enchantLevel: Number.isFinite(input.enchantLevel) ? Math.max(0, Math.min(100, Math.round(input.enchantLevel))) : 0,
    exceedLevel: Number.isFinite(input.exceedLevel) ? Math.max(0, Math.min(100, Math.round(input.exceedLevel))) : 0,
    itemLevel: Number.isFinite(input.itemLevel) ? Math.max(0, Math.min(100000, Math.round(input.itemLevel))) : null,
    iconUrl: safeImageUrl(input.iconUrl)
  };
}

const isPacked = (input) => input?.format === FORMAT && Array.isArray(input.items) && Array.isArray(input.snapshots);

function unpack(input) {
  return input.snapshots.map((row) => {
    if (!Array.isArray(row)) return null;
    const [at, combatPower, gearScore, items] = row;
    const available = Array.isArray(items);
    return { at, combatPower, gearScore, equipmentAvailable: available, equipment: available ? items.map((index) => input.items[index]).filter(Boolean) : null };
  });
}

/** The history as the program uses it, from either form. Equal items are one object. */
export function cleanHistory(input) {
  const rows = isPacked(input) ? unpack(input) : Array.isArray(input) ? input : [];
  const bySource = new Map();
  const byContent = new Map();
  const item = (source) => {
    if (bySource.has(source)) return bySource.get(source);
    let cleaned = cleanHistoryItem(source);
    if (cleaned) {
      const content = JSON.stringify(cleaned);
      if (byContent.has(content)) cleaned = byContent.get(content); else byContent.set(content, cleaned);
    }
    bySource.set(source, cleaned);
    return cleaned;
  };
  const value = (number) => Number.isFinite(number) ? Math.max(0, Math.round(number)) : null;
  return rows.map((snapshot) => {
    if (!snapshot || typeof snapshot !== "object" || !Number.isFinite(snapshot.at)) return null;
    const at = Math.round(snapshot.at);
    if (!Number.isSafeInteger(at) || Math.abs(at) > 8_640_000_000_000_000) return null;
    const equipmentAvailable = snapshot.equipmentAvailable === true && Array.isArray(snapshot.equipment);
    return {
      at: Math.max(0, at), combatPower: value(snapshot.combatPower), gearScore: value(snapshot.gearScore), equipmentAvailable,
      equipment: equipmentAvailable ? snapshot.equipment.slice(0, MAX_ITEMS).map(item).filter(Boolean) : null
    };
  }).filter(Boolean);
}

/** The history as it is written to disk. */
export function packHistory(history) {
  const items = [];
  const indexes = new Map();
  const byContent = new Map();
  const index = (item) => {
    if (!indexes.has(item)) {
      const content = JSON.stringify(item);
      if (!byContent.has(content)) byContent.set(content, items.push(item) - 1);
      indexes.set(item, byContent.get(content));
    }
    return indexes.get(item);
  };
  const snapshots = history.map((s) => [s.at, s.combatPower, s.gearScore, s.equipmentAvailable ? s.equipment.map(index) : null]);
  return { format: FORMAT, items, snapshots };
}

const gear = (snapshot) => snapshot.equipmentAvailable
  ? JSON.stringify(snapshot.equipment.map((i) => [i.slotPos, i.slotPosName, i.id, i.name, i.grade, i.enchantLevel, i.exceedLevel, i.itemLevel])) : null;
const dayOf = (at) => { const date = new Date(at); return date.getFullYear() * 10_000 + date.getMonth() * 100 + date.getDate(); };

/** Sums up old days (see above). Expects the oldest first. */
export function thinHistory(history, now = Date.now()) {
  const recent = now - KEEP_ALL_MS;
  let worn = null;
  const kept = history.filter((snapshot, i) => {
    const wears = gear(snapshot);
    const changed = wears !== null && worn !== null && wears !== worn;
    if (wears !== null) worn = wears;
    const next = history[i + 1];
    return i === 0 || !next || changed || snapshot.at >= recent || dayOf(next.at) !== dayOf(snapshot.at);
  });
  if (kept.length <= MAX_ENTRIES) return kept;
  // Every other one of the older half, until it fits.
  let list = kept;
  while (list.length > MAX_ENTRIES) {
    const half = list.length >> 1;
    list = list.filter((_, i) => i === 0 || i >= half || i % 2 === 0);
  }
  return list;
}

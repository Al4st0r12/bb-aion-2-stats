import { copyFile, mkdir, readFile, readdir, unlink } from "node:fs/promises";
import { constants } from "node:fs";
import { basename, dirname, join } from "node:path";
import { writeFileAtomically } from "./atomic-file.mjs";

// Sole owner of settings.json (profiles, history, notes, preferences). The
// pet collection (pet-collection.json) is kept by a second store of this kind.
//
// Rules that keep profiles from getting lost:
// - Every change runs through mutate(), one after the other, on the newest state.
// - A damaged or missing file is never treated as "no profiles": it is set
//   aside and the newest valid backup is used instead.
// - A file that exists but cannot be read (locked) is never overwritten.
// - Before each replacement the last valid state is kept as a backup, at most
//   every ten minutes. What the player entered (options.essential) and the
//   state at exit are backed up at once.
const BACKUP_INTERVAL_MS = 10 * 60_000;
const DAILY_BACKUPS = 7;
const DAMAGED_COPIES = 5;
const READ_RETRY_MS = [40, 80, 160, 320, 600];

export class SettingsUnavailableError extends Error {
  constructor(cause) {
    super("settings.json exists but cannot be read; it was left untouched.");
    this.cause = cause;
  }
}

export function isValidSettings(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  // `profile` is the single-profile format of the first versions.
  return Array.isArray(value.profiles) ? value.profiles.length > 0 : Boolean(value.profile && typeof value.profile === "object");
}

export function createSettingsStore(options) {
  const target = options.path;
  const clean = options.clean;
  const now = options.now || Date.now;
  const wait = options.delay || function(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); };
  const read = options.readFile || readFile;
  const write = options.write || writeFileAtomically;
  const isValid = options.isValid || isValidSettings;
  // How the state is written; clean() must read that form and the old one.
  let encode = options.encode || null;
  const essential = options.essential || function() { return ""; };
  const folder = dirname(target);
  const stem = basename(target, ".json");
  const backupPath = join(folder, stem + ".backup.json");
  const dailyFolder = join(folder, stem + "-backups");

  let current = null;
  let currentText = null;
  let loading = null;
  let queue = Promise.resolve();
  let lastBackupAt = -Infinity;
  let backedUpText = null;
  let recovery = null;

  async function inspect(path) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        const text = await read(path, "utf8");
        try {
          const value = JSON.parse(text.replace(/^\uFEFF/, ""));
          return isValid(value) ? { state: "valid", value, text } : { state: "damaged" };
        } catch { return { state: "damaged" }; }
      } catch (error) {
        if (error?.code === "ENOENT") return { state: "missing" };
        if (attempt >= READ_RETRY_MS.length) return { state: "unreadable", error };
        await wait(READ_RETRY_MS[attempt]);
      }
    }
  }

  async function dailyBackups() {
    const names = await readdir(dailyFolder).catch(function() { return []; });
    return names.filter(function(name) { return name.startsWith(stem + "-") && /-\d{4}-\d{2}-\d{2}\.json$/.test(name); }).sort().reverse();
  }

  async function keepDaily(text) {
    const day = new Date(now()).toISOString().slice(0, 10);
    const names = await dailyBackups();
    if (!names.includes(stem + "-" + day + ".json")) {
      await mkdir(dailyFolder, { recursive: true });
      await write(join(dailyFolder, stem + "-" + day + ".json"), text);
      names.unshift(stem + "-" + day + ".json");
    }
    for (const name of names.slice(DAILY_BACKUPS)) await unlink(join(dailyFolder, name)).catch(function() {});
  }

  async function setAsideDamaged() {
    const stamp = new Date(now()).toISOString().replace(/[:.]/g, "-");
    const name = stem + ".defekt-" + stamp + ".json";
    // A failed copy must stop the start: the next save would replace the original.
    await copyFile(target, join(folder, name));
    const old = (await readdir(folder)).filter(function(entry) { return entry.startsWith(stem + ".defekt-"); }).sort().reverse();
    for (const entry of old.slice(DAMAGED_COPIES)) await unlink(join(folder, entry)).catch(function() {});
    return name;
  }

  async function newestBackup() {
    const candidates = [backupPath, ...(await dailyBackups()).map(function(name) { return join(dailyFolder, name); })];
    for (const path of candidates) {
      const found = await inspect(path);
      if (found.state === "valid") return { ...found, path };
    }
    return null;
  }

  async function loadFromDisk() {
    const main = await inspect(target);
    if (main.state === "unreadable") throw new SettingsUnavailableError(main.error);
    if (main.state === "valid") {
      // An older program can't read a new form: the last file it wrote is
      // kept for good, and without that copy nothing is changed over.
      const keep = options.keepBefore?.(main.value);
      if (keep) {
        try { await copyFile(target, join(folder, stem + "." + keep + ".json"), constants.COPYFILE_EXCL); }
        catch (error) { if (error?.code !== "EEXIST") encode = null; }
      }
      current = clean(main.value);
      currentText = main.text;
      // Backups are a safety net: a failure here must not block the program.
      await keepDaily(main.text).catch(function() {});
      return;
    }
    const damagedCopy = main.state === "damaged" ? await setAsideDamaged() : null;
    const backup = await newestBackup();
    if (backup) {
      await write(target, backup.text);
      current = clean(backup.value);
      currentText = backup.text;
    } else {
      current = clean({});
      currentText = null;
    }
    if (backup || damagedCopy) {
      recovery = { restored: Boolean(backup), source: backup ? basename(backup.path) : null, damagedCopy, profiles: backup ? current.profiles?.length || 0 : 0 };
    }
  }

  function ready() {
    if (current) return Promise.resolve();
    loading ??= loadFromDisk().finally(function() { loading = null; });
    return loading;
  }

  async function backUp(text) {
    if (text === null || text === backedUpText) return;
    try { await write(backupPath, text); backedUpText = text; lastBackupAt = now(); } catch {}
  }

  async function persist(next) {
    const text = encode ? JSON.stringify(encode(next)) : JSON.stringify(next, null, 2);
    if (text === currentText) return;
    if (currentText !== null && now() - lastBackupAt >= BACKUP_INTERVAL_MS) {
      await backUp(currentText);
      await keepDaily(currentText).catch(function() {});
    }
    await write(target, text);
    currentText = text;
    if (essential(next) !== essential(current)) await backUp(text);
  }

  return {
    // Shared current state. Read only: change it through mutate().
    async peek() { await ready(); return current; },
    async read() { await ready(); return structuredClone(current); },
    // The mutator gets a copy of the newest state; returning null saves nothing.
    mutate(mutator) {
      const task = queue.then(async function() {
        await ready();
        const draft = structuredClone(current);
        const result = await mutator(draft);
        if (result !== null) {
          const next = clean(draft);
          await persist(next);
          current = next;
        }
        return result;
      });
      queue = task.catch(function() {});
      return task;
    },
    async flush() { await queue; },
    async close() { await queue; await backUp(currentText); },
    takeRecovery() { const value = recovery; recovery = null; return value; }
  };
}

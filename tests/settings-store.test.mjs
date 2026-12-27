import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createSettingsStore, SettingsUnavailableError } from "../electron/settings-store.mjs";

const clean = (saved) => ({
  profiles: Array.isArray(saved.profiles) && saved.profiles.length ? saved.profiles : [{ id: "profile-1", label: "Profil 1" }],
  note: saved.note || ""
});
const two = { profiles: [{ id: "a", label: "Alastor" }, { id: "b", label: "Twink" }] };
async function setup(t, content, options = {}) {
  const folder = await mkdtemp(join(tmpdir(), "bb-store-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const path = join(folder, "settings.json");
  if (content !== undefined) await writeFile(path, typeof content === "string" ? content : JSON.stringify(content));
  const open = (extra = {}) => createSettingsStore({ path, clean, delay: async () => {}, ...options, ...extra });
  return { folder, path, open, saved: async () => JSON.parse(await readFile(path, "utf8")) };
}

test("a fresh install starts with one empty profile and reports no recovery", async (t) => {
  const { open } = await setup(t);
  const store = open();
  assert.equal((await store.read()).profiles[0].label, "Profil 1");
  assert.equal(store.takeRecovery(), null);
});

test("simultaneous changes all survive", async (t) => {
  const { open, saved } = await setup(t, two);
  const store = open();
  await Promise.all([
    store.mutate(async (s) => { await new Promise((r) => setTimeout(r, 15)); s.profiles[0].stats = 1; return s; }),
    store.mutate((s) => { s.note = "x"; return s; }),
    store.mutate((s) => { s.profiles.push({ id: "c" }); return s; })
  ]);
  const file = await saved();
  assert.equal(file.profiles.length, 3);
  assert.equal(file.profiles[0].stats, 1);
  assert.equal(file.note, "x");
});

for (const [name, broken] of [["cut off", '{"profiles":[{"id":"a"'], ["empty", ""], ["zero bytes after a power cut", "\0".repeat(200)], ["without profiles", "{}"]]) {
  test("a settings file that is " + name + " is set aside and restored from the backup", async (t) => {
    const { folder, path, open, saved } = await setup(t, two);
    await open().read(); // keeps today's copy
    await writeFile(path, broken);
    const store = open();
    assert.deepEqual((await store.read()).profiles.map((p) => p.label), ["Alastor", "Twink"]);
    assert.equal((await saved()).profiles.length, 2, "restored on disk at once");
    const damaged = (await readdir(folder)).filter((n) => n.startsWith("settings.defekt-"));
    assert.equal(damaged.length, 1);
    assert.equal(await readFile(join(folder, damaged[0]), "utf8"), broken, "the damaged file stays available");
    const recovery = store.takeRecovery();
    assert.equal(recovery.restored, true);
    assert.equal(recovery.profiles, 2);
    assert.equal(store.takeRecovery(), null, "reported once");
  });
}

test("a missing file is restored from the backup", async (t) => {
  const { path, open } = await setup(t, two);
  await open().read();
  await rm(path);
  assert.equal((await open().read()).profiles.length, 2);
});

test("a damaged file without a backup is kept, never silently replaced", async (t) => {
  const { folder, open } = await setup(t, "{kaputt");
  const store = open();
  await store.mutate((s) => { s.note = "neu"; return s; });
  const copy = (await readdir(folder)).find((n) => n.startsWith("settings.defekt-"));
  assert.equal(await readFile(join(folder, copy), "utf8"), "{kaputt");
  assert.deepEqual(store.takeRecovery().restored, false);
});

test("a locked file is never treated as empty and never overwritten", async (t) => {
  let locked = true;
  const { open, saved } = await setup(t, two);
  const store = open({ readFile: async (path, enc) => {
    if (locked) throw Object.assign(new Error("locked"), { code: "EBUSY" });
    return readFile(path, enc);
  } });
  await assert.rejects(store.mutate((s) => { s.note = "x"; return s; }), SettingsUnavailableError);
  assert.deepEqual(await saved(), two);
  locked = false;
  assert.equal((await store.read()).profiles.length, 2, "works again once the lock is gone");
});

test("a failed save keeps the previous state in memory and on disk", async (t) => {
  let fail = false;
  const { open, saved, path } = await setup(t, two);
  const store = open({ write: async (target, text) => {
    if (fail && target === path) throw Object.assign(new Error("full"), { code: "ENOSPC" });
    await mkdir(join(target, ".."), { recursive: true });
    await writeFile(target, text);
  } });
  await store.read();
  fail = true;
  await assert.rejects(store.mutate((s) => { s.profiles = []; return s; }));
  assert.equal((await store.read()).profiles.length, 2);
  assert.deepEqual(await saved(), two);
});

test("a new profile is in the backup at once, everything else at the latest on exit", async (t) => {
  const { path, open } = await setup(t, two, { essential: (s) => JSON.stringify(s.profiles.map((p) => p.id)) });
  const store = open();
  await store.mutate((s) => { s.note = "1"; return s; });
  await store.mutate((s) => { s.profiles.push({ id: "c", label: "Neu" }); return s; });
  await writeFile(path, "");
  assert.equal((await open().read()).profiles.length, 3);
  await store.mutate((s) => { s.note = "zuletzt"; return s; });
  await store.close();
  await writeFile(path, "");
  assert.equal((await open().read()).note, "zuletzt");
});

test("returning null saves nothing and callers cannot change the shared state", async (t) => {
  const { open } = await setup(t, two);
  const store = open();
  assert.equal(await store.mutate((s) => { s.note = "x"; return null; }), null);
  (await store.read()).profiles.length = 0;
  assert.equal((await store.peek()).profiles.length, 2);
  assert.equal((await store.peek()).note, "");
});

test("daily copies are limited to seven", async (t) => {
  let now = Date.UTC(2026, 11, 1);
  const { folder, open } = await setup(t, two, { now: () => now });
  for (let day = 0; day < 10; day += 1) { await open().read(); now += 86_400_000; }
  const names = (await readdir(join(folder, "settings-backups"))).sort();
  assert.equal(names.length, 7);
  assert.equal(names.at(-1), "settings-2026-12-10.json");
});

test("a new form on disk: the old file is kept once, and the new one reads back", async (t) => {
  const { folder, open, saved } = await setup(t, { ...two, note: "alt" });
  const options = { encode: (s) => ({ ...s, form: 2 }), keepBefore: (s) => s.form === 2 ? null : "vorher" };
  const store = open(options);
  await store.mutate((s) => { s.note = "neu"; return s; });
  assert.equal((await saved()).form, 2);
  const kept = JSON.parse(await readFile(join(folder, "settings.vorher.json"), "utf8"));
  assert.equal(kept.note, "alt");
  const again = open(options);
  assert.equal((await again.read()).note, "neu");
  assert.equal(JSON.parse(await readFile(join(folder, "settings.vorher.json"), "utf8")).note, "alt", "never overwritten");
});

test("without that copy the old form stays", async (t) => {
  const { folder, open, saved } = await setup(t, two);
  const store = open({ encode: (s) => ({ ...s, form: 2 }), keepBefore: () => "fehlt/ordner" });
  await store.mutate((s) => { s.note = "neu"; return s; });
  assert.equal((await saved()).form, undefined);
  assert.equal((await saved()).note, "neu");
  assert.ok((await readdir(folder)).includes("settings.json"));
});

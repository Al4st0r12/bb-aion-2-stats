import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rename, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileAtomically } from "../electron/atomic-file.mjs";

async function temporaryFolder() {
  return mkdtemp(join(tmpdir(), "bb-aion-settings-"));
}

test("settings replacement retries a transient Windows EPERM and preserves the new JSON", async function() {
  const folder = await temporaryFolder();
  try {
    const target = join(folder, "settings.json");
    await writeFile(target, "{\"old\":true}", "utf8");
    let attempts = 0;
    const fileOps = {
      mkdir: async function() {},
      writeFile,
      unlink,
      rename: async function(source, destination) {
        attempts += 1;
        if (attempts === 1) throw Object.assign(new Error("temporary Windows lock"), { code: "EPERM" });
        return rename(source, destination);
      }
    };

    await writeFileAtomically(target, "{\"new\":true}", { fileOps, delay: async function() {}, makeId: () => "retry" });
    assert.equal(attempts, 2);
    assert.deepEqual(JSON.parse(await readFile(target, "utf8")), { new: true });
    assert.deepEqual(await readdir(folder), ["settings.json"]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("a persistent rename lock keeps the previous settings and removes its temporary file", async function() {
  const folder = await temporaryFolder();
  try {
    const target = join(folder, "settings.json");
    await writeFile(target, "{\"preserved\":true}", "utf8");
    let attempts = 0;
    const fileOps = {
      mkdir: async function() {},
      writeFile,
      unlink,
      rename: async function() {
        attempts += 1;
        throw Object.assign(new Error("persistent Windows lock"), { code: "EBUSY" });
      }
    };

    await assert.rejects(
      writeFileAtomically(target, "{\"replacement\":true}", { fileOps, delay: async function() {}, makeId: () => "locked" }),
      { code: "EBUSY" }
    );
    assert.equal(attempts, 7);
    assert.deepEqual(JSON.parse(await readFile(target, "utf8")), { preserved: true });
    assert.deepEqual(await readdir(folder), ["settings.json"]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("concurrent settings replacements use different temporary files", async function() {
  const folder = await temporaryFolder();
  try {
    const target = join(folder, "settings.json");
    const temporaryPaths = new Set();
    const fileOps = {
      mkdir: async function() {},
      writeFile: async function(path, contents, options) {
        temporaryPaths.add(path);
        return writeFile(path, contents, options);
      },
      unlink,
      rename
    };

    await Promise.all([
      writeFileAtomically(target, "{\"generation\":1}", { fileOps, makeId: () => "first" }),
      writeFileAtomically(target, "{\"generation\":2}", { fileOps, makeId: () => "second" })
    ]);
    assert.equal(temporaryPaths.size, 2);
    assert.ok([1, 2].includes(JSON.parse(await readFile(target, "utf8")).generation));
    assert.deepEqual(await readdir(folder), ["settings.json"]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

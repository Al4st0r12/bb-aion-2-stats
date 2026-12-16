import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dpsRoot = join(root, "dps-engine");

async function loadCharacterClassMap() {
  const source = await readFile(join(dpsRoot, "public", "src", "js", "bb-character-card-data.js"), "utf8");
  const match = source.match(/window\.bbCharacterCardData\s*=\s*(\{[\s\S]*\});\s*$/);
  assert.ok(match, "character class data should remain valid JSON");
  return JSON.parse(match[1]);
}

test("Brawler class aliases select the Brawler emblem in the DPS character card", async () => {
  const data = await loadCharacterClassMap();
  for (const alias of ["brawler", "fighter", "faustkämpfer", "권성"]) {
    assert.equal(data.jobs[alias], "bb-class-brawler.png", alias);
  }
});

test("DPS Brawler artwork uses the same official emblem as the desktop profile", async () => {
  const official = await readFile(join(root, "assets", "aion2", "class_icon_brawler.png"));
  for (const asset of ["bb-class-brawler.png", "권성.png"]) {
    const copy = await readFile(join(dpsRoot, "public", "assets", asset));
    assert.deepEqual(copy, official, asset + " should match the official class emblem");
  }
});

test("private DPS build enables only the read-only public class lookup", async () => {
  const rootPackage = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const dpsPackage = JSON.parse(await readFile(join(dpsRoot, "package.json"), "utf8"));
  const command = dpsPackage.scripts["build:bb-aion:local"];
  assert.match(rootPackage.scripts["build:dps"], /build:bb-aion:local/);
  assert.match(command, /--features desktop,bb-public-profile/);
  assert.doesNotMatch(command, /\bonline\b/);
});

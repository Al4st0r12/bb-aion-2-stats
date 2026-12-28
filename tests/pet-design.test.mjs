import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createPetService } from "../electron/pet-service.mjs";
import { cleanPetSettings } from "../electron/pet-tracker.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFile(join(root, path), "utf8");
const names = (text, pattern) => [...new Set([...text.matchAll(pattern)].map((match) => match[1]))].sort();

test("the meter, the choices, the OBS source and the pet radar know the same designs", async () => {
  const choices = names(await read("dps-engine/index.html"), /data-bb-theme-choice="(\w+)"/g);
  assert.equal(choices.length, 15);
  assert.deepEqual(names(await read("electron/pet-themes.css"), /^:root\[data-design="(\w+)"\]\{/gm), choices);
  for (const [path, list] of [["dps-engine/public/src/js/bb-appearance.js", /THEMES = new Set\(\[(.*?)\]/], ["electron/obs-server.mjs", /bbThemes = new Set\(\[(.*?)\]/], ["electron/obs-dps.js", /allowedThemes = new Set\(\[(.*?)\]/]]) {
    assert.deepEqual(names((await read(path)).match(list)[1], /"(\w+)"/g), choices, path);
  }
});

test("the radar gets the meter's design when it changes, and nothing else from the file", async () => {
  const folder = await mkdtemp(join(tmpdir(), "bb-design-"));
  const seen = [];
  const settings = { language: "de", petTracker: cleanPetSettings({ enabled: true }) };
  const service = await createPetService({ folder, catalogPath: join(root, "electron/data/pet-catalog.json"), getSettings: async () => settings, onDesign: (name) => seen.push(name) });
  try {
    await writeFile(join(folder, "dps-design.json"), '{"format":1,"theme":"reef"}');
    await service.start();
    await service.setEnabled(true);
    assert.equal(service.design(), "reef");
    await service.setEnabled(false);
    await writeFile(join(folder, "dps-design.json"), '{"format":1,"theme":"x\\" onload=1"}');
    await service.setEnabled(true);
    assert.equal(service.design(), "");
    assert.deepEqual(seen, ["reef", ""]);
  } finally {
    await service.stop?.();
    await rm(folder, { recursive: true, force: true });
  }
});

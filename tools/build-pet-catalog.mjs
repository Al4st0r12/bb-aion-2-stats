// Builds electron/data/pet-catalog.json from the pet data of
// https://github.com/taengu/A2Tools-Plugins (plugins/pet-souls, GPL-3.0),
// which its author read from the Global client's own tables.
//
//   git clone https://github.com/taengu/A2Tools-Plugins <folder>
//   node tools/build-pet-catalog.mjs <folder>
//
// Not taken over: maps/ and maps.js. Those map pictures and spawn points come
// from Aion 2 Timers, whose permission covers the original plugin only. Our
// maps come from tools/build-maps.py.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const repo = process.argv[2];
if (!repo) throw new Error("Usage: node tools/build-pet-catalog.mjs <A2Tools-Plugins folder>");
const folder = join(repo, "plugins", "pet-souls");
const context = vm.createContext({});
const code = ["pets.js", "sources.js"].map((file) => readFileSync(join(folder, file), "utf8")).join("\n");
vm.runInContext(code + "\n;globalThis.data = { PET_NAMES, PET_GENUS, GENUS_NAMES, PET_SOURCES, SOURCE_TEXT };", context);
// Pet id -> name of its portrait on NCSOFT's own picture server, each one
// checked there on 2026-12-27. The program loads them from there; no picture
// is part of this repository.
const PORTRAITS = JSON.parse(readFileSync(new URL("pet-portraits.json", import.meta.url), "utf8"));
const { PET_NAMES, PET_GENUS, GENUS_NAMES, PET_SOURCES, SOURCE_TEXT } = context.data;

const LANGUAGES = ["en", "de", "fr", "es", "pt", "ko", "ja"];
// A name spelled as in English is kept once.
const words = (text) => Object.fromEntries(LANGUAGES.filter((l) => text?.[l] && (l === "en" || text[l] !== text.en)).map((l) => [l, text[l]]));
const texts = {};
const textIds = new Map();
const textId = (key) => {
  if (!SOURCE_TEXT[key]) return null;
  if (!textIds.has(key)) {
    textIds.set(key, String(textIds.size));
    texts[textIds.get(key)] = words(SOURCE_TEXT[key]);
  }
  return textIds.get(key);
};
const maps = {};
const pets = Object.keys(PET_NAMES).map((id) => {
  const source = PET_SOURCES[id];
  const drops = (source?.drops || []).filter((d) => d.npcId).map((d) => {
    maps[d.mapId] ??= { name: textId(d.map), region: d.region };
    // World units (cm): one spawn of the monster, the nearest to a teleport,
    // and that teleport.
    for (const k of [d.kibelisk, ...Object.values(d.bySide || {})]) {
      if (!k?.to) continue;
      const teleports = maps[d.mapId].teleports ??= [];
      if (!teleports.some((t) => t.at[0] === k.to[0] && t.at[1] === k.to[1])) teleports.push({ name: textId(k.name), at: k.to });
    }
    return { npc: d.npcId, name: textId(d.npc), level: d.level, map: d.mapId, chance: d.chance || null, spawns: d.spawns || 0, zones: (d.zones || []).map(textId).filter(Boolean), ...(d.kibelisk?.at ? { at: d.kibelisk.at } : {}) };
  }).sort((a, b) => b.spawns - a.spawns);
  return {
    id: Number(id), genus: PET_GENUS[id] || null, name: words(PET_NAMES[id]), portrait: PORTRAITS[id] || null, drops,
    chests: [...new Set((source?.chests || []).map((c) => textId(c.name)).filter(Boolean))],
    ...(source?.unreleased ? { unreleased: true } : {})
  };
});
const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
const catalog = {
  format: 1,
  source: {
    name: "Shugo's Ledger (A2Tools-Plugins)", url: "https://github.com/taengu/A2Tools-Plugins", license: "GPL-3.0",
    commit: git("log", "-1", "--format=%H", "--", "plugins/pet-souls"), date: git("log", "-1", "--format=%cs", "--", "plugins/pet-souls")
  },
  // Souls from each level to the next: unlock, level 2, level 3.
  levels: [5, 25, 75],
  genus: Object.fromEntries(Object.entries(GENUS_NAMES).map(([id, text]) => [id, words(text)])),
  maps, texts, pets
};
const target = join(dirname(fileURLToPath(import.meta.url)), "../electron/data/pet-catalog.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(catalog) + "\n");
console.log(`${pets.length} pets, ${pets.filter((p) => p.drops.length).length} from monsters, ${Object.keys(maps).length} maps, ${catalog.source.date}`);

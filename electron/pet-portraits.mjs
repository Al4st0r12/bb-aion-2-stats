import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { writeFileAtomically } from "./atomic-file.mjs";

// The game's own pet portraits, from the picture server NCSOFT runs for its
// AION 2 pages (the DPS meter takes its skill icons from there too). Each is
// loaded the first time it is shown, made smaller and kept in the program's
// data folder. Only the picture's name goes out. No picture ships with the
// program: AION 2 artwork (c) NCSOFT.
export const PORTRAIT_SCHEME = "bb-pet";
const SOURCE = "https://assets.playnccdn.com/static-aion2-gamedata/resources/UT_Vehicle_Portrait_";
const MAX_BYTES = 1024 * 1024;
const PARALLEL = 4;
const RETRY_MS = 5 * 60_000;
const TIMEOUT_MS = 15_000;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const isPng = (data) => data.length > 8 && data.subarray(0, 8).equals(PNG);

/** `catalogPath`: the pet catalog, which names the pictures. `shrink(png)`: a smaller PNG, or null when it can't be read. */
export function createPetPortraits({ folder, assetsFolder, catalogPath, fetch, shrink, isAllowed, now = Date.now }) {
  const catalog = readFile(catalogPath, "utf8").then((text) => new Map(JSON.parse(text).pets
    .filter((pet) => /^[A-Za-z]+(_[A-Z]{0,2}\d{2})+$/.test(pet.portrait || "")).map((pet) => [pet.id, pet.portrait])));
  // Said once, where it is used.
  catalog.catch(() => {});
  const running = new Map();
  const failed = new Map();
  const waiting = [];
  let active = 0;

  async function slot(task) {
    if (active >= PARALLEL) await new Promise((resolve) => waiting.push(resolve));
    active += 1;
    try { return await task(); } finally { active -= 1; waiting.shift()?.(); }
  }

  async function download(id, name) {
    const response = await fetch(SOURCE + name + ".png", { redirect: "error", credentials: "omit", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok || Number(response.headers.get("content-length")) > MAX_BYTES) throw new Error("HTTP " + response.status);
    const data = Buffer.from(await response.arrayBuffer());
    if (data.length > MAX_BYTES || !isPng(data)) throw new Error("not a portrait");
    const small = shrink(data);
    if (!small || !isPng(small)) throw new Error("unreadable portrait");
    await writeFileAtomically(join(folder, id + ".png"), small).catch((error) => console.error("Pet portrait:", error));
    return small;
  }

  async function load(id) {
    // A picture of your own in assets/pets goes first.
    for (const path of [join(assetsFolder, id + ".png"), join(folder, id + ".png")]) {
      const data = await readFile(path).catch(() => null);
      if (data && isPng(data)) return data;
    }
    const name = (await catalog).get(id);
    if (!name || now() - (failed.get(id) ?? -Infinity) < RETRY_MS || !await isAllowed()) return null;
    try { return await slot(() => download(id, name)); }
    catch (error) {
      failed.set(id, now());
      console.error("Pet portrait " + id + ":", error?.message || error);
      return null;
    }
  }

  return {
    async getAll() {
      let misses = 0;
      for (const id of (await catalog).keys()) {
        if (!await isAllowed()) return;
        misses = await this.get(id) ? 0 : misses + 1;
        // Offline, or the server is gone: the next start tries again.
        if (misses === 3) return;
      }
    },
    /** PNG data, or null: the windows then draw their own emblem. */
    get(id) {
      if (!Number.isInteger(id) || id < 1000 || id > 9999) return Promise.resolve(null);
      if (!running.has(id)) running.set(id, load(id).finally(() => running.delete(id)));
      return running.get(id);
    }
  };
}

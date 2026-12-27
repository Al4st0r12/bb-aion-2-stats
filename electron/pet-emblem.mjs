// Portrait of a pet: the game's own picture from pet-portraits.mjs (bb-pet:),
// and until it is there, or without one, a uniform emblem drawn here in the
// colour of the pet's family.
const RETRY_MS = 60_000;
const loaded = new Set();
const missing = new Map();
const NS = "http://www.w3.org/2000/svg";
const shapes = {
  cogni: ["M12 4a6 6 0 0 0-3.6 10.8V17h7.2v-2.2A6 6 0 0 0 12 4Z", "M9.4 19.4h5.2"],
  fera: ["M12 11.2c-2.6 0-5 2.6-5 5 0 1.7 1.2 2.5 2.6 2.5.9 0 1.5-.4 2.4-.4s1.5.4 2.4.4c1.4 0 2.6-.8 2.6-2.5 0-2.4-2.4-5-5-5Z", "M6.2 11.3v.01M9.6 7v.01M14.4 7v.01M17.8 11.3v.01"],
  natura: ["M5.5 18.5C5 10.5 10 5.5 18.5 5.5c.5 8.5-4.5 13.5-13 13Z", "M5.5 18.5 13.5 10.5"],
  varian: ["M12 4.5 18.5 8.2v7.6L12 19.5l-6.5-3.7V8.2Z", "M12 12v7.5M12 12 5.5 8.2M12 12l6.5-3.8"],
  special: ["m12 4.5 2.3 4.9 5.2.7-3.8 3.7.9 5.3L12 16.5l-4.6 2.6.9-5.3-3.8-3.7 5.2-.7Z"]
};

export function petPortrait(pet) {
  const frame = document.createElement("span");
  frame.className = "pet-portrait";
  frame.dataset.genus = pet.genus || "special";
  frame.setAttribute("aria-hidden", "true");
  const emblem = document.createElementNS(NS, "svg");
  emblem.setAttribute("viewBox", "0 0 24 24");
  for (const d of shapes[pet.genus] || shapes.special) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    emblem.append(path);
  }
  // Seen before, it comes from memory: no flash of the emblem.
  if (!loaded.has(pet.id)) frame.append(emblem);
  if (Date.now() - (missing.get(pet.id) ?? 0) > RETRY_MS) {
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    image.loading = loaded.has(pet.id) ? "eager" : "lazy";
    image.decoding = loaded.has(pet.id) ? "sync" : "async";
    image.onload = () => { loaded.add(pet.id); emblem.remove(); };
    image.onerror = () => { loaded.delete(pet.id); missing.set(pet.id, Date.now()); image.replaceWith(emblem); };
    image.src = "bb-pet://portrait/" + pet.id;
    frame.append(image);
  }
  return frame;
}

export function levelPips(pet) {
  const pips = document.createElement("span");
  pips.className = "pet-pips";
  pips.setAttribute("aria-hidden", "true");
  for (let level = 1; level <= 3; level += 1) {
    const pip = document.createElement("i");
    pip.dataset.on = String(pet.known && pet.level >= level);
    pips.append(pip);
  }
  return pips;
}

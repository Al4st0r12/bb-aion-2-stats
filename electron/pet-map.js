import { applyStaticTranslations, normalizeLanguage, t } from "./i18n.mjs";
import { petPortrait } from "./pet-emblem.mjs";

// Where a pet spawns: the region's map, a red dot per known spawn, a blue one
// for you. Everything is placed once; moving and zooming only shift it, and
// while you walk only the blue dot moves. World units are cm, the origin is
// in the middle of the picture, north is -y.
const api = window.bbAionStats;
const byId = (id) => document.getElementById(id);
const stage = byId("map-stage");
const world = byId("map-world");
const tiles = byId("map-tiles");
const dots = byId("map-dots");
const SHARP = 2_600;
const MAX_SCALE = 0.02;
let language = "de";
let data = null;
let mapId = null;
let view = null;
let drawn = "";
let marks = [];
let me = null;
// The dot whose explanation is open: its mark, or "me".
let picked = null;
let frame = 0;

const current = () => data?.maps.find((m) => m.id === mapId) || null;

function fit() {
  const map = current();
  const { width, height } = stage.getBoundingClientRect();
  if (!map?.picture || !width || !height) return;
  const points = map.spawns.flatMap((s) => s.points);
  if (map.me) points.push(map.me.pos);
  if (!points.length) points.push([-map.picture.size / 4, -map.picture.size / 4], [map.picture.size / 4, map.picture.size / 4]);
  const [x, y] = [0, 1].map((i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]);
  const scale = Math.min(width / (x[1] - x[0] + 20_000), height / (y[1] - y[0] + 20_000), 0.006) * 0.85;
  view = { x: (x[0] + x[1]) / 2, y: (y[0] + y[1]) / 2, scale };
}

// The whole map small, and over it the sharp pieces in sight.
function pieces(map, width, height) {
  const { size, tiles: count } = map.picture;
  const add = (file, x, y, side) => {
    if (tiles.querySelector('[data-file="' + file + '"]')) return;
    const image = document.createElement("img");
    image.dataset.file = file;
    image.alt = "";
    image.draggable = false;
    image.decoding = "async";
    image.src = "../assets/maps/" + map.id + "/" + file + ".webp";
    // One unit of the page is ten metres, so that the numbers stay small.
    Object.assign(image.style, { left: x / 1000 + "px", top: y / 1000 + "px", width: side / 1000 + 0.02 + "px", height: side / 1000 + 0.02 + "px" });
    tiles.append(image);
  };
  add("overview", -size / 2, -size / 2, size);
  if (size * view.scale <= SHARP) return;
  const part = size / count;
  for (let x = 0; x < count; x += 1) for (let y = 0; y < count; y += 1) {
    const [left, top] = [x * part - size / 2, y * part - size / 2];
    if ((left - view.x) * view.scale < width / 2 && (left + part - view.x) * view.scale > -width / 2
      && (top - view.y) * view.scale < height / 2 && (top + part - view.y) * view.scale > -height / 2) add(x + "_" + y, left, top, part);
  }
}

function place() {
  frame = 0;
  const map = current();
  if (!map?.picture || !view) return;
  const { width, height } = stage.getBoundingClientRect();
  pieces(map, width, height);
  world.style.transform = "translate(" + (width / 2 - view.x * view.scale) + "px," + (height / 2 - view.y * view.scale) + "px) scale(" + view.scale * 1000 + ")";
  const put = (node, pos) => { node.style.transform = "translate(" + (width / 2 + (pos[0] - view.x) * view.scale) + "px," + (height / 2 + (pos[1] - view.y) * view.scale) + "px)"; };
  for (const mark of marks) put(mark.node, mark.pos);
  if (me) put(me, map.me.pos);
  explain(map, width, height);
}
const metres = (a, b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 100);
// What the picked dot is, in a small box beside it.
function explain(map, width, height) {
  const info = byId("map-info");
  if (picked === "me" && !me) picked = null;
  info.hidden = !picked;
  if (!picked) return;
  const own = picked === "me";
  const pos = own ? map.me.pos : picked.pos;
  const lines = [];
  if (own) lines.push(t(language, map.me.estimated ? "Du (ungefähr)" : "Du"), t(language, map.me.estimated ? "Deine geschätzte Position" : "Deine Position"));
  else {
    const { spawn, seen } = picked;
    lines.push(spawn.name + " · " + t(language, "Level {level}", { level: spawn.level }), spawn.zone,
      t(language, seen ? "Hier hast du das Monster schon gesehen" : "Bekannter Spawnpunkt"),
      [spawn.count ? t(language, "{count} Spawns", { count: spawn.count }) : "", spawn.chance ? t(language, "Chance {chance}", { chance: spawn.chance }) : ""].filter(Boolean).join(" · "));
    if (map.me) lines.push((map.me.estimated ? "≈ " : "") + t(language, "{count} m von dir entfernt", { count: metres(pos, map.me.pos) }));
  }
  info.replaceChildren(...lines.filter(Boolean).map((line, index) => {
    const node = document.createElement(index ? "span" : "strong");
    node.textContent = line;
    return node;
  }));
  const [x, y] = [width / 2 + (pos[0] - view.x) * view.scale, height / 2 + (pos[1] - view.y) * view.scale];
  const left = Math.max(6, Math.min(width - info.offsetWidth - 6, x - info.offsetWidth / 2));
  const above = y - info.offsetHeight - 14;
  info.style.transform = "translate(" + left + "px," + (above >= 6 ? above : y + 14) + "px)";
}
function pick(value) {
  picked = picked === value ? null : value;
  for (const mark of marks) mark.node.setAttribute("aria-pressed", String(picked === mark));
  me?.setAttribute("aria-pressed", String(picked === "me"));
  if (!frame) frame = requestAnimationFrame(place);
}

// Moving the section carries the blue dot along at once; only walking glides.
function redraw() {
  stage.classList.add("jump");
  if (!frame) frame = requestAnimationFrame(place);
}

function dot(className, title) {
  const node = document.createElement("button");
  node.type = "button";
  node.className = className;
  node.setAttribute("aria-label", title);
  node.setAttribute("aria-pressed", "false");
  dots.append(node);
  return node;
}

function render() {
  if (!data) return;
  if (!current()) mapId = data.maps[0]?.id ?? null;
  const map = current();
  // Everything but your place: only when it has changed.
  const state = JSON.stringify([data.id, data.name, language, mapId, data.maps.map((m) => m.id), map?.spawns]);
  if (state !== drawn) {
    const [petBefore, , , mapBefore] = drawn ? JSON.parse(drawn) : [];
    drawn = state;
    const other = petBefore !== data.id || mapBefore !== mapId;
    byId("map-name").textContent = data.name;
    byId("map-state").textContent = data.genusName;
    if (petBefore !== data.id) byId("map-portrait").replaceChildren(petPortrait(data));
    const tabs = byId("map-tabs");
    tabs.hidden = data.maps.length < 2;
    tabs.replaceChildren(...data.maps.map((m) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = m.name;
      button.setAttribute("aria-pressed", String(m.id === mapId));
      button.addEventListener("click", () => { mapId = m.id; render(); });
      return button;
    }));
    const empty = byId("map-empty");
    empty.hidden = Boolean(map?.picture);
    empty.textContent = map ? t(language, "Dieses Pet gibt es in der Instanz {name}. Für Instanzen gibt es keine Karte.", { name: map.name })
      : t(language, data.chests ? "Fällt bei keinem Monster. Seelen nur aus Pet-Seelen-Truhen." : "Zur Herkunft liegen keine gesicherten Daten vor.");
    if (mapBefore !== mapId) tiles.replaceChildren();
    dots.replaceChildren();
    me = null;
    marks = (map?.spawns || []).flatMap((spawn) => spawn.points.map((pos, index) => {
      const mark = { pos, spawn, seen: index > 0, node: dot("dot", spawn.name + " · " + t(language, "Level {level}", { level: spawn.level })) };
      mark.node.addEventListener("click", () => pick(mark));
      return mark;
    }));
    // Drawn anew because a place was added: the open one stays open.
    const open = other || picked === "me" ? null : picked && marks.find((mark) => String(mark.pos) === String(picked.pos));
    if (other || picked !== "me") picked = null;
    if (open) pick(open);
    if (other) fit();
    stage.classList.add("jump");
  } else stage.classList.remove("jump");
  if (map?.me && !me) { me = dot("dot me", ""); me.addEventListener("click", () => pick("me")); stage.classList.add("jump"); }
  if (!map?.me && me) { me.remove(); me = null; }
  if (me) me.setAttribute("aria-label", t(language, map.me.estimated ? "Du (ungefähr)" : "Du"));
  if (!frame) frame = requestAnimationFrame(place);
}

function zoom(factor, at) {
  const map = current();
  if (!view || !map?.picture) return;
  const { left, top, width, height } = stage.getBoundingClientRect();
  const scale = Math.min(MAX_SCALE, Math.max(300 / map.picture.size, view.scale * factor));
  // What is under the mouse stays there.
  const [x, y] = at ? [at.clientX - left - width / 2, at.clientY - top - height / 2] : [0, 0];
  view = { x: view.x + x / view.scale - x / scale, y: view.y + y / view.scale - y / scale, scale };
  redraw();
}
byId("map-in").addEventListener("click", () => zoom(1.5));
byId("map-out").addEventListener("click", () => zoom(1 / 1.5));
byId("map-fit").addEventListener("click", () => { fit(); redraw(); });
stage.addEventListener("wheel", (event) => { event.preventDefault(); zoom(event.deltaY > 0 ? 1 / 1.2 : 1.2, event); }, { passive: false });
let drag = null;
stage.addEventListener("pointerdown", (event) => {
  if (!view || event.button !== 0 || event.target.closest("button")) return;
  if (picked) pick(picked);
  drag = [event.clientX, event.clientY];
  stage.setPointerCapture(event.pointerId);
  stage.classList.add("drag");
});
stage.addEventListener("pointermove", (event) => {
  if (!drag) return;
  view.x -= (event.clientX - drag[0]) / view.scale;
  view.y -= (event.clientY - drag[1]) / view.scale;
  drag = [event.clientX, event.clientY];
  redraw();
});
for (const name of ["pointerup", "pointercancel"]) stage.addEventListener(name, () => { drag = null; stage.classList.remove("drag"); });
new ResizeObserver(() => { if (!view) fit(); redraw(); }).observe(stage);
byId("map-close").addEventListener("click", () => { void api.closePetMap(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") void api.closePetMap(); });

function show(value) {
  if (!value) return;
  if (data?.id !== value.id) mapId = null;
  data = value;
  render();
}
api.onPetMap(show);
api.onLanguageChanged((value) => { language = normalizeLanguage(value); applyStaticTranslations(document, language); render(); });
const initial = await api.loadPetMap();
if (initial) {
  language = normalizeLanguage(initial.language);
  applyStaticTranslations(document, language);
  show(initial.pet);
}

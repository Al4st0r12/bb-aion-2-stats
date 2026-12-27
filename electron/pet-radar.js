import { applyStaticTranslations, localeTag, normalizeLanguage, t } from "./i18n.mjs";
import { levelPips, petPortrait } from "./pet-emblem.mjs";

const api = window.bbAionStats;
const list = document.getElementById("radar-list");
const scroll = document.getElementById("radar-scroll");
const area = { head: document.getElementById("radar-area"), list: document.getElementById("radar-area-list"), more: document.getElementById("radar-more") };
const lock = document.getElementById("radar-lock");
let language = "de";
let view = null;
let settings = null;
let noticeTimer = null;
const tags = { new: "NEU", partial: "UNVOLLSTÄNDIG", complete: "VOLLSTÄNDIG", unknown: "UNBEKANNT" };

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const distance = (m) => new Intl.NumberFormat(localeTag(language), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(m / 1000) + " km";

function statusText() {
  if (!view) return "";
  if (view.status === "no-meter") return t(language, "DPS-Meter läuft nicht. Starte es im Hauptprogramm, damit das Radar Daten erhält.");
  if (view.status === "waiting") return t(language, "Warte auf deine Pet-Liste vom Spiel. Sie kommt beim Einloggen oder Gebietswechsel.");
  return "";
}

function row(pet, far) {
  const item = el("li");
  item.dataset.pet = pet.id;
  item.dataset.state = pet.state;
  item.dataset.genus = pet.genus || "special";
  const body = el("button", "body");
  body.type = "button";
  body.title = t(language, "Fundorte auf der Karte zeigen");
  body.addEventListener("click", () => { void api.openPetMap(pet.id); });
  const head = el("div", "line");
  const name = el("span", "name", pet.name);
  name.title = pet.name + " · " + pet.genusName;
  head.append(name);
  // Most pets further away are incomplete: there the name needs the room.
  if (!far || pet.state !== "partial") {
    const tag = el("span", "tag", t(language, tags[pet.state]));
    tag.dataset.state = pet.state;
    head.append(tag);
  }
  head.append(levelPips(pet));
  const bar = el("div", "bar");
  const fill = el("i");
  fill.style.width = Math.round(pet.progress * 100) + "%";
  bar.append(fill);
  const detail = el("div", "detail");
  if (!pet.known) detail.textContent = pet.genusName + " · " + t(language, "Fortschritt noch nicht bekannt");
  else if (pet.state === "complete") detail.textContent = pet.genusName + " · " + t(language, "Stufe {level} · Maximum erreicht", { level: pet.level });
  else {
    detail.append(el("b", "", pet.souls + "/" + pet.need), " · " + t(language, "noch {next} bis Stufe {level} · {max} bis Max.", { next: pet.toNext, level: pet.level + 1, max: pet.toMax }));
  }
  body.append(head, bar, detail);
  if (far) {
    body.append(el("div", "detail", [pet.monster, pet.zone].filter(Boolean).join(" · ")));
  } else if (pet.monsters.length) {
    body.append(el("div", "detail", pet.monsters.map((m) => m.name + (m.count > 1 ? " ×" + m.count : "")).join(", ")));
  }
  const side = el("div", "side");
  if (!far) {
    const star = el("button", "star", pet.favourite ? "★" : "☆");
    star.type = "button";
    star.setAttribute("aria-pressed", String(pet.favourite));
    star.setAttribute("aria-label", t(language, pet.favourite ? "Favorit lösen" : "Als Favorit anheften"));
    star.title = star.getAttribute("aria-label");
    star.addEventListener("click", () => { void api.setPetFavourite(pet.id, !pet.favourite); });
    side.append(star);
  }
  if (far ? pet.distance !== null : pet.near) {
    const estimated = far || view.position === "estimated";
    side.append(el("span", "distance" + (estimated ? " estimated" : ""), pet.distance === null ? "—" : (estimated ? "≈ " : "") + (far && pet.distance >= 1000 ? distance(pet.distance) : pet.distance + " m")));
    if (pet.direction) {
      const way = el("span", "way");
      const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      arrow.setAttribute("viewBox", "0 0 12 12");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M6 1 10 11 6 8.500 2 11Z");
      path.setAttribute("transform", "rotate(" + pet.degrees + " 6 6)");
      arrow.append(path);
      way.append(arrow, t(language, pet.direction));
      side.append(way);
    }
  }
  item.append(petPortrait(pet), body, side);
  return item;
}

// Only rows whose content changed are drawn anew.
const drawn = new WeakMap();
function update(target, pets, far) {
  const before = new Map([...target.children].map((node) => [node.dataset.pet, node]));
  pets.forEach((pet, index) => {
    const content = JSON.stringify([pet, language, view.position]);
    let node = before.get(String(pet.id));
    if (!node || drawn.get(node) !== content) {
      const next = row(pet, far);
      drawn.set(next, content);
      node?.replaceWith(next);
      node = next;
    }
    before.delete(String(pet.id));
    if (target.children[index] !== node) target.insertBefore(node, target.children[index] || null);
  });
  for (const node of before.values()) node.remove();
}

function render() {
  if (!view) return;
  document.getElementById("radar-dot").dataset.status = view.status;
  const place = [view.map, view.character].filter(Boolean).join(" · ");
  document.getElementById("radar-place").textContent = place;
  document.getElementById("radar-place").title = place;
  document.getElementById("radar-status").textContent = statusText();
  const top = scroll.scrollTop;
  const focus = document.activeElement?.closest("li")?.dataset.pet;
  const focusStar = document.activeElement?.classList.contains("star");
  const more = view.area;
  update(list, view.rows, false);
  update(area.list, more.rows, true);
  if (focus) scroll.querySelector('li[data-pet="' + focus + '"] ' + (focusStar ? ".star" : ".body"))?.focus({ preventScroll: true });
  area.head.hidden = more.count === 0;
  area.head.setAttribute("aria-expanded", String(more.rows.length > 0));
  area.head.textContent = (more.rows.length ? "▾ " : "▸ ") + t(language, "Weitere Pets in diesem Gebiet ({count})", { count: more.count });
  area.more.hidden = !more.rows.length || more.count <= more.rows.length;
  area.more.textContent = t(language, "und {count} weiter entfernte", { count: more.count - more.rows.length });
  scroll.scrollTop = top;
  list.hidden = view.rows.length === 0;
}

function applySettings(value) {
  settings = value;
  document.documentElement.style.setProperty("--scale", String(value.fontScale / 100));
  document.documentElement.style.setProperty("--row", value.rowHeight + "px");
  document.body.classList.toggle("fixed", value.locked);
  document.body.classList.toggle("through", value.clickThrough);
  lock.setAttribute("aria-pressed", String(value.locked));
}

function applyLanguage(value) {
  language = normalizeLanguage(value);
  applyStaticTranslations(document, language);
  render();
}

lock.addEventListener("click", () => { void api.savePetSettings({ locked: !settings.locked }); });
document.getElementById("radar-close").addEventListener("click", () => { void api.savePetSettings({ enabled: false }); });
area.head.addEventListener("click", () => { void api.savePetSettings({ showArea: !settings.showArea }); });
// New data between press and release would replace the row and swallow the click.
let pressed = false;
let waiting = false;
document.addEventListener("pointerdown", () => { pressed = true; }, true);
for (const name of ["pointerup", "pointercancel"]) document.addEventListener(name, () => { pressed = false; if (waiting) setTimeout(() => { waiting = false; render(); }); }, true);
api.onPetView((value) => { view = value; if (pressed) waiting = true; else render(); });
api.onPetSettings(applySettings);
api.onLanguageChanged(applyLanguage);
// Three rising notes, unlike the event sounds.
let audio = null;
function chime(volume) {
  if (!(volume > 0)) return;
  audio ??= new AudioContext();
  const start = audio.currentTime + 0.02;
  [784, 988, 1319].forEach((frequency, index) => {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const at = start + index * 0.13;
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume / 100 * 0.35), at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.4);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.45);
  });
}
function noticeText(notice) {
  if (notice.kind === "near") {
    const where = notice.distance === null ? "" : " · " + (notice.estimated ? "≈ " : "") + notice.distance + " m" + (notice.direction ? " " + t(language, notice.direction) : "");
    return t(language, "{name} ist in der Nähe: {monster}", { name: notice.name, monster: notice.monster }) + where;
  }
  return t(language, notice.level === 1 ? "{name} freigeschaltet" : notice.complete ? "{name} hat die höchste Stufe erreicht" : "{name} ist jetzt Stufe {level}", { name: notice.name, level: notice.level });
}
api.onPetNotice((notice) => {
  const box = document.getElementById("radar-notice");
  box.textContent = noticeText(notice);
  box.dataset.kind = notice.kind || "level";
  box.hidden = false;
  if (notice.kind === "near") chime(notice.volume);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { box.hidden = true; }, notice.kind === "near" ? 10_000 : 6_000);
});
const initial = await api.loadPetRadar();
if (initial) {
  applySettings(initial.settings);
  view = initial.view;
  applyLanguage(initial.language);
}

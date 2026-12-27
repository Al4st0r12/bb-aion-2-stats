import { localeTag, t } from "./i18n.mjs";
import { levelPips, petPortrait } from "./pet-emblem.mjs";

const PAGE = 60;
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/** The "Pet-Sammlung" tab and the radar switches of the main window. */
export function createPetCollection({ api, getLanguage, showToast }) {
  const byId = (id) => document.getElementById(id);
  const tr = (text, values) => t(getLanguage(), text, values);
  const number = (value) => new Intl.NumberFormat(localeTag(getLanguage())).format(value);
  const ui = {
    toggles: [byId("pet-radar-dashboard-button"), byId("pet-radar-button")], status: byId("pet-status"), summary: byId("pet-summary"),
    session: byId("pet-session"), list: byId("pet-list"), count: byId("pet-count"), more: byId("pet-more"), empty: byId("pet-list-empty"),
    search: byId("pet-search"), genus: byId("pet-genus"), level: byId("pet-level"), region: byId("pet-region"), sort: byId("pet-order"), source: byId("pet-source"),
    worth: byId("pet-worth"), worthMap: byId("pet-worth-map"), worthList: byId("pet-worth-list")
  };
  const numeric = { opacity: ["pet-opacity", 100, " %"], fontScale: ["pet-font", 1, " %"], rowHeight: ["pet-row", 1, " px"], width: ["pet-width", 1, " px"], height: ["pet-height", 1, " px"] };
  const checks = { locked: "pet-locked", clickThrough: "pet-click-through", onlyInGame: "pet-only-game", hideComplete: "pet-hide-complete", notifyLevelUps: "pet-notify", showArea: "pet-show-area", pictures: "pet-pictures", nearAlert: "pet-near-alert" };
  let settings = null;
  let data = null;
  let visible = false;
  let loading = false;
  let again = false;
  let shown = PAGE;
  let openId = null;
  // The region chosen by hand; until then the one you were in last.
  let worthMap = null;

  function applySettings(value) {
    if (!value) return;
    settings = value;
    for (const button of ui.toggles) {
      button.setAttribute("aria-pressed", String(value.enabled));
      button.querySelector("span").textContent = value.enabled ? "Pet-Radar ausschalten" : "Pet-Radar einschalten";
      button.disabled = false;
    }
    for (const [key, [id, factor, unit]] of Object.entries(numeric)) {
      const input = byId(id);
      if (document.activeElement !== input) input.value = String(Math.round(value[key] * factor));
      byId(id + "-value").textContent = Math.round(value[key] * factor) + unit;
    }
    for (const [key, id] of Object.entries(checks)) byId(id).checked = value[key];
    byId("pet-radar-sort").value = value.sort;
  }
  const save = async (change) => {
    try { applySettings(await api.savePetSettings(change)); }
    catch { showToast(tr("Die Einstellung konnte nicht gespeichert werden.")); applySettings(settings); }
  };

  function renderStatus() {
    const date = (at) => new Intl.DateTimeFormat(localeTag(getLanguage()), { dateStyle: "medium", timeStyle: "short" }).format(new Date(at));
    const c = data.collection;
    let text = "Noch keine Pet-Daten. Starte das DPS-Meter und logge dich ein oder wechsle das Gebiet: Das Spiel schickt dann deine ganze Pet-Liste.";
    let values = {};
    let state = "waiting";
    if (c) {
      state = data.radar && data.status === "live" ? "live" : "saved";
      text = state === "live" ? "Live · abgeglichen am {date} · Server {server} · {names}" : "Gespeicherter Stand vom {date} · Server {server} · {names}";
      values = { date: date(c.syncedAt), server: c.server, names: c.characters.join(", ") };
    }
    ui.status.dataset.state = state;
    ui.status.textContent = tr(text, values);
    ui.status.dataset.noTranslate = "true";
  }

  function tile(label, value, note) {
    const node = el("div", "pet-tile");
    node.append(el("span", "", tr(label)), el("strong", "", value), el("small", "", note));
    return node;
  }

  function renderSummary() {
    const s = data.summary;
    ui.summary.hidden = !s;
    if (s) {
      const percent = Math.floor(s.soulsDone / s.soulsTotal * 100);
      const bar = el("div", "pet-bar");
      const fill = el("i");
      fill.style.width = percent + "%";
      bar.append(fill);
      ui.summary.replaceChildren(
        tile("Freigeschaltet", number(s.unlocked) + " / " + number(s.total), tr("{count} fehlen noch", { count: number(s.total - s.unlocked) })),
        tile("Vollständig entwickelt", number(s.complete) + " / " + number(s.total), tr("Stufe 3 erreicht")),
        tile("Seelen", percent + " %", tr("{done} von {total}", { done: number(s.soulsDone), total: number(s.soulsTotal) })), bar);
    }
    const session = data.session;
    const minutes = Math.round(session.activeMs / 60_000);
    const parts = session.souls || session.levelUps || session.unlocked ? [
      tr("{count} Seelen", { count: number(session.souls) }),
      session.perHour === null ? null : tr("{count} pro Stunde", { count: number(session.perHour) }),
      tr("{count} Min. aktiv", { count: number(minutes) }),
      tr("{count} Stufenaufstiege", { count: number(session.levelUps) }), tr("{count} neu freigeschaltet", { count: number(session.unlocked) })
    ] : [tr("Noch keine Seelen in dieser Session.")];
    ui.session.querySelector("p").textContent = parts.filter(Boolean).join(" · ");
    ui.session.querySelector("small").textContent = session.top.map((p) => p.name + " +" + p.count).join(", ");
  }

  function renderWorth() {
    const maps = data.worth;
    ui.worth.hidden = !maps.length;
    if (!maps.length) return;
    const map = maps.find((m) => m.id === worthMap) || maps.find((m) => m.id === data.here) || maps[0];
    byId("pet-worth-title").textContent = tr("Was lohnt sich jetzt?");
    ui.worth.querySelector("label span").textContent = tr("Gebiet");
    ui.worth.querySelector("p").textContent = tr("Am schnellsten fertig: wenige fehlende Seelen, viele Spawns.");
    if (document.activeElement !== ui.worthMap) {
      ui.worthMap.replaceChildren(...maps.map((m) => { const o = el("option", "", m.name + " (" + number(m.open) + ")"); o.value = m.id; return o; }));
      ui.worthMap.value = String(map.id);
    }
    const focus = [...ui.worthList.children].findIndex((node) => node.contains(document.activeElement));
    ui.worthList.replaceChildren(...map.pets.map((pet) => {
      const item = el("li");
      const button = el("button");
      button.type = "button";
      const copy = el("span");
      copy.append(el("strong", "", (pet.favourite ? "★ " : "") + pet.name), el("small", "", [pet.monster, tr("Level {level}", { level: pet.monsterLevel }), pet.zone].filter(Boolean).join(" · ")));
      const facts = el("span", "pet-worth-facts");
      facts.append(el("b", "", tr(pet.toMax === 1 ? "noch {count} Seele" : "noch {count} Seelen", { count: number(pet.toMax) })), el("small", "", tr("{count} Spawns", { count: number(pet.spawns) })));
      button.append(petPortrait(pet), copy, facts);
      button.addEventListener("click", () => {
        for (const filter of [ui.genus, ui.level, ui.region]) filter.value = "";
        ui.search.value = pet.name;
        openId = pet.id;
        shown = PAGE;
        renderList();
        ui.list.querySelector('[aria-expanded="true"]')?.scrollIntoView({ block: "center" });
      });
      item.append(button);
      return item;
    }));
    if (focus >= 0) ui.worthList.children[focus]?.firstChild.focus({ preventScroll: true });
  }

  function fillFilters() {
    const options = (select, first, entries) => {
      const value = select.value;
      select.replaceChildren(...[["", tr(first)], ...entries].map(([id, name]) => { const o = el("option", "", name); o.value = id; return o; }));
      select.value = [...select.options].some((o) => o.value === value) ? value : "";
    };
    options(ui.genus, "Alle Familien", data.genus.map((g) => [g.id, g.name]));
    options(ui.region, "Alle Gebiete", [...new Set(data.pets.flatMap((p) => p.regions))].sort((a, b) => a.localeCompare(b, localeTag(getLanguage()))).map((r) => [r, r]));
  }

  function filtered() {
    const query = ui.search.value.trim().toLocaleLowerCase();
    const level = ui.level.value;
    const pets = data.pets.filter((p) => (!query || (p.name + " " + p.drops.map((d) => d.name).join(" ")).toLocaleLowerCase().includes(query))
      && (!ui.genus.value || p.genus === ui.genus.value) && (!ui.region.value || p.regions.includes(ui.region.value))
      && (!level || (level === "goal" ? p.goal > 0 : level === "favourite" ? p.favourite : level === "open" ? p.known && p.state !== "complete" : p.known && p.level === Number(level))));
    const name = (a, b) => a.name.localeCompare(b.name, localeTag(getLanguage()));
    const missing = (p) => p.toMax ?? 1e6;
    const orders = { name, progress: (a, b) => b.total - a.total || name(a, b), missing: (a, b) => (missing(a) || 1e5) - (missing(b) || 1e5) || name(a, b), genus: (a, b) => a.genusName.localeCompare(b.genusName) || name(a, b) };
    return pets.sort((a, b) => b.favourite - a.favourite || orders[ui.sort.value](a, b));
  }

  function progressText(pet) {
    if (!pet.known) return tr("Fortschritt noch nicht bekannt");
    if (pet.special) return pet.state === "complete" ? tr("Im Besitz") : tr("Nicht vorhanden · braucht keine Seelen");
    if (pet.state === "complete") return tr("Maximum erreicht");
    return tr("{souls}/{need} Seelen · noch {next} bis Stufe {level} · {max} bis Max.", { souls: pet.souls, need: pet.need, next: pet.toNext, level: pet.level + 1, max: pet.toMax });
  }

  function goalText(pet) {
    if (!pet.goal) return "";
    if (pet.known && pet.level >= pet.goal) return tr("Ziel Stufe {level} erreicht", { level: pet.goal });
    const costs = [5, 25, 75];
    const left = pet.known ? costs.slice(pet.level, pet.goal).reduce((sum, n) => sum + n, 0) - pet.souls : null;
    return left === null ? tr("Ziel: Stufe {level}", { level: pet.goal }) : tr("Ziel: Stufe {level} · noch {count} Seelen", { level: pet.goal, count: left });
  }

  function details(pet) {
    const box = el("div", "pet-details");
    if (!pet.special) {
      const label = el("label", "", tr("Farmziel"));
      const select = el("select");
      for (const [value, text] of [[0, "Kein Ziel"], [1, "Freischalten"], [2, "Stufe 2"], [3, "Stufe 3 (Maximum)"]]) {
        const option = el("option", "", tr(text));
        option.value = value;
        select.append(option);
      }
      select.value = String(pet.goal);
      select.disabled = !data.collection;
      select.addEventListener("change", () => { void api.setPetGoal(pet.id, Number(select.value)); });
      label.append(select);
      box.append(label);
    }
    box.append(el("h5", "", tr("Fundorte")));
    if (pet.drops.length) {
      const list = el("ul");
      for (const drop of pet.drops) {
        const place = [drop.map, drop.zones.join(", ")].filter((x, i, all) => x && all.indexOf(x) === i).join(" – ");
        list.append(el("li", "", drop.name + " · " + tr("Level {level}", { level: drop.level }) + " · " + place
          + (drop.chance ? " · " + tr("Chance {chance}", { chance: drop.chance }) : "") + (drop.spawns ? " · " + tr("{count} Spawns", { count: drop.spawns }) : "")));
      }
      box.append(list);
    } else box.append(el("p", "", tr(pet.special ? "Besonderes Pet. Zur Herkunft liegen keine gesicherten Daten vor." : pet.chests.length ? "Fällt bei keinem Monster. Seelen nur aus Pet-Seelen-Truhen." : "Zur Herkunft liegen keine gesicherten Daten vor.")));
    if (pet.chests.length) box.append(el("p", "", tr("Truhe: {name}", { name: pet.chests.join(", ") })));
    return box;
  }

  function card(pet) {
    const item = el("li", "pet-card");
    item.dataset.genus = pet.genus || "special";
    item.dataset.state = pet.state;
    const head = el("div", "pet-card-head");
    const button = el("button", "pet-card-main");
    button.type = "button";
    button.setAttribute("aria-expanded", String(openId === pet.id));
    const copy = el("span", "pet-card-copy");
    const title = el("span", "pet-card-title");
    title.append(el("strong", "", pet.name), levelPips(pet));
    const bar = el("span", "pet-bar");
    const fill = el("i");
    fill.style.width = Math.round(pet.progress * 100) + "%";
    bar.append(fill);
    copy.append(title, el("small", "", pet.genusName + (pet.known && !pet.special ? " · " + (pet.level ? tr("Stufe {level}", { level: pet.level }) : tr("Noch nicht freigeschaltet")) : "")), bar, el("small", "", progressText(pet)));
    if (pet.goal) copy.append(el("small", "pet-goal", goalText(pet)));
    button.append(petPortrait(pet), copy);
    button.addEventListener("click", () => { openId = openId === pet.id ? null : pet.id; renderList(); });
    const star = el("button", "pet-star", pet.favourite ? "★" : "☆");
    star.type = "button";
    star.disabled = !data.collection;
    star.setAttribute("aria-pressed", String(pet.favourite));
    star.title = tr(pet.favourite ? "Favorit lösen" : "Als Favorit anheften");
    star.setAttribute("aria-label", star.title + ": " + pet.name);
    star.addEventListener("click", () => { void api.setPetFavourite(pet.id, !pet.favourite); });
    head.append(button, star);
    item.append(head);
    if (openId === pet.id) item.append(details(pet));
    return item;
  }

  function renderList() {
    const pets = filtered();
    const focus = ui.list.contains(document.activeElement) ? [...ui.list.querySelectorAll("button,select")].indexOf(document.activeElement) : -1;
    ui.list.replaceChildren(...pets.slice(0, shown).map(card));
    if (focus >= 0) ui.list.querySelectorAll("button,select")[focus]?.focus({ preventScroll: true });
    ui.count.textContent = tr("{shown} von {total} Pets", { shown: number(pets.length), total: number(data.pets.length) });
    ui.more.hidden = pets.length <= shown;
    ui.empty.hidden = pets.length > 0;
  }

  async function refresh() {
    if (!visible || document.hidden) return;
    if (loading) { again = true; return; }
    loading = true;
    try {
      const next = await api.loadPetCollection();
      if (!next) { ui.status.textContent = "Die Pet-Sammlung ist nicht verfügbar."; return; }
      data = next;
      fillFilters();
      renderStatus();
      renderSummary();
      renderWorth();
      renderList();
      ui.source.textContent = tr("Katalog: {name}, {license}, Stand {date}. Spieldaten © NCSOFT.", { name: next.source.name, license: next.source.license, date: next.source.date });
    } finally {
      loading = false;
      if (again) { again = false; void refresh(); }
    }
  }

  for (const button of ui.toggles) button.addEventListener("click", () => {
    if (!settings) return;
    for (const b of ui.toggles) b.disabled = true;
    void save({ enabled: !settings.enabled });
  });
  for (const [key, [id, factor, unit]] of Object.entries(numeric)) {
    byId(id).addEventListener("input", (event) => { byId(id + "-value").textContent = event.target.value + unit; });
    byId(id).addEventListener("change", (event) => { void save({ [key]: Number(event.target.value) / factor }); });
  }
  for (const [key, id] of Object.entries(checks)) byId(id).addEventListener("change", (event) => { void save({ [key]: event.target.checked }); });
  byId("pet-radar-sort").addEventListener("change", (event) => { void save({ sort: event.target.value }); });
  for (const input of [ui.search, ui.genus, ui.level, ui.region, ui.sort]) input.addEventListener("input", () => { shown = PAGE; if (data) renderList(); });
  ui.worthMap.addEventListener("change", () => { worthMap = Number(ui.worthMap.value); renderWorth(); });
  ui.more.addEventListener("click", () => { shown += PAGE; renderList(); });
  byId("pet-session-reset").addEventListener("click", () => { void api.resetPetSession(); });
  document.addEventListener("visibilitychange", () => { void refresh(); });
  api.onPetSettings((value) => { const was = settings?.enabled; applySettings(value); if (was !== value.enabled) void refresh(); });
  api.onPetChanged(() => { void refresh(); });
  api.onPetNotice((notice) => {
    showToast(tr(notice.level === 1 ? "{name} freigeschaltet" : notice.complete ? "{name} hat die höchste Stufe erreicht" : "{name} ist jetzt Stufe {level}", { name: notice.name, level: notice.level }));
  });

  return {
    applySettings,
    setVisible(value) { visible = value; if (value) void refresh(); },
    languageChanged() { applySettings(settings); if (data) void refresh(); }
  };
}

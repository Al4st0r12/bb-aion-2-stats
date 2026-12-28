const numberFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
const classNames = new Map([
  ["검성", "Gladiator"], ["수호성", "Templer"], ["궁성", "Jäger"], ["살성", "Assassine"],
  ["마도성", "Zauberer"], ["정령성", "Elementarmagier"], ["치유성", "Kleriker"], ["호법성", "Kantor"], ["권성", "Faustkämpfer"]
]);
const classIcons = new Map([
  ["검성", "gladiator"], ["Gladiator", "gladiator"], ["수호성", "templar"], ["Templar", "templar"],
  ["궁성", "ranger"], ["Ranger", "ranger"], ["살성", "assassin"], ["Assassin", "assassin"],
  ["마도성", "sorcerer"], ["Sorcerer", "sorcerer"], ["정령성", "elementalist"], ["Spiritmaster", "elementalist"],
  ["Elementalist", "elementalist"], ["치유성", "cleric"], ["Cleric", "cleric"], ["호법성", "chanter"],
  ["Chanter", "chanter"], ["권성", "brawler"], ["Brawler", "brawler"], ["Fighter", "brawler"]
]);
const metricLabels = new Map([
  ["dps", "DPS / SEK."], ["totalDamage", "GESAMTSCHADEN"], ["damageReceived", "ERLITTENER SCHADEN"],
  ["hps", "HEILUNG / SEK."], ["totalHeal", "GESAMTHEILUNG"], ["stagger", "TAUMELN"]
]);
const metricShortLabels = new Map([
  ["dps", "DPS"], ["totalDamage", "DMG"], ["damageReceived", "TAKEN"],
  ["hps", "HPS"], ["totalHeal", "HEAL"], ["stagger", "STAG"]
]);
const colorProperties = new Map([
  ["accent", "--accent"], ["accentSoft", "--accent-soft"], ["border", "--border"],
  ["panelGlow", "--panel-glow"], ["cardBase", "--card-base"], ["metricDps", "--metric-dps"],
  ["metricTotalDamage", "--metric-total-damage"], ["metricDamageReceived", "--metric-damage-received"],
  ["metricHps", "--metric-hps"], ["gold", "--gold"], ["cyan", "--cyan"]
]);
let lastSnapshot = null;
let lastSnapshotAt = 0;
let lastAppearanceRevision = -1;
let busy = false;

function formatTime(milliseconds) {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0
    ? String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
    : String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

function formatCompact(value, round = true) {
  const number = Math.max(0, Number(value) || 0);
  if (number >= 1_000_000) return (number / 1_000_000).toFixed(round && number >= 10_000_000 ? 0 : 1).replace(".", ",") + "M";
  if (round && number >= 10_000) return Math.round(number / 1000) + "K";
  if (number >= 1000) return (number / 1000).toFixed(round ? 1 : 2).replace(".", ",") + "K";
  if (!round && number % 1) return number.toFixed(1).replace(".", ",");
  return numberFormat.format(Math.round(number));
}

function metricValue(row, metric) {
  if (metric === "totalDamage") return Number(row.amount) || 0;
  if (metric === "damageReceived") return Number(row.damageReceived) || 0;
  if (metric === "hps") return Number(row.hps) || 0;
  if (metric === "totalHeal") return Number(row.healAmount) || 0;
  if (metric === "stagger") return Number(row.stagger) || 0;
  return Number(row.dps) || 0;
}

function showMessage(message) {
  const element = document.getElementById("dps-message");
  element.textContent = message;
  element.hidden = !message;
}

function renderRows(snapshot) {
  const container = document.getElementById("dps-rows");
  container.replaceChildren();
  const rows = Array.isArray(snapshot?.rows) ? snapshot.rows : [];
  document.getElementById("dps-empty").hidden = rows.length > 0;
  if (!rows.length) return;
  const metric = snapshot.metric || "dps";
  const maxValue = Math.max(1, ...rows.map(function(row) { return metricValue(row, metric); }));
  const statMode = snapshot.partyStat || "combatPower";
  for (const [index, row] of rows.entries()) {
    const item = document.createElement("div");
    item.className = "dps-row" + (row.isLocalPlayer ? " local" : "");
    item.title = `${row.name} · ${classNames.get(row.job) || row.job || "Spieler"}`;
    const value = metricValue(row, metric);
    const bar = document.createElement("div");
    bar.className = "row-bar";
    bar.style.width = Math.max(0, Math.min(100, value / maxValue * 100)) + "%";
    const rank = document.createElement("span");
    rank.className = "row-rank";
    rank.textContent = String(index + 1);
    const icon = document.createElement("img");
    icon.className = "row-icon";
    icon.alt = "";
    icon.loading = "lazy";
    const iconName = classIcons.get(row.job);
    if (iconName) icon.src = `/assets/aion2/class_icon_${iconName}.png`;
    else icon.hidden = true;
    const main = document.createElement("span");
    main.className = "row-main";
    const name = document.createElement("strong");
    name.className = "row-name";
    name.textContent = row.name;
    const meta = document.createElement("small");
    meta.className = "row-meta";
    const details = [classNames.get(row.job) || row.job || "Spieler"];
    if (statMode === "combatPower" || statMode === "both") {
      if (Number(row.combatPower) > 0) details.push("KK " + formatCompact(row.combatPower));
    }
    if (statMode === "gearScore" || statMode === "both") {
      if (Number(row.gearScore) > 0) details.push("IL " + formatCompact(row.gearScore));
    }
    if (row.isOthers) details.unshift("Weitere");
    for (const extra of Array.isArray(snapshot.extras) ? snapshot.extras.slice(0, 3) : []) {
      const extraValue = metricValue(row, extra);
      if (extraValue > 0 && metricShortLabels.has(extra)) details.push(metricShortLabels.get(extra) + " " + formatCompact(extraValue, snapshot.roundDps !== false) + (extra === "dps" || extra === "hps" ? (snapshot.showDpsSuffix === false ? "" : "/s") : ""));
    }
    if (snapshot.showDeaths === true && Number(row.deaths) > 0) details.push("Tode " + numberFormat.format(Number(row.deaths)));
    meta.textContent = details.filter(Boolean).join(" · ");
    main.append(name, meta);
    const valueBox = document.createElement("span");
    valueBox.className = "row-value";
    const mainValue = document.createElement("strong");
    mainValue.textContent = formatCompact(value, snapshot.roundDps !== false) + ((metric === "dps" || metric === "hps") && snapshot.showDpsSuffix !== false ? "/s" : "");
    const share = document.createElement("small");
    share.textContent = (Number(row.share) || 0).toFixed(1).replace(".", ",") + "%";
    valueBox.append(mainValue, share);
    item.append(bar, rank, icon, main, valueBox);
    container.append(item);
  }
}

function renderExtras(snapshot){
  const od=snapshot?.od, rage=snapshot?.rage;
  const badge=document.getElementById("dps-od");
  badge.hidden=!od;
  badge.style.opacity=od?.remembered?".55":"1";
  badge.querySelector("b").textContent=od?.basic??"";
  badge.querySelector("span").textContent=od?.charged?"(+"+od.charged+")":"";
  const panel=document.getElementById("dps-rage");
  panel.hidden=!rage;
  const clock=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
  const values=rage?[clock(rage.left),rage.kill==null?"…":clock(rage.kill),
    rage.margin==null?"—":(rage.margin>=0?"+":"")+rage.margin+" s"]:[];
  panel.querySelectorAll("b").forEach((el,i)=>el.textContent=values[i]??"");
  panel.style.setProperty("--pace",rage?.margin==null?"var(--accent)":rage.margin<0?"#ff8493":rage.margin<15?"#ffdd85":"#86efb1");
}

function render(snapshot, connected) {
  const title = document.getElementById("dps-target");
  const targetName = String(snapshot?.targetName || "").trim();
  const card = document.getElementById("dps-card");
  title.textContent = targetName || (connected ? "Warte auf Kampf" : "Warte auf DPS-Meter");
  document.title = "BB-AION 2 Stats · " + (targetName || "DPS · OBS");
  updateFightTime();
  document.getElementById("dps-status").textContent = connected
    ? targetName ? (snapshot.targetIsBoss ? "BOSS-KAMPF" : "KAMPF AKTIV") : "METER BEREIT"
    : "WARTET AUF VERBINDUNG";
  const totalDamage = Number(snapshot?.targetTotalDamage) > 0
    ? Number(snapshot.targetTotalDamage)
    : Array.isArray(snapshot?.rows) ? snapshot.rows.reduce(function(sum, row) { return sum + (Number(row.amount) || 0); }, 0) : 0;
  document.getElementById("dps-total").textContent = "GESAMTSCHADEN · " + (totalDamage > 0 ? formatCompact(totalDamage) : "—");
  const maxHp = Number(snapshot?.targetMaxHp) || 0;
  const currentHp = Number(snapshot?.targetCurrentHp);
  const dealt = Number(snapshot?.targetTotalDamage) || 0;
  const remaining = currentHp >= 0 ? currentHp : Math.max(0, maxHp - dealt);
  const hpPercent = maxHp > 0 ? Math.max(0, Math.min(100, remaining / maxHp * 100)) : 0;
  const bossTrack = document.querySelector(".boss-track");
  bossTrack.hidden = maxHp <= 0;
  if (maxHp > 0) {
    document.getElementById("dps-boss-hp").style.width = hpPercent + "%";
    document.getElementById("dps-boss-hp-label").textContent = formatCompact(remaining) + " / " + formatCompact(maxHp) + " · " + hpPercent.toFixed(0) + "%";
  }
  renderExtras(snapshot);
  const stagger = snapshot?.showBossStagger===true && Number.isFinite(snapshot.targetStaggerPct) ? snapshot.targetStaggerPct : -1;
  const staggerRow = document.getElementById("dps-stagger-row");
  staggerRow.hidden = !(stagger >= 0);
  if (stagger < 0) {
    document.getElementById("dps-stagger-fill").style.width="";
    document.getElementById("dps-stagger-label").textContent="";
  } else {
    document.getElementById("dps-stagger-fill").style.width = Math.min(100, stagger) + "%";
    document.getElementById("dps-stagger-label").textContent = stagger.toFixed(0) + "%";
  }
  const metric = snapshot?.metric || "dps";
  card.className = "dps-card metric-" + metric + (card.classList.contains("has-image") ? " has-image" : "") + (snapshot?.showRank === false ? " no-rank" : "") + (snapshot?.statColours === false ? " no-stat-colours" : "") + (snapshot?.namesBold === false ? " plain-names" : "") + (snapshot?.dpsBold === false ? " plain-values" : "");
  document.getElementById("metric-heading").textContent = metricLabels.get(metric) || metricLabels.get("dps");
  const totalDps = Number(snapshot?.totalDps) || 0;
  document.getElementById("dps-footer-left").textContent = snapshot?.showTotalDps !== false && totalDps > 0
    ? "GRUPPEN-DPS · " + formatCompact(totalDps, snapshot.roundDps !== false) + (snapshot.showDpsSuffix === false ? "" : "/s")
    : "LOKALE OBS-QUELLE";
  renderRows(snapshot);
  document.getElementById("dps-updated").textContent = connected ? "LIVE · LOKAL" : "KEINE LIVE-DATEN";
}

function applyAppearance(appearance) {
  if (!appearance || typeof appearance !== "object") return;
  const card = document.getElementById("dps-card");
  const allowedThemes = new Set(["abyss", "shugo", "dimension", "frost", "emerald", "crimson", "nebula", "terminal", "chronicle", "forge", "sakura", "clear", "voltfox", "lantern", "reef"]);
  card.dataset.bbTheme = allowedThemes.has(appearance.bbTheme) ? appearance.bbTheme : "abyss";
  for (const [key, property] of colorProperties) {
    const value = appearance.colors?.[key];
    if (typeof value === "string" && (/^#[\da-f]{3,8}$/i.test(value) || /^rgba?\([\d.,\s]+\)$/i.test(value))) {
      document.documentElement.style.setProperty(property, value);
    }
  }
  const fonts = new Set(["Inter", "Segoe UI", "Arial", "Pretendard"]);
  const font = fonts.has(appearance.font) ? appearance.font : "Segoe UI";
  card.style.setProperty("--tracker-font", `"${font}", "Segoe UI", Arial, sans-serif`);
  const fill = document.querySelector(".dps-image-fill");
  const art = document.querySelector(".dps-image-art");
  const image = appearance.image;
  if (image && typeof image.dataUrl === "string" && image.dataUrl.startsWith("data:image/webp;base64,")) {
    if (art.src !== image.dataUrl) art.src = image.dataUrl;
    if (fill.src !== image.dataUrl) fill.src = image.dataUrl;
    art.hidden = false;
    fill.hidden = false;
    art.style.objectFit = image.fit === "cover" ? "cover" : "contain";
    art.style.transform = typeof image.transform === "string" ? image.transform : "translate3d(0%, 0%, 0) scale(1) rotate(0deg)";
    art.style.opacity = String(Math.max(.15, Math.min(1, Number(image.opacity) || .74)));
    fill.style.opacity = art.style.opacity;
    card.classList.add("has-image");
  } else {
    art.hidden = true;
    fill.hidden = true;
    art.removeAttribute("src");
    fill.removeAttribute("src");
    card.classList.remove("has-image");
  }
}

async function loadAppearance(revision) {
  try {
    const response = await fetch("/api/dps-appearance", { cache: "no-store" });
    if (!response.ok) return;
    const appearance = await response.json();
    applyAppearance(appearance);
    lastAppearanceRevision = Number(revision) || 0;
  } catch {}
}

function updateFightTime() {
  const connected = lastSnapshot && Date.now() - lastSnapshotAt <= 7_000;
  const baseTime = Number(lastSnapshot?.battleTimeMs) || 0;
  document.getElementById("dps-time").textContent = formatTime(baseTime + (connected ? Date.now() - lastSnapshotAt : 0));
}

async function loadState() {
  if (busy) return;
  busy = true;
  try {
    const response = await fetch("/api/dps-state", { cache: "no-store" });
    if (response.status === 503) throw new Error("OBS-Quelle in BB-AION 2 Stats ausschalten.");
    if (!response.ok) throw new Error("DPS-Daten konnten nicht geladen werden.");
    const state = await response.json();
    if (!state.enabled) {
      lastSnapshot = null;
      showMessage("DPS-Meter in den OBS-Einstellungen von BB-AION ausgeschaltet.");
      render(null, false);
      return;
    }
    showMessage("");
    if (Number(state.appearanceRevision) !== lastAppearanceRevision) void loadAppearance(state.appearanceRevision);
    if (state.connected && state.snapshot) {
      lastSnapshot = state.snapshot;
      lastSnapshotAt = Number(state.updatedAt) || Date.now();
      render(lastSnapshot, true);
    } else {
      lastSnapshot = null;
      render(null, false);
    }
  } catch (error) {
    lastSnapshot = null;
    render(null, false);
    showMessage(error instanceof Error ? error.message : "DPS-Daten sind gerade nicht erreichbar.");
  } finally {
    busy = false;
  }
}

void loadState();
setInterval(function() { void loadState(); }, 1_000);
setInterval(updateFightTime, 500);

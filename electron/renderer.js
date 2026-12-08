const api = window.bbAionStats;
const form = document.getElementById("profile-form");
const nameField = document.getElementById("profile-name");
const serverField = document.getElementById("profile-server");
const regionField = document.getElementById("profile-region");
const refreshField = document.getElementById("refresh-minutes");
const submitButton = form.querySelector("button[type=submit]");
const message = document.getElementById("profile-message");
const connection = document.getElementById("connection-status");
const profileState = document.getElementById("character-state");
const numberFormat = new Intl.NumberFormat("de-DE");
const timeFormat = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });
const historyDateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" });
const classIcons = {
  assassin: "class_icon_assassin.png", assassine: "class_icon_assassin.png",
  chanter: "class_icon_chanter.png", kantor: "class_icon_chanter.png",
  cleric: "class_icon_cleric.png", kleriker: "class_icon_cleric.png",
  elementalist: "class_icon_elementalist.png", elementarmagier: "class_icon_elementalist.png",
  gladiator: "class_icon_gladiator.png", ranger: "class_icon_ranger.png", jaeger: "class_icon_ranger.png",
  sorcerer: "class_icon_sorcerer.png", zauberer: "class_icon_sorcerer.png",
  templar: "class_icon_templar.png", templer: "class_icon_templar.png"
};
const equipmentSlotNames = {
  amulet: "Amulett", belt: "Gürtel", boots: "Stiefel", bracelet1: "Armband 1", bracelet2: "Armband 2",
  cape: "Umhang", earring1: "Ohrring 1", earring2: "Ohrring 2", gloves: "Handschuhe", helmet: "Helm",
  mainhand: "Hauptwaffe", necklace: "Halskette", pants: "Beine", ring1: "Ring 1", ring2: "Ring 2",
  rune1: "Rune 1", rune2: "Rune 2", shoulder: "Schulter", subhand: "Nebenhand", torso: "Brust"
};
let settings = null;
let activeProfileId = null;
let eventSchedule = null;
let lookupBusy = false;
let visibleProfileKey = "";
let audioContext = null;
let equipmentDetailRequestToken = 0;
let historyMetric = "combatPower";
const profileRefreshTimers = new Map();
const backgroundRefreshIds = new Set();

function selectedProfile() {
  return {
    name: nameField.value.trim(), server: serverField.value.trim(), region: regionField.value,
    refreshMinutes: Number(refreshField.value) || 5
  };
}

function activeEntry() {
  return settings?.profiles?.find(function(entry) { return entry.id === activeProfileId; }) || null;
}

function setNotice(text, tone) {
  message.textContent = text;
  message.dataset.tone = tone || "neutral";
}

function setConnection(text, state) {
  connection.querySelector("span").textContent = text;
  connection.dataset.state = state || "idle";
}

function setProfileState(text, state) {
  profileState.querySelector("span").textContent = text;
  profileState.dataset.state = state || "idle";
}

function clearStats() {
  visibleProfileKey = "";
  equipmentDetailRequestToken += 1;
  const equipmentDialog = document.getElementById("equipment-dialog");
  if (equipmentDialog.open) equipmentDialog.close();
  document.getElementById("character-name").textContent = "Noch kein Profil";
  document.getElementById("character-meta").textContent = "Charakterdaten eintragen";
  document.getElementById("combat-power").textContent = "—";
  document.getElementById("gear-score").textContent = "—";
  document.getElementById("server-region").textContent = "SERVER · —";
  document.getElementById("last-updated").textContent = "LETZTER ABRUF · —";
  const avatar = document.getElementById("profile-avatar");
  avatar.src = "../assets/brand/logo.png";
  avatar.alt = "BB-AION 2 Stats";
  renderEquipment(null);
  setProfileState("BEREIT", "idle");
}

function renderStats(stats, fetchedAt, cached) {
  if (!stats) return;
  const identity = [stats.region, stats.serverName, stats.name].join(":").toLocaleLowerCase();
  if (visibleProfileKey && visibleProfileKey !== identity) {
    equipmentDetailRequestToken += 1;
    const equipmentDialog = document.getElementById("equipment-dialog");
    if (equipmentDialog.open) equipmentDialog.close();
  }
  visibleProfileKey = identity;
  document.getElementById("character-name").textContent = stats.name;
  document.getElementById("character-meta").textContent = [stats.className, stats.level > 0 ? "Level " + stats.level : "", stats.serverName].filter(Boolean).join(" · ");
  document.getElementById("combat-power").textContent = numberFormat.format(stats.combatPower);
  document.getElementById("gear-score").textContent = numberFormat.format(stats.gearScore);
  document.getElementById("server-region").textContent = "SERVER · " + stats.serverName.toLocaleUpperCase() + " · " + String(stats.region).toLocaleUpperCase();
  document.getElementById("active-profile-label").textContent = [stats.name, stats.serverName, String(stats.region).toUpperCase()].filter(Boolean).join(" · ");
  document.getElementById("last-updated").textContent = "LETZTER ABRUF · " + (fetchedAt ? timeFormat.format(new Date(fetchedAt)) : "—");
  const classKey = String(stats.className).toLocaleLowerCase().replace(/[\s_-]/g, "");
  const icon = classIcons[classKey];
  const avatar = document.getElementById("profile-avatar");
  avatar.src = icon ? "../assets/aion2/" + icon : "../assets/brand/logo.png";
  avatar.alt = icon ? "Klassenicon: " + stats.className : "BB-AION 2 Stats";
  renderEquipment(stats);
  renderHistory(activeEntry());
  if (stats.profileImageUrl) {
    const expected = identity;
    void api.loadProfileImage(stats.profileImageUrl).then(function(result) {
      if (result.ok && visibleProfileKey === expected) {
        avatar.src = result.dataUri;
        avatar.alt = "Öffentliches Profilbild von " + stats.name;
      }
    });
  }
  setProfileState(cached ? "LETZTER STAND" : "PROFIL GELADEN", cached ? "error" : "online");
}

function gradeKey(value) {
  return String(value || "").toLocaleLowerCase().replace(/[^a-z]/g, "");
}

function localizedEquipmentSlot(value) {
  const raw = String(value || "").trim();
  const key = raw.toLocaleLowerCase().replace(/[\s_-]/g, "");
  const arcana = key.match(/^arcana(\d*)$/);
  if (arcana) return "Arkane Karte" + (arcana[1] ? " " + arcana[1] : "");
  return equipmentSlotNames[key] || raw || "Ausrüstung";
}

function renderEquipment(stats) {
  const grid = document.getElementById("equipment-grid");
  const count = document.getElementById("equipment-count");
  const status = document.getElementById("equipment-status");
  grid.replaceChildren();
  if (!stats) {
    count.textContent = "PROFIL AUSWÄHLEN";
    status.textContent = "Ausrüstung wird nach dem Laden eines öffentlichen Profils angezeigt.";
    return;
  }
  const items = Array.isArray(stats.equipment) ? stats.equipment : [];
  if (!stats.equipmentAvailable) {
    count.textContent = "DERZEIT NICHT VERFÜGBAR";
    status.textContent = "Der öffentliche Profildienst hat die Ausrüstung gerade nicht geliefert.";
    return;
  }
  if (!items.length) {
    count.textContent = "0 ITEMS";
    status.textContent = "Im öffentlichen Charakterprofil ist aktuell keine Ausrüstung gelistet.";
    return;
  }
  count.textContent = items.length + (items.length === 1 ? " ITEM" : " ITEMS");
  status.textContent = "Item auswählen, um Verstärkung, Werte und eingesetzte Steine anzusehen.";
  for (const item of items) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "equipment-item grade-" + gradeKey(item.grade);
    tile.disabled = !Number.isSafeInteger(item.slotPos) || !item.id;
    const slotLabel = localizedEquipmentSlot(item.slotPosName);
    tile.title = [slotLabel, item.name, item.enchantLevel > 0 ? "+" + item.enchantLevel : "", item.grade].filter(Boolean).join(" · ");

    const iconFrame = document.createElement("span");
    iconFrame.className = "equipment-item-icon";
    const fallback = document.createElement("span");
    fallback.className = "equipment-item-fallback";
    fallback.textContent = "✦";
    const image = document.createElement("img");
    image.alt = "";
    image.hidden = true;
    iconFrame.append(fallback, image);
    if (item.iconUrl) {
      void api.loadProfileImage(item.iconUrl).then(function(result) {
        if (result.ok && tile.isConnected) {
          image.src = result.dataUri;
          image.hidden = false;
          fallback.hidden = true;
        }
      });
    }

    const copy = document.createElement("span");
    copy.className = "equipment-item-copy";
    const slot = document.createElement("span");
    slot.className = "equipment-item-slot";
    slot.textContent = slotLabel;
    const name = document.createElement("strong");
    name.className = "equipment-item-name";
    name.textContent = item.name;
    const meta = document.createElement("span");
    meta.className = "equipment-item-meta";
    meta.textContent = [item.enchantLevel > 0 ? "+" + item.enchantLevel : "", item.grade].filter(Boolean).join(" · ") || "Itemdetails";
    copy.append(slot, name, meta);
    tile.append(iconFrame, copy);
    tile.addEventListener("click", function() { void showEquipmentDetails(item); });
    grid.append(tile);
  }
}

function fillEquipmentDetailList(id, values, emptyText) {
  const list = document.getElementById(id);
  list.replaceChildren();
  if (!Array.isArray(values) || !values.length) {
    const empty = document.createElement("li");
    empty.className = "equipment-detail-empty";
    empty.textContent = emptyText || "Keine öffentlichen Angaben";
    list.append(empty);
    return;
  }
  for (const value of values) {
    const row = document.createElement("li");
    row.className = "equipment-detail-row";
    const name = document.createElement("span");
    name.textContent = value.name || "Wert";
    row.append(name);
    const displayValue = value.minValue && value.minValue !== value.value
      ? value.minValue + " – " + (value.value || "")
      : value.value;
    if (displayValue) {
      const number = document.createElement("strong");
      number.textContent = displayValue;
      row.append(number);
    }
    if (value.extra) {
      const extra = document.createElement("small");
      extra.textContent = value.extra;
      row.append(extra);
    }
    list.append(row);
  }
}

async function showEquipmentDetails(item) {
  const profileId = activeProfileId;
  const requestToken = ++equipmentDetailRequestToken;
  const dialog = document.getElementById("equipment-dialog");
  const title = document.getElementById("equipment-dialog-title");
  const image = document.getElementById("equipment-detail-image");
  const fallback = document.getElementById("equipment-detail-fallback");
  const slot = document.getElementById("equipment-detail-slot");
  const grade = document.getElementById("equipment-detail-grade");
  const state = document.getElementById("equipment-detail-state");
  title.textContent = item.name;
  slot.textContent = [localizedEquipmentSlot(item.slotPosName), item.enchantLevel > 0 ? "+" + item.enchantLevel : ""].filter(Boolean).join(" · ");
  grade.textContent = item.grade || "Ausrüstung";
  document.getElementById("equipment-soul-bind").textContent = "";
  image.hidden = true;
  fallback.hidden = false;
  image.removeAttribute("src");
  if (item.iconUrl) {
    void api.loadProfileImage(item.iconUrl).then(function(result) {
      if (result.ok && requestToken === equipmentDetailRequestToken) {
        image.src = result.dataUri;
        image.hidden = false;
        fallback.hidden = true;
      }
    });
  }
  for (const id of ["equipment-main-stats", "equipment-sub-stats", "equipment-gems", "equipment-skills"]) {
    fillEquipmentDetailList(id, [], "Werte werden geladen …");
  }
  state.textContent = "Itemwerte werden aus dem öffentlichen AION-2-Profil geladen …";
  if (!dialog.open) dialog.showModal();
  try {
    const result = await api.loadEquipmentDetails(profileId, item.slotPos);
    if (requestToken !== equipmentDetailRequestToken || profileId !== activeProfileId) return;
    if (!result.ok) {
      state.textContent = result.error || "Die Itemwerte sind derzeit nicht verfügbar.";
      for (const id of ["equipment-main-stats", "equipment-sub-stats", "equipment-gems", "equipment-skills"]) {
        fillEquipmentDetailList(id, [], "Vom Profildienst nicht geliefert");
      }
      return;
    }
    const details = result.details || {};
    fillEquipmentDetailList("equipment-main-stats", details.mainStats, "Keine Grundwerte geliefert");
    fillEquipmentDetailList("equipment-sub-stats", details.subStats, "Keine Zusatzeffekte geliefert");
    fillEquipmentDetailList("equipment-gems", [...(details.magicStones || []), ...(details.godStones || [])], "Keine Steine eingesetzt");
    fillEquipmentDetailList("equipment-skills", details.subSkills, "Keine Fähigkeiten eingetragen");
    document.getElementById("equipment-soul-bind").textContent = details.soulBindRate ? "Seelenbindung · " + details.soulBindRate : "";
    state.textContent = "Angezeigte Werte stammen aus dem öffentlichen Charakterprofil.";
  } catch {
    if (requestToken === equipmentDetailRequestToken) state.textContent = "Die Itemwerte konnten nicht geladen werden. Bitte später erneut versuchen.";
  }
}

function formatHistoryDelta(value) {
  if (!Number.isFinite(value)) return "—";
  const rounded = Math.round(value);
  return (rounded > 0 ? "+" : rounded < 0 ? "−" : "") + numberFormat.format(Math.abs(rounded));
}

function formatHistoryTime(value) {
  if (!Number.isFinite(value)) return "Zeit unbekannt";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Zeit unbekannt" : historyDateFormat.format(date);
}

function historySlotKey(item, index) {
  return item.slotPos !== null && item.slotPos !== undefined
    ? "slot:" + item.slotPos
    : "name:" + String(item.slotPosName || "Ausrüstung").toLocaleLowerCase() + ":" + index;
}

function historyEquipmentChanges(previous, current) {
  if (!previous?.equipmentAvailable || !current?.equipmentAvailable || !Array.isArray(previous.equipment) || !Array.isArray(current.equipment)) return null;
  const before = new Map(previous.equipment.map(function(item, index) { return [historySlotKey(item, index), item]; }));
  const after = new Map(current.equipment.map(function(item, index) { return [historySlotKey(item, index), item]; }));
  const changes = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const oldItem = before.get(key) || null;
    const newItem = after.get(key) || null;
    const signature = function(item) {
      return item ? [item.id, item.name, item.grade, item.enchantLevel, item.exceedLevel, item.itemLevel].join("|") : "";
    };
    if (signature(oldItem) === signature(newItem)) continue;
    changes.push({
      slotPos: newItem?.slotPos ?? oldItem?.slotPos ?? null,
      slotPosName: newItem?.slotPosName || oldItem?.slotPosName || "Ausrüstung",
      before: oldItem,
      after: newItem
    });
  }
  return changes;
}

function historyChangeSummary(snapshot, previous) {
  if (!previous) return "Ausgangsstand";
  const parts = [];
  if (Number.isFinite(snapshot.combatPower) && Number.isFinite(previous.combatPower) && snapshot.combatPower !== previous.combatPower) {
    parts.push("Kampfkraft " + formatHistoryDelta(snapshot.combatPower - previous.combatPower));
  }
  if (Number.isFinite(snapshot.gearScore) && Number.isFinite(previous.gearScore) && snapshot.gearScore !== previous.gearScore) {
    parts.push("Item-Level " + formatHistoryDelta(snapshot.gearScore - previous.gearScore));
  }
  const equipmentChanges = historyEquipmentChanges(previous, snapshot);
  if (equipmentChanges?.length) parts.push(equipmentChanges.length + (equipmentChanges.length === 1 ? " Ausrüstungsteil geändert" : " Ausrüstungsteile geändert"));
  return parts.join(" · ") || "Keine Werteänderung";
}

function renderHistory(entry) {
  const history = Array.isArray(entry?.history) ? entry.history : [];
  const identity = entry?.profile?.name
    ? [entry.profile.name, entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ")
    : "Wähle ein geladenes Profil aus.";
  document.getElementById("history-identity").textContent = identity;
  document.getElementById("history-snapshot-count").textContent = numberFormat.format(history.length);
  document.getElementById("history-timeline-count").textContent = history.length + (history.length === 1 ? " STAND" : " STÄNDE");
  const combatDelta = document.getElementById("history-combat-delta");
  const gearDelta = document.getElementById("history-gear-delta");
  const combatCaption = document.getElementById("history-combat-caption");
  const gearCaption = document.getElementById("history-gear-caption");
  const rangeCaption = document.getElementById("history-range-caption");
  if (history.length >= 2) {
    const first = history[0];
    const latest = history[history.length - 1];
    combatDelta.textContent = Number.isFinite(first.combatPower) && Number.isFinite(latest.combatPower)
      ? formatHistoryDelta(latest.combatPower - first.combatPower) : "—";
    gearDelta.textContent = Number.isFinite(first.gearScore) && Number.isFinite(latest.gearScore)
      ? formatHistoryDelta(latest.gearScore - first.gearScore) : "—";
    combatCaption.textContent = "" + numberFormat.format(first.combatPower || 0) + " → " + numberFormat.format(latest.combatPower || 0);
    gearCaption.textContent = "" + numberFormat.format(first.gearScore || 0) + " → " + numberFormat.format(latest.gearScore || 0);
    rangeCaption.textContent = formatHistoryTime(first.at) + " bis " + formatHistoryTime(latest.at);
  } else {
    combatDelta.textContent = history.length ? "0" : "—";
    gearDelta.textContent = history.length ? "0" : "—";
    combatCaption.textContent = history.length ? "Ausgangsstand gespeichert" : "Noch keine Verlaufsdaten";
    gearCaption.textContent = history.length ? "Ausgangsstand gespeichert" : "Noch keine Verlaufsdaten";
    rangeCaption.textContent = history.length ? "Weitere Werte erscheinen, sobald sich etwas ändert" : "Neue Stände werden bei Änderungen gespeichert";
  }
  renderHistoryChart(history);
  renderHistoryComparison(history);
  renderHistoryTimeline(history);
}

function svgElement(name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes || {})) element.setAttribute(key, String(value));
  return element;
}

function renderHistoryChart(history) {
  const svg = document.getElementById("history-chart");
  const empty = document.getElementById("history-chart-empty");
  const metric = historyMetric;
  const label = metric === "combatPower" ? "Kampfkraft" : "Item-Level";
  svg.dataset.metric = metric;
  svg.setAttribute("aria-label", "Verlauf der " + label.toLocaleLowerCase());
  document.getElementById("history-chart-title").textContent = label;
  const values = history.filter(function(snapshot) { return Number.isFinite(snapshot[metric]); }).slice(-40);
  document.getElementById("history-chart-count").textContent = values.length + (values.length === 1 ? " gespeicherter Stand" : " gespeicherte Stände");
  svg.replaceChildren();
  empty.hidden = values.length > 0;
  if (!values.length) {
    document.getElementById("history-chart-oldest").textContent = "—";
    document.getElementById("history-chart-newest").textContent = "—";
    return;
  }
  const left = 68;
  const right = 820;
  const top = 17;
  const bottom = 178;
  const minValue = Math.min(...values.map(function(snapshot) { return snapshot[metric]; }));
  const maxValue = Math.max(...values.map(function(snapshot) { return snapshot[metric]; }));
  const padding = Math.max(1, (maxValue - minValue) * 0.1);
  const low = minValue - padding;
  const high = maxValue + padding;
  for (let index = 0; index <= 3; index += 1) {
    const y = top + (bottom - top) * index / 3;
    const value = high - (high - low) * index / 3;
    svg.append(svgElement("line", { x1: left, y1: y, x2: right, y2: y, class: "chart-grid" }));
    const labelNode = svgElement("text", { x: left - 8, y: y + 3, class: "chart-label", "text-anchor": "end" });
    labelNode.textContent = numberFormat.format(Math.round(value));
    svg.append(labelNode);
  }
  const points = values.map(function(snapshot, index) {
    const x = values.length === 1 ? (left + right) / 2 : left + (right - left) * index / (values.length - 1);
    const y = bottom - (snapshot[metric] - low) / (high - low) * (bottom - top);
    return { x: x, y: y, snapshot: snapshot };
  });
  if (points.length > 1) {
    svg.append(svgElement("polyline", {
      points: points.map(function(point) { return point.x.toFixed(1) + "," + point.y.toFixed(1); }).join(" "),
      class: "chart-line"
    }));
  }
  for (const point of points) svg.append(svgElement("circle", { cx: point.x, cy: point.y, r: points.length > 14 ? 3 : 4, class: "chart-point" }));
  document.getElementById("history-chart-oldest").textContent = formatHistoryTime(values[0].at);
  document.getElementById("history-chart-newest").textContent = formatHistoryTime(values[values.length - 1].at);
}

function renderHistoryComparison(history) {
  const select = document.getElementById("history-baseline");
  const metrics = document.getElementById("history-compare-metrics");
  const results = document.getElementById("history-equipment-diff");
  const previousSelection = select.value;
  select.replaceChildren();
  results.replaceChildren();
  if (history.length < 2) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Mindestens zwei Stände nötig";
    select.append(option);
    select.disabled = true;
    metrics.textContent = "Der Ausrüstungsvergleich erscheint nach einem weiteren erfolgreichen Abruf.";
    return;
  }
  select.disabled = false;
  const latestIndex = history.length - 1;
  for (let index = latestIndex - 1; index >= 0; index -= 1) {
    const snapshot = history[index];
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = formatHistoryTime(snapshot.at) + " · CP " + numberFormat.format(snapshot.combatPower || 0);
    select.append(option);
  }
  const retainedSelection = Array.from(select.options).some(function(option) { return option.value === previousSelection; });
  select.value = retainedSelection ? previousSelection : String(Math.max(0, latestIndex - 1));
  const baseline = history[Number(select.value)];
  const latest = history[latestIndex];
  const combatDelta = Number.isFinite(baseline.combatPower) && Number.isFinite(latest.combatPower)
    ? formatHistoryDelta(latest.combatPower - baseline.combatPower) : "Kampfkraft —";
  const gearDelta = Number.isFinite(baseline.gearScore) && Number.isFinite(latest.gearScore)
    ? formatHistoryDelta(latest.gearScore - baseline.gearScore) : "Item-Level —";
  metrics.textContent = combatDelta + " Kampfkraft · " + gearDelta + " Item-Level seit " + formatHistoryTime(baseline.at);
  const changes = historyEquipmentChanges(baseline, latest);
  if (changes === null) {
    const note = document.createElement("p");
    note.className = "history-empty";
    note.textContent = "Der Profildienst hat die Ausrüstung nicht bei beiden Ständen geliefert. Werte werden deshalb nicht geschätzt.";
    results.append(note);
    return;
  }
  if (!changes.length) {
    const note = document.createElement("p");
    note.className = "history-empty";
    note.textContent = "Zwischen diesen Ständen wurde keine Ausrüstungsänderung gemeldet.";
    results.append(note);
    return;
  }
  for (const change of changes) {
    const row = document.createElement("div");
    row.className = "history-diff-row";
    const slot = document.createElement("span");
    slot.className = "history-diff-slot";
    slot.textContent = localizedEquipmentSlot(change.slotPosName);
    const items = document.createElement("div");
    items.className = "history-diff-items";
    if (change.before) appendHistoryItem(items, change.before);
    else {
      const empty = document.createElement("span");
      empty.className = "history-diff-meta";
      empty.textContent = "Nicht ausgerüstet";
      items.append(empty);
    }
    const arrow = document.createElement("b");
    arrow.className = "history-diff-arrow";
    arrow.textContent = "→";
    items.append(arrow);
    if (change.after) appendHistoryItem(items, change.after);
    else {
      const empty = document.createElement("span");
      empty.className = "history-diff-meta";
      empty.textContent = "Entfernt";
      items.append(empty);
    }
    row.append(slot, items);
    results.append(row);
  }
}

function appendHistoryItem(parent, item) {
  const wrapper = document.createElement("span");
  wrapper.className = "history-diff-item";
  if (item.iconUrl) {
    const image = document.createElement("img");
    image.alt = "";
    void api.loadProfileImage(item.iconUrl).then(function(result) {
      if (result.ok && image.isConnected) image.src = result.dataUri;
    });
    wrapper.append(image);
  }
  const name = document.createElement("span");
  name.textContent = item.name || "Unbekanntes Item";
  wrapper.append(name);
  const meta = document.createElement("small");
  meta.className = "history-diff-meta";
  meta.textContent = [item.enchantLevel > 0 ? "+" + item.enchantLevel : "", item.grade].filter(Boolean).join(" · ");
  if (meta.textContent) wrapper.append(meta);
  parent.append(wrapper);
}

function renderHistoryTimeline(history) {
  const list = document.getElementById("history-timeline");
  const empty = document.getElementById("history-timeline-empty");
  list.replaceChildren();
  empty.hidden = history.length > 0;
  list.hidden = history.length === 0;
  const firstIndex = Math.max(0, history.length - 30);
  for (let index = history.length - 1; index >= firstIndex; index -= 1) {
    const snapshot = history[index];
    const previous = index > 0 ? history[index - 1] : null;
    const row = document.createElement("li");
    row.className = "history-timeline-row";
    const time = document.createElement("time");
    const timeValue = new Date(snapshot.at);
    if (!Number.isNaN(timeValue.getTime())) time.dateTime = timeValue.toISOString();
    time.textContent = formatHistoryTime(snapshot.at);
    const combat = document.createElement("strong");
    combat.textContent = "CP " + (Number.isFinite(snapshot.combatPower) ? numberFormat.format(snapshot.combatPower) : "—");
    const gear = document.createElement("strong");
    gear.textContent = "IL " + (Number.isFinite(snapshot.gearScore) ? numberFormat.format(snapshot.gearScore) : "—");
    const change = document.createElement("span");
    change.textContent = historyChangeSummary(snapshot, previous);
    row.append(time, combat, gear, change);
    list.append(row);
  }
}

function showProfileChange(update) {
  const change = update?.historyChange;
  if (!change || change.firstSnapshot || (!change.changes?.length && !change.equipmentChanges?.length)) return;
  const entry = update.entry;
  const title = document.createElement("strong");
  title.textContent = "Charakter geändert · " + (entry.profile.name || entry.label);
  const details = [];
  for (const item of change.changes || []) details.push(item.label + " " + formatHistoryDelta(item.delta));
  if (change.equipmentChanges?.length) {
    details.push(change.equipmentChanges.length + (change.equipmentChanges.length === 1 ? " Ausrüstungsteil aktualisiert" : " Ausrüstungsteile aktualisiert"));
  }
  const body = document.createElement("span");
  body.textContent = details.join(" · ");
  const toast = document.createElement("div");
  toast.className = "event-toast history-toast";
  toast.append(title, body);
  const region = document.getElementById("toast-region");
  region.append(toast);
  setTimeout(function() { toast.classList.add("leaving"); setTimeout(function() { toast.remove(); }, 280); }, 6500);
}

function renderProfiles() {
  const list = document.getElementById("profiles-list");
  list.replaceChildren();
  for (const entry of settings?.profiles || []) {
    const row = document.createElement("div");
    row.className = "profile-row" + (entry.id === activeProfileId ? " active" : "") + (settings.profiles.length === 1 ? " single" : "");
    const choose = document.createElement("button");
    choose.type = "button";
    choose.className = "profile-select-button";
    choose.title = "Profil auswählen";
    const title = document.createElement("strong");
    title.textContent = entry.profile.name || entry.label || "Neues Profil";
    const subtitle = document.createElement("span");
    subtitle.textContent = entry.profile.name
      ? [entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ")
      : "Charakter noch nicht eingerichtet";
    choose.append(title, subtitle);
    choose.addEventListener("click", function() { void activateProfile(entry.id); });
    const overlayButton = document.createElement("button");
    overlayButton.type = "button";
    overlayButton.className = "profile-overlay-button";
    overlayButton.textContent = "▣";
    overlayButton.title = "Kompaktfenster für " + (entry.profile.name || entry.label);
    overlayButton.setAttribute("aria-label", overlayButton.title);
    overlayButton.addEventListener("click", async function(event) {
      event.stopPropagation();
      const result = await api.openOverlay(entry.id);
      if (result.ok) setNotice("Kompaktfenster für „" + (entry.profile.name || entry.label) + "“ geöffnet.", "success");
      else setNotice(result.error || "Kompaktfenster konnte nicht geöffnet werden.", "error");
    });
    row.append(choose, overlayButton);
    if (settings.profiles.length > 1) {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "profile-delete-button";
      deleteButton.textContent = "×";
      deleteButton.title = "Profil löschen";
      deleteButton.setAttribute("aria-label", "Profil löschen: " + (entry.profile.name || entry.label));
      deleteButton.addEventListener("click", function(event) {
        event.stopPropagation();
        void deleteProfile(entry);
      });
      row.append(deleteButton);
    }
    list.append(row);
  }
}

function loadProfileForm(entry) {
  const profile = entry?.profile || {};
  nameField.value = profile.name || "";
  serverField.value = profile.server || "";
  regionField.value = profile.region || "eu";
  refreshField.value = String(profile.refreshMinutes || 5);
  document.getElementById("active-profile-label").textContent = profile.name
    ? [profile.name, profile.server, String(profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ")
    : "Kein Profil ausgewählt";
  renderHistory(entry);
  if (entry?.stats) {
    renderStats(entry.stats, entry.fetchedAt, true);
    setConnection("Gespeicherter letzter Stand", "idle");
  } else {
    clearStats();
    setConnection("Profil noch nicht geladen", "idle");
  }
  setNotice(entry?.profile?.name ? "Gespeichertes Profil ausgewählt." : "Name und Server dieses Charakters eintragen.", "neutral");
  startAutoRefresh();
  void loadEventSchedule();
}

function startAutoRefresh() {
  for (const timer of profileRefreshTimers.values()) clearInterval(timer);
  profileRefreshTimers.clear();
  for (const entry of settings?.profiles || []) {
    const profile = entry.id === activeProfileId ? selectedProfile() : entry.profile;
    if (!profile.name) continue;
    const minutes = [1, 5, 10, 15].includes(Number(profile.refreshMinutes)) ? Number(profile.refreshMinutes) : 5;
    const timer = setInterval(function() {
      if (entry.id === activeProfileId) {
        if (!lookupBusy) void refreshProfile(false);
      } else {
        void refreshStoredProfile(entry.id);
      }
    }, minutes * 60_000);
    profileRefreshTimers.set(entry.id, timer);
  }
}

async function refreshStoredProfile(profileId) {
  if (backgroundRefreshIds.has(profileId)) return;
  const entry = settings?.profiles?.find(function(item) { return item.id === profileId; });
  if (!entry?.profile?.name) return;
  backgroundRefreshIds.add(profileId);
  try {
    const result = await api.lookupCharacter(profileId, entry.profile);
    if (result.ok) settings = result.settings;
  } catch {}
  finally { backgroundRefreshIds.delete(profileId); }
}

async function saveCurrentProfile() {
  if (!activeProfileId) return false;
  const result = await api.saveProfile(activeProfileId, selectedProfile());
  if (!result.ok) { setNotice(result.error || "Profil konnte nicht gespeichert werden.", "error"); return false; }
  settings = result.settings;
  renderProfiles();
  startAutoRefresh();
  return true;
}

async function refreshProfile(showValidation) {
  if (lookupBusy) return;
  const profile = selectedProfile();
  if (!profile.name) {
    if (showValidation !== false) setNotice("Bitte einen Charakternamen eintragen.", "error");
    nameField.focus();
    return;
  }
  if (!activeProfileId) return;
  lookupBusy = true;
  submitButton.disabled = true;
  setConnection("AION-2-Profildienst wird abgefragt", "idle");
  setProfileState("WIRD GELADEN", "idle");
  setNotice("Öffentliches Profil wird gesucht …", "neutral");
  try {
    const saved = await api.saveProfile(activeProfileId, profile);
    if (!saved.ok) throw new Error(saved.error || "Profil konnte nicht gespeichert werden.");
    settings = saved.settings;
    renderProfiles();
    startAutoRefresh();
    const result = await api.lookupCharacter(activeProfileId, profile);
    if (result.ok) {
      settings = result.settings;
      renderProfiles();
      renderStats(result.stats, result.fetchedAt, false);
      setConnection("AION-2-Profildienst erreichbar", "online");
      setNotice("Profil erfolgreich aktualisiert.", "success");
    } else {
      if (result.lastStats) {
        renderStats(result.lastStats, result.lastFetchedAt, true);
        setConnection("Letzter Abruf fehlgeschlagen", "error");
      } else {
        setProfileState("NICHT GELADEN", "error");
        setConnection("Profil konnte nicht geladen werden", "error");
      }
      setNotice(result.error || "Das Profil konnte nicht geladen werden.", "error");
    }
  } catch (error) {
    setConnection("AION-2-Profildienst nicht erreichbar", "error");
    setProfileState("ABRUF FEHLGESCHLAGEN", "error");
    setNotice(error instanceof Error ? error.message : "Das Profil konnte nicht geladen werden.", "error");
  } finally {
    lookupBusy = false;
    submitButton.disabled = false;
  }
}

async function activateProfile(profileId) {
  if (profileId === activeProfileId) return;
  await saveCurrentProfile();
  const result = await api.activateProfile(profileId);
  if (!result.ok) { setNotice(result.error || "Profil konnte nicht ausgewählt werden.", "error"); return; }
  settings = result.settings;
  activeProfileId = settings.activeProfileId;
  renderProfiles();
  loadProfileForm(activeEntry());
  if (nameField.value.trim()) void refreshProfile(false);
}

async function deleteProfile(entry) {
  const label = entry.profile.name || entry.label;
  if (!window.confirm("Profil „" + label + "“ wirklich löschen?")) return;
  const result = await api.deleteProfile(entry.id);
  if (!result.ok) { setNotice(result.error || "Profil konnte nicht gelöscht werden.", "error"); return; }
  settings = result.settings;
  activeProfileId = settings.activeProfileId;
  renderProfiles();
  loadProfileForm(activeEntry());
  if (nameField.value.trim()) void refreshProfile(false);
  setNotice("Profil „" + label + "“ wurde entfernt.", "success");
}

async function createProfile() {
  await saveCurrentProfile();
  settings = await api.createProfile();
  activeProfileId = settings.activeProfileId;
  renderProfiles();
  loadProfileForm(activeEntry());
  nameField.focus();
  setNotice("Neues Profil angelegt. Trage den Charakter ein und lade sein Profil.", "success");
}

function countdown(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const rest = total % 60;
  if (days) return days + "T " + String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  if (hours) return String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

function timeInRegion(milliseconds) {
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: eventSchedule.timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).format(new Date(milliseconds)).replace(".", "");
}

function paintEvent(id, event) {
  const remaining = Math.max(0, Math.ceil((event.targetMs - Date.now()) / 1000));
  const active = event.phase === "active" && remaining > 0;
  const card = document.querySelector('[data-event="' + id + '"]');
  card.classList.toggle("urgent", !active && remaining <= 30);
  document.getElementById("timer-" + id).textContent = countdown(remaining);
  document.getElementById("state-" + id).textContent = active
    ? (id === "shugo" ? "Anmeldung ist geöffnet" : "Beitrittsfenster ist geöffnet")
    : remaining <= 30 ? "Startet gleich" : "Nächster Start · " + timeInRegion(event.startsAtMs);
  document.getElementById("meta-" + id).textContent = eventSchedule.regionName + (active ? " · REGISTRIERUNG OFFEN" : " · ZEITPLAN");
}

function updateEventClocks() {
  if (!eventSchedule) return;
  paintEvent("shugo", eventSchedule.shugo);
  paintEvent("invasion", eventSchedule.invasion);
  paintEvent("abyss", eventSchedule.abyss);
}

async function loadEventSchedule() {
  try {
    eventSchedule = await api.loadEvents(regionField.value);
    document.getElementById("event-region-label").textContent = eventSchedule.regionName;
    updateEventClocks();
  } catch { setNotice("Der Event-Zeitplan konnte nicht berechnet werden.", "error"); }
}

function currentNotificationPrefs() {
  return {
    enabled: document.getElementById("notify-enabled").checked,
    shugo: document.getElementById("notify-shugo").checked,
    invasion: document.getElementById("notify-invasion").checked,
    abyss: document.getElementById("notify-abyss").checked,
    sound: document.getElementById("notification-sound").value,
    volume: Number(document.getElementById("notification-volume").value),
    customSoundFile: settings?.notifications?.customSoundFile || "",
    customSoundName: settings?.notifications?.customSoundName || ""
  };
}

function fillNotificationSettings(prefs) {
  document.getElementById("notify-enabled").checked = prefs.enabled !== false;
  document.getElementById("notify-shugo").checked = prefs.shugo !== false;
  document.getElementById("notify-invasion").checked = prefs.invasion !== false;
  document.getElementById("notify-abyss").checked = prefs.abyss !== false;
  document.getElementById("notification-sound").value = prefs.sound || "bell";
  document.getElementById("notification-volume").value = String(prefs.volume ?? 65);
  document.getElementById("volume-value").textContent = String(prefs.volume ?? 65) + " %";
  document.getElementById("custom-sound-name").textContent = prefs.customSoundName || "Kein eigener Ton ausgewählt";
}

async function playEventSound(sound, volume) {
  if (sound === "off" || volume <= 0) return;
  if (sound === "custom") {
    const result = await api.loadNotificationSound();
    if (!result.ok) return;
    const player = new Audio(result.dataUri);
    player.volume = Math.min(1, Math.max(0, volume / 100));
    try { await player.play(); } catch {}
    return;
  }
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  if (!audioContext) audioContext = new AudioContextType();
  if (audioContext.state === "suspended") { try { await audioContext.resume(); } catch {} }
  const patterns = {
    bell: [{ frequency: 880, delay: 0, duration: 0.42 }, { frequency: 1320, delay: 0.12, duration: 0.6 }],
    crystal: [{ frequency: 1046, delay: 0, duration: 0.28 }, { frequency: 1568, delay: 0.1, duration: 0.35 }, { frequency: 2093, delay: 0.2, duration: 0.5 }],
    deep: [{ frequency: 523, delay: 0, duration: 0.5 }, { frequency: 392, delay: 0.2, duration: 0.65 }]
  };
  const now = audioContext.currentTime;
  for (const note of patterns[sound] || patterns.bell) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = sound === "deep" ? "triangle" : "sine";
    oscillator.frequency.value = note.frequency;
    const start = now + note.delay;
    const peak = Math.max(0.015, volume / 100 * 0.38);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + note.duration + 0.03);
  }
}

function showEventToast(alert) {
  const toast = document.createElement("div");
  toast.className = "event-toast";
  const title = document.createElement("strong");
  title.textContent = alert.title;
  const body = document.createElement("span");
  body.textContent = alert.body;
  toast.append(title, body);
  document.getElementById("toast-region").append(toast);
  setTimeout(function() { toast.classList.add("leaving"); setTimeout(function() { toast.remove(); }, 280); }, 6500);
}

document.getElementById("new-profile-button").addEventListener("click", function() { void createProfile(); });
document.getElementById("settings-open-button").addEventListener("click", function() {
  fillNotificationSettings(settings.notifications);
  document.getElementById("settings-dialog").showModal();
});
document.getElementById("update-status-button").addEventListener("click", function() {
  fillNotificationSettings(settings.notifications);
  document.getElementById("settings-dialog").showModal();
});
document.getElementById("settings-close-button").addEventListener("click", function() { document.getElementById("settings-dialog").close(); });
document.getElementById("notification-volume").addEventListener("input", function(event) {
  document.getElementById("volume-value").textContent = event.target.value + " %";
});
document.getElementById("notification-sound").addEventListener("change", function(event) {
  if (event.target.value === "custom" && !settings.notifications.customSoundFile) void chooseNotificationSound();
});
async function chooseNotificationSound() {
  const result = await api.chooseNotificationSound();
  if (result.ok) {
    settings.notifications = result.notifications;
    fillNotificationSettings(settings.notifications);
  } else if (result.error) {
    document.getElementById("custom-sound-name").textContent = result.error;
    document.getElementById("notification-sound").value = settings.notifications.sound || "bell";
  } else if (result.canceled) {
    document.getElementById("notification-sound").value = settings.notifications.sound || "bell";
  }
}
document.getElementById("choose-sound-button").addEventListener("click", function() { void chooseNotificationSound(); });
document.getElementById("test-sound-button").addEventListener("click", function() {
  const prefs = currentNotificationPrefs();
  void playEventSound(prefs.sound, prefs.volume);
});
document.getElementById("settings-save-button").addEventListener("click", async function() {
  const prefs = currentNotificationPrefs();
  if (prefs.sound === "custom" && !prefs.customSoundFile) {
    setNotice("Bitte zuerst eine Audiodatei auswählen.", "error");
    return;
  }
  settings.notifications = await api.saveNotifications(prefs);
  document.getElementById("settings-dialog").close();
  setNotice("Benachrichtigungseinstellungen gespeichert.", "success");
});

form.addEventListener("submit", function(event) {
  event.preventDefault();
  startAutoRefresh();
  void refreshProfile(true);
});
document.getElementById("refresh-button").addEventListener("click", function() { void refreshProfile(true); });
document.getElementById("history-refresh-button").addEventListener("click", function() { void refreshProfile(false); });
for (const tab of document.querySelectorAll(".view-tab")) {
  tab.addEventListener("click", function() {
    const historyActive = tab.dataset.view === "history";
    document.getElementById("overview-tab").classList.toggle("active", !historyActive);
    document.getElementById("overview-tab").setAttribute("aria-selected", String(!historyActive));
    document.getElementById("history-tab").classList.toggle("active", historyActive);
    document.getElementById("history-tab").setAttribute("aria-selected", String(historyActive));
    document.getElementById("dashboard-view").hidden = historyActive;
    document.getElementById("history-view").hidden = !historyActive;
  });
}
for (const button of document.querySelectorAll("[data-history-metric]")) {
  button.addEventListener("click", function() {
    historyMetric = button.dataset.historyMetric === "gearScore" ? "gearScore" : "combatPower";
    for (const option of document.querySelectorAll("[data-history-metric]")) {
      const active = option === button;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    }
    renderHistoryChart(activeEntry()?.history || []);
  });
}
document.getElementById("history-baseline").addEventListener("change", function() {
  renderHistoryComparison(activeEntry()?.history || []);
});
document.getElementById("equipment-dialog-close").addEventListener("click", function() {
  document.getElementById("equipment-dialog").close();
});
document.getElementById("equipment-dialog").addEventListener("click", function(event) {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
regionField.addEventListener("change", async function() {
  void loadEventSchedule();
  if (nameField.value.trim()) await refreshProfile(false);
  else await saveCurrentProfile();
});
refreshField.addEventListener("change", function() { startAutoRefresh(); void saveCurrentProfile(); });
document.getElementById("website-link").addEventListener("click", function(event) {
  event.preventDefault();
  void api.openWebsite();
});
api.onProfileUpdated(function(update) {
  if (!settings || !update?.entry) return;
  const index = settings.profiles.findIndex(function(entry) { return entry.id === update.profileId; });
  if (index >= 0) settings.profiles[index] = update.entry;
  showProfileChange(update);
  if (update.profileId === activeProfileId) {
    renderProfiles();
    if (update.entry.stats) renderStats(update.entry.stats, update.entry.fetchedAt, false);
    else renderHistory(update.entry);
  }
});
function renderUpdateState(state) {
  if (!state) return;
  const badge = document.getElementById("update-status-button");
  const badgeText = badge.querySelector("span");
  const details = document.getElementById("update-details");
  const checkButton = document.getElementById("update-check-button");
  const downloadButton = document.getElementById("update-download-button");
  const installButton = document.getElementById("update-install-button");
  const progressWrap = document.getElementById("update-progress-wrap");
  const progressBar = document.getElementById("update-progress-bar");
  badge.dataset.state = state.status || "idle";
  details.textContent = state.detail || "Versionsprüfung wird vorbereitet.";
  const labels = {
    checking: "Version wird geprüft",
    current: "Version " + (state.currentVersion || "") + " · aktuell",
    available: "Update v" + (state.latestVersion || "") + " verfügbar",
    downloading: "Update · " + Math.floor(state.percent || 0) + "%",
    downloaded: "Update ist bereit",
    error: "Versionsprüfung fehlgeschlagen",
    "download-error": "Download fehlgeschlagen",
    unavailable: "Versionscheck in installierter Version"
  };
  badgeText.textContent = labels[state.status] || "Versionsstatus";
  badge.title = state.detail || "Programmversion und Updates";
  downloadButton.hidden = !["available", "download-error"].includes(state.status) || !state.latestVersion;
  installButton.hidden = state.status !== "downloaded";
  progressWrap.hidden = state.status !== "downloading";
  progressBar.style.width = Math.min(100, Math.max(0, Number(state.percent) || 0)) + "%";
  checkButton.disabled = ["checking", "downloading", "downloaded"].includes(state.status) || state.status === "unavailable";
  downloadButton.disabled = state.status === "downloading";
  installButton.disabled = state.status !== "downloaded";
}
api.onUpdateState(renderUpdateState);
document.getElementById("update-check-button").addEventListener("click", function() {
  void api.checkForUpdates().then(renderUpdateState);
});
document.getElementById("update-download-button").addEventListener("click", function() {
  void api.downloadUpdate().then(function(result) {
    if (result?.state) renderUpdateState(result.state);
  });
});
document.getElementById("update-install-button").addEventListener("click", async function(event) {
  const button = event.currentTarget;
  button.disabled = true;
  button.textContent = "Programm wird neu gestartet …";
  const result = await api.installUpdate();
  if (!result?.ok && result?.state) {
    renderUpdateState(result.state);
    button.textContent = "Neu starten und aktualisieren";
  }
});
api.onEventAlert(function(alert) {
  showEventToast(alert);
  void playEventSound(alert.sound, alert.volume);
});
function unlockNotificationAudio() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType || audioContext) return;
  try {
    audioContext = new AudioContextType();
    if (audioContext.state === "suspended") void audioContext.resume();
  } catch {}
}
window.addEventListener("pointerdown", unlockNotificationAudio, { once: true });
window.addEventListener("keydown", unlockNotificationAudio, { once: true });

async function initialize() {
  settings = await api.loadSettings();
  activeProfileId = settings.activeProfileId;
  renderProfiles();
  loadProfileForm(activeEntry());
  renderUpdateState(await api.loadUpdateState());
  await loadEventSchedule();
  setInterval(updateEventClocks, 1000);
  if (nameField.value.trim()) void refreshProfile(false);
}
void initialize();

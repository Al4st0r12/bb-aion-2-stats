import { applyStaticTranslations, localeTag, normalizeLanguage, profileLanguage, t } from "./i18n.mjs";
import { isBrawlerClass, localizedClassName, resolveClassIcon, shouldUseProfileImage } from "./aion2-classes.mjs";
import { evaluateSoulBindingGroup, getSoulBindingRecommendation, soulBindingSource } from "./soul-binding-recommendations.mjs";

import { createPetCollection } from "./pet-collection.js";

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
let language = "de";
let numberFormat = new Intl.NumberFormat("de-DE");
let historyDateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" });
let relativeTimeFormat = new Intl.RelativeTimeFormat("de-DE", { numeric: "auto", style: "short" });
const equipmentSlotNames = {
  amulet: "Amulett", belt: "Gürtel", boots: "Stiefel", bracelet1: "Armband 1", bracelet2: "Armband 2",
  cape: "Umhang", earring1: "Ohrring 1", earring2: "Ohrring 2", gloves: "Handschuhe", helmet: "Helm",
  mainhand: "Hauptwaffe", necklace: "Halskette", pants: "Beine", ring1: "Ring 1", ring2: "Ring 2",
  rune1: "Rune 1", rune2: "Rune 2", shoulder: "Schulter", subhand: "Nebenhand", torso: "Brust"
};
let settings = null;
let activeProfileId = null;
let activeView = "dashboard";
let obsSourceState = null;
let obsSettingsBusy = false;
let eventSchedule = null;
let eventScheduleLoading = false;
let eventScheduleReloadPending = false;
let eventScheduleLoadRegion = "";
let nextEventScheduleRetryAt = 0;
let lookupBusy = false;
let visibleProfileKey = "";
let equipmentDetailRequestToken = 0;
let historyMetric = "combatPower";
let historyRange = "30";
let historyComparisonProfileId = null;
let historyQuickDays = null;
let tutorialStep = 0;
let activeLookupError = "";
let lastLookupResult = null;
let compareProfileA = "";
let compareProfileB = "";
let latestUpdateState = null;
let updatePromptDismissedVersion = "";
let visibleStatsSignature = "";
let profileListRenderSignature = "";
let charactersOverviewRenderSignature = "";
let historyRenderSignature = "";
let compareRenderSignature = "";
let workspaceRenderSignature = "";
const profileRefreshDeadlines = new Map();
const profileRefreshConfigurations = new Map();
const backgroundRefreshIds = new Set();
const profileFetchStates = new Map();
let profileRefreshTimeout = null;
let profileRefreshCycleBusy = false;
let eventClockTimer = null;
let freshnessTimer = null;
let dpsMeterPollTimer = null;
let dpsMeterActionBusy = false;
let dpsMeterRefreshBusy = false;
let dpsMeterActionRevision = 0;

function applyUiLanguage(value) {
  language = normalizeLanguage(value);
  const locale = localeTag(language);
  numberFormat = new Intl.NumberFormat(locale);
  historyDateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  relativeTimeFormat = new Intl.RelativeTimeFormat(locale, { numeric: "always", style: "short" });
  applyStaticTranslations(document, language);
  const labels = {
    de:["Was ist neu?", "OD-Energie", "Boss-Enrage"], en:["What’s new?", "OD energy", "Boss enrage"],
    fr:["Nouveautés", "Énergie OD", "Rage du boss"], es:["Novedades", "Energía OD", "Furia del jefe"],
    it:["Novità", "Energia OD", "Furia del boss"], pl:["Co nowego?", "Energia OD", "Szał bossa"],
    "pt-BR":["Novidades", "Energia OD", "Fúria do chefe"], ko:["새로운 기능", "OD 에너지", "보스 광폭화"],
    ja:["新着情報", "ODエネルギー", "ボスの暴走"]
  };
  ["news-open","od-label","rage-label"].forEach((id,i)=>document.getElementById(id).textContent=(labels[language] || labels.de)[i]);
  const selector = document.getElementById("app-language");
  if (selector) selector.value = language;
}

applyUiLanguage("de");
document.getElementById("app-language").disabled = true;

function showInfoToast(text) {
  const toast = document.createElement("div");
  toast.className = "event-toast";
  const line = document.createElement("strong");
  line.textContent = text;
  toast.append(line);
  toast.dataset.noTranslate = "true";
  document.getElementById("toast-region").append(toast);
  setTimeout(function() { toast.classList.add("leaving"); setTimeout(function() { toast.remove(); }, 280); }, 8000);
}
const petCollection = createPetCollection({ api: api, getLanguage: function() { return language; }, showToast: showInfoToast });

function selectedProfile() {
  return {
    name: nameField.value.trim(), server: serverField.value.trim(), region: regionField.value,
    refreshMinutes: Number(refreshField.value) || 5
  };
}

function activeEntry() {
  return settings?.profiles?.find(function(entry) { return entry.id === activeProfileId; }) || null;
}

function renderFreshness() {
  const element = document.getElementById("last-updated");
  const entry = activeEntry();
  const fetchedAt = Number(entry?.fetchedAt);
  if (!Number.isFinite(fetchedAt) || fetchedAt <= 0) {
    element.textContent = t(language, "Datenstand · noch kein Abruf").toLocaleUpperCase(localeTag(language));
    element.dataset.freshness = "unknown";
    element.title = "Für dieses Profil liegt noch kein erfolgreicher Abruf vor.";
    return;
  }
  const ageMs = Math.max(0, Date.now() - fetchedAt);
  const minutes = Math.floor(ageMs / 60_000);
  let age = t(language, "gerade eben");
  if (minutes >= 1440) age = relativeTimeFormat.format(-Math.floor(minutes / 1440), "day");
  else if (minutes >= 60) age = relativeTimeFormat.format(-Math.floor(minutes / 60), "hour");
  else if (minutes >= 1) age = relativeTimeFormat.format(-minutes, "minute");
  const refreshMinutes = Math.max(1, Number(entry.profile?.refreshMinutes) || 5);
  const stale = ageMs > refreshMinutes * 2 * 60_000;
  const failed = Boolean(activeLookupError);
  element.dataset.freshness = failed ? "error" : stale ? "stale" : "fresh";
  const freshnessLabel = failed ? "Gespeicherter Stand" : stale ? "Datenstand veraltet" : "Letzter Abruf";
  element.textContent = t(language, freshnessLabel).toLocaleUpperCase(localeTag(language)) + " · " + age;
  const lead = failed ? t(language, "Der Abruf ist fehlgeschlagen. Angezeigt werden die lokal gespeicherten Werte des letzten erfolgreichen Abrufs. ")
    : stale ? t(language, "Der erfolgreiche Abruf liegt länger als zwei Aktualisierungsintervalle zurück. ") : "";
  element.title = lead + t(language, "Letzter erfolgreicher Abruf: {date}. Automatische Aktualisierung: alle {minutes} Min.", {
    date: historyDateFormat.format(new Date(fetchedAt)), minutes: refreshMinutes
  });
}

function stopVisibleDashboardTimers() {
  if (eventClockTimer) clearInterval(eventClockTimer);
  if (freshnessTimer) clearInterval(freshnessTimer);
  eventClockTimer = null;
  freshnessTimer = null;
}

function syncVisibleDashboardTimers() {
  if (document.hidden) {
    stopVisibleDashboardTimers();
    return;
  }
  if (!eventClockTimer) {
    updateEventClocks();
    eventClockTimer = setInterval(updateEventClocks, 1000);
  }
  if (!freshnessTimer) {
    renderFreshness();
    freshnessTimer = setInterval(renderFreshness, 30_000);
  }
}

function renderActiveView() {
  if (document.hidden) return;
  if (activeView === "characters") renderCharactersOverview();
  else if (activeView === "history") renderHistory(activeEntry());
  else if (activeView === "compare") renderProfileComparison();
  else if (activeView === "workspace") renderProfileWorkspace(false);
  else if (activeEntry()?.stats) renderStats(activeEntry().stats, activeEntry().fetchedAt, true);
}

document.addEventListener("visibilitychange", function() {
  syncVisibleDashboardTimers();
  if (!document.hidden) renderActiveView();
});
window.addEventListener("pagehide", stopVisibleDashboardTimers);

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
  visibleStatsSignature = "";
  equipmentDetailRequestToken += 1;
  const equipmentDialog = document.getElementById("equipment-dialog");
  if (equipmentDialog.open) equipmentDialog.close();
  const characterName = document.getElementById("character-name");
  delete characterName.dataset.noTranslate;
  characterName.textContent = "Noch kein Profil";
  document.getElementById("character-meta").textContent = "Charakterdaten eintragen";
  document.getElementById("combat-power").textContent = "—";
  document.getElementById("gear-score").textContent = "—";
  document.getElementById("server-region").textContent = "SERVER · —";
  renderFreshness();
  const avatar = document.getElementById("profile-avatar");
  delete avatar.dataset.loadedProfileImage;
  delete avatar.dataset.pendingProfileImage;
  avatar.src = "../assets/brand/logo.png";
  avatar.alt = "BB-AION 2 Stats";
  renderEquipment(null);
  setProfileState("BEREIT", "idle");
}

function renderCharacterMeta(stats) {
  const target = document.getElementById("character-meta");
  const parts = [];
  if (stats.className) parts.push({ value: localizedClassName(stats.className, language) });
  if (stats.level > 0) parts.push({ value: "Level " + stats.level });
  if (stats.serverName) parts.push({ value: stats.serverName, noTranslate: true });
  target.replaceChildren();
  parts.forEach(function(part, index) {
    if (index) target.append(document.createTextNode(" · "));
    const span = document.createElement("span");
    if (part.noTranslate) span.dataset.noTranslate = "true";
    span.textContent = part.value;
    target.append(span);
  });
}

function requestProfileImage(stats, identity, avatar) {
  const imageUrl = String(stats.profileImageUrl || "");
  if (!imageUrl || avatar.dataset.loadedProfileImage === imageUrl || avatar.dataset.pendingProfileImage === imageUrl) return;
  avatar.dataset.pendingProfileImage = imageUrl;
  void api.loadProfileImage(imageUrl).then(function(result) {
    const requestIsCurrent = avatar.dataset.pendingProfileImage === imageUrl;
    if (requestIsCurrent) delete avatar.dataset.pendingProfileImage;
    if (result.ok && requestIsCurrent && visibleProfileKey === identity) {
      avatar.src = result.dataUri;
      avatar.alt = "Öffentliches Profilbild von " + stats.name;
      avatar.dataset.loadedProfileImage = imageUrl;
    }
  }).catch(function() {
    if (avatar.dataset.pendingProfileImage === imageUrl) delete avatar.dataset.pendingProfileImage;
  });
}

function renderStats(stats, fetchedAt, cached) {
  if (!stats) return;
  const identity = [stats.region, stats.serverName, stats.name].join(":").toLocaleLowerCase();
  const statsSignature = JSON.stringify([language, stats]);
  const unchanged = visibleProfileKey === identity && visibleStatsSignature === statsSignature;
  if (visibleProfileKey && visibleProfileKey !== identity) {
    equipmentDetailRequestToken += 1;
    const equipmentDialog = document.getElementById("equipment-dialog");
    if (equipmentDialog.open) equipmentDialog.close();
  }
  visibleProfileKey = identity;
  if (unchanged) {
    renderFreshness();
    if (shouldUseProfileImage(stats.className)) requestProfileImage(stats, identity, document.getElementById("profile-avatar"));
    setProfileState(cached ? "LETZTER STAND" : "PROFIL GELADEN", cached ? "error" : "online");
    return;
  }
  visibleStatsSignature = statsSignature;
  const characterName = document.getElementById("character-name");
  characterName.dataset.noTranslate = "true";
  characterName.textContent = stats.name;
  renderCharacterMeta(stats);
  document.getElementById("combat-power").textContent = numberFormat.format(stats.combatPower);
  document.getElementById("gear-score").textContent = numberFormat.format(stats.gearScore);
  document.getElementById("server-region").textContent = "SERVER · " + stats.serverName.toLocaleUpperCase() + " · " + String(stats.region).toLocaleUpperCase();
  const activeProfileLabel = document.getElementById("active-profile-label");
  activeProfileLabel.dataset.noTranslate = "true";
  activeProfileLabel.textContent = [stats.name, stats.serverName, String(stats.region).toUpperCase()].filter(Boolean).join(" · ");
  renderFreshness();
  const icon = resolveClassIcon(stats.className);
  const brawler = isBrawlerClass(stats.className);
  const avatar = document.getElementById("profile-avatar");
  if (!stats.profileImageUrl || brawler) {
    delete avatar.dataset.loadedProfileImage;
    delete avatar.dataset.pendingProfileImage;
  }
  if (brawler || !stats.profileImageUrl || avatar.dataset.loadedProfileImage !== stats.profileImageUrl) {
    avatar.src = icon ? "../assets/aion2/" + icon : "../assets/brand/logo.png";
    avatar.alt = icon ? "Klassenicon: " + localizedClassName(stats.className, language) : "BB-AION 2 Stats";
  }
  renderEquipment(stats);
  renderHistory(activeEntry());
  renderProfileComparison();
  if (shouldUseProfileImage(stats.className)) requestProfileImage(stats, identity, avatar);
  setProfileState(cached ? "LETZTER STAND" : "PROFIL GELADEN", cached ? "error" : "online");
}

function gradeKey(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z]/g, "");
}

function equipmentRarityColor(value) {
  const grade = gradeKey(value);
  if (["common", "normal", "ordinary", "gewohnlich"].includes(grade)) return "common";
  if (["rare", "uncommon", "selten"].includes(grade)) return "green";
  if (["epic", "legend", "episch"].includes(grade)) return "blue";
  if (["unique", "legendary", "einzigartig"].includes(grade)) return "gold";
  return "";
}

function equipmentRarityColorName(color) {
  const names = {
    common: "GRAU", green: "GRÜN", blue: "BLAU", gold: "GOLD"
  };
  return t(language, names[color] || "");
}

function arcanaSlotNumber(item) {
  const slot = String(item?.slotPosName || "").toLocaleLowerCase().replace(/[\s_-]/g, "");
  const match = slot.match(/^arcana(\d*)$/);
  if (match?.[1]) return Number(match[1]);
  if (match && Number.isSafeInteger(item.slotPos) && item.slotPos >= 41 && item.slotPos <= 45) return item.slotPos - 40;
  return Number.isSafeInteger(item?.slotPos) && item.slotPos >= 41 && item.slotPos <= 45 ? item.slotPos - 40 : null;
}

function isArcanaItem(item) {
  return arcanaSlotNumber(item) !== null;
}

function localizedEquipmentSlot(value) {
  const raw = String(value || "").trim();
  const key = raw.toLocaleLowerCase().replace(/[\s_-]/g, "");
  const arcana = key.match(/^arcana(\d*)$/);
  if (arcana) return t(language, "Arkana") + (arcana[1] ? " " + arcana[1] : "");
  return equipmentSlotNames[key] || raw || "Ausrüstung";
}

function renderEquipment(stats) {
  const grid = document.getElementById("equipment-grid");
  const arcanaPanel = document.getElementById("arcana-panel");
  const arcanaGrid = document.getElementById("arcana-grid");
  const arcanaCount = document.getElementById("arcana-count");
  const arcanaEmpty = document.getElementById("arcana-empty");
  const count = document.getElementById("equipment-count");
  const status = document.getElementById("equipment-status");
  const controls = document.getElementById("equipment-controls");
  const gradeFilter = document.getElementById("equipment-grade-filter");
  grid.replaceChildren();
  arcanaGrid.replaceChildren();
  arcanaPanel.hidden = true;
  if (!stats) {
    controls.hidden = true;
    count.textContent = "PROFIL AUSWÄHLEN";
    status.textContent = "Ausrüstung wird nach dem Laden eines öffentlichen Profils angezeigt.";
    return;
  }
  const items = Array.isArray(stats.equipment) ? stats.equipment : [];
  if (!stats.equipmentAvailable) {
    controls.hidden = true;
    count.textContent = "DERZEIT NICHT VERFÜGBAR";
    status.textContent = "Der öffentliche Profildienst hat die Ausrüstung gerade nicht geliefert.";
    return;
  }
  if (!items.length) {
    controls.hidden = true;
    count.textContent = "0 ITEMS";
    status.textContent = "Im öffentlichen Charakterprofil ist aktuell keine Ausrüstung gelistet.";
    return;
  }
  controls.hidden = false;
  const previousGrade = gradeFilter.value;
  const grades = Array.from(new Map(items.map(function(item) {
    const grade = String(item.grade || "").trim();
    return grade ? [gradeKey(grade), grade] : null;
  }).filter(Boolean)).entries());
  gradeFilter.replaceChildren(new Option(t(language, "Alle Seltenheiten"), ""));
  for (const [key, grade] of grades.sort(function(left, right) { return left[1].localeCompare(right[1], language); })) {
    const option = new Option(grade, key);
    option.dataset.noTranslate = "true";
    gradeFilter.append(option);
  }
  gradeFilter.value = grades.some(function(entry) { return entry[0] === previousGrade; }) ? previousGrade : "";

  const search = document.getElementById("equipment-search").value.trim().toLocaleLowerCase(localeTag(language));
  const selectedGrade = gradeFilter.value;
  const rank = { common: 1, normal: 1, uncommon: 2, rare: 3, heroic: 4, epic: 5, legend: 5, legendary: 6, unique: 7, mythic: 8 };
  const collator = new Intl.Collator(localeTag(language), { numeric: true, sensitivity: "base" });
  const filtered = items.filter(function(item) {
    const searchable = [item.name, localizedEquipmentSlot(item.slotPosName), t(language, localizedEquipmentSlot(item.slotPosName)), item.grade].filter(Boolean).join(" ").toLocaleLowerCase(localeTag(language));
    return (!search || searchable.includes(search)) && (!selectedGrade || gradeKey(item.grade) === selectedGrade);
  });
  const sortBy = document.getElementById("equipment-sort").value;
  filtered.sort(function(left, right) {
    if (sortBy === "name") return collator.compare(left.name || "", right.name || "");
    if (sortBy === "item-level") return (Number(right.itemLevel) || 0) - (Number(left.itemLevel) || 0) || (right.enchantLevel || 0) - (left.enchantLevel || 0);
    if (sortBy === "rarity") return (rank[gradeKey(right.grade)] || 0) - (rank[gradeKey(left.grade)] || 0) || collator.compare(left.name || "", right.name || "");
    const leftSlot = Number.isFinite(left.slotPos) ? left.slotPos : Number.POSITIVE_INFINITY;
    const rightSlot = Number.isFinite(right.slotPos) ? right.slotPos : Number.POSITIVE_INFINITY;
    const slotDelta = leftSlot - rightSlot;
    return slotDelta !== 0 ? slotDelta : collator.compare(localizedEquipmentSlot(left.slotPosName), localizedEquipmentSlot(right.slotPosName));
  });
  count.textContent = filtered.length === items.length
    ? items.length + (items.length === 1 ? " ITEM" : " ITEMS")
    : filtered.length + " / " + items.length + " ITEMS";
  status.textContent = filtered.length
    ? "Item auswählen, um Werte, Steine und passende Seelenbindungen für die erkannte Klasse zu prüfen."
    : "Keine Items passen zu Suche oder Filtern.";
  const arcanaItems = items.filter(isArcanaItem).sort(function(left, right) {
    return arcanaSlotNumber(left) - arcanaSlotNumber(right);
  });
  const filteredArcana = filtered.filter(isArcanaItem).sort(function(left, right) {
    return arcanaSlotNumber(left) - arcanaSlotNumber(right);
  });
  arcanaPanel.hidden = false;
  arcanaCount.textContent = t(language, arcanaItems.length === 1 ? "{count} KARTE" : "{count} KARTEN", {
    count: numberFormat.format(arcanaItems.length)
  });
  arcanaEmpty.hidden = filteredArcana.length > 0;
  if (!arcanaItems.length) {
    arcanaEmpty.textContent = t(language, "Keine Arkana in den Profildaten gefunden.");
  } else if (!filteredArcana.length) {
    arcanaEmpty.textContent = t(language, "Keine Arkana passen zu Suche oder Filtern.");
  }
  for (const item of filteredArcana) {
    const tile = createEquipmentTile(item, true);
    arcanaGrid.append(tile);
  }
  for (const item of filtered.filter(function(candidate) { return !isArcanaItem(candidate); })) {
    const tile = createEquipmentTile(item, false);
    grid.append(tile);
  }
}

function createEquipmentTile(item, arcana) {
    const tile = document.createElement("button");
    tile.type = "button";
    const color = equipmentRarityColor(item.grade);
    tile.className = "equipment-item grade-" + gradeKey(item.grade) + (color ? " rarity-" + color : "") + (arcana ? " arcana-item" : "");
    tile.disabled = !Number.isSafeInteger(item.slotPos) || !item.id;
    const slotLabel = arcana
      ? t(language, "Arkana") + " " + arcanaSlotNumber(item)
      : localizedEquipmentSlot(item.slotPosName);
    const colorLabel = equipmentRarityColorName(color);
    const gradeLabel = String(item.grade || "").trim();
    tile.title = [slotLabel, item.name, item.enchantLevel > 0 ? "+" + item.enchantLevel : "", colorLabel, gradeLabel].filter(Boolean).join(" · ");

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
    name.dataset.noTranslate = "true";
    name.textContent = item.name;
    if (arcana) {
      const badge = document.createElement("span");
      badge.className = "arcana-rarity-badge" + (color ? " rarity-" + color : " rarity-unknown");
      const dot = document.createElement("i");
      const rarityText = document.createElement("span");
      rarityText.textContent = color ? colorLabel : t(language, "Rarität unbekannt");
      badge.append(dot, rarityText);
      if (gradeLabel) {
        const grade = document.createElement("small");
        grade.textContent = gradeLabel;
        badge.append(grade);
      }
      const meta = document.createElement("span");
      meta.className = "equipment-item-meta";
      meta.textContent = item.enchantLevel > 0 ? "+" + item.enchantLevel : t(language, "Ohne Verstärkung");
      copy.append(slot, name, badge, meta);
    } else {
      const meta = document.createElement("span");
      meta.className = "equipment-item-meta";
      meta.textContent = [item.enchantLevel > 0 ? "+" + item.enchantLevel : "", item.grade].filter(Boolean).join(" · ") || "Itemdetails";
      copy.append(slot, name, meta);
    }
    tile.append(iconFrame, copy);
    tile.addEventListener("click", function() { void showEquipmentDetails(item); });
    return tile;
}

function applyDashboardPreferences(prefs) {
  const dashboard = prefs || {};
  document.body.classList.toggle("dashboard-compact", dashboard.compact === true);
  document.body.classList.toggle("dashboard-hide-equipment", dashboard.showEquipment === false);
  document.body.classList.toggle("dashboard-hide-events", dashboard.showEvents === false);
  document.body.classList.toggle("dashboard-events-first", dashboard.order === "events-first");
}

function currentDashboardPreferences() {
  return {
    compact: document.getElementById("dashboard-compact").checked,
    showEquipment: document.getElementById("dashboard-show-equipment").checked,
    showEvents: document.getElementById("dashboard-show-events").checked,
    order: document.getElementById("dashboard-order").value === "events-first" ? "events-first" : "profile-first"
  };
}

function fillDashboardPreferences(prefs) {
  const dashboard = prefs || {};
  document.getElementById("dashboard-compact").checked = dashboard.compact === true;
  document.getElementById("dashboard-show-equipment").checked = dashboard.showEquipment !== false;
  document.getElementById("dashboard-show-events").checked = dashboard.showEvents !== false;
  document.getElementById("dashboard-order").value = dashboard.order === "events-first" ? "events-first" : "profile-first";
}

function renderObsSource(state) {
  if (state) obsSourceState = state;
  const select = document.getElementById("obs-profile-select");
  const profiles = (settings?.profiles || []).filter(function(entry) {
    return Boolean(String(entry.stats?.name || entry.profile?.name || "").trim());
  });
  const profileId = obsSourceState?.profileId || settings?.obs?.profileId || activeProfileId || "";
  select.replaceChildren();
  for (const entry of profiles) {
    const option = document.createElement("option");
    option.value = entry.id;
    const name = entry.stats?.name || entry.profile?.name || entry.label || t(language, "Profil");
    const server = entry.stats?.serverName || entry.profile?.server || "";
    option.textContent = server ? name + " · " + server : name;
    option.dataset.noTranslate = "true";
    select.append(option);
  }
  select.disabled = profiles.length === 0 || obsSettingsBusy;
  document.getElementById("obs-copy-button").disabled = profiles.length === 0;
  if (profiles.some(function(entry) { return entry.id === profileId; })) select.value = profileId;
  else if (profiles[0]) select.value = profiles[0].id;

  const url = obsSourceState?.url || "http://127.0.0.1:48921/overlay";
  document.getElementById("obs-source-url").value = url;
  document.getElementById("obs-dps-source-url").value = obsSourceState?.dpsUrl || "http://127.0.0.1:48921/dps";
  const width = Number(obsSourceState?.width || settings?.overlay?.width || 400);
  const height = Number(obsSourceState?.height || settings?.overlay?.height || 172);
  document.getElementById("obs-source-size").textContent = t(language, "OBS-Browser-Quelle auf {width} × {height} px einstellen.", { width: width, height: height });
  const dpsWidth = Number(obsSourceState?.dpsWidth || 480);
  const dpsHeight = Number(obsSourceState?.dpsHeight || 420);
  document.getElementById("obs-dps-source-size").textContent = t(language, "DPS-Browser-Quelle auf {width} × {height} px einstellen.", { width: dpsWidth, height: dpsHeight });
  document.getElementById("obs-dps-copy-button").disabled = obsSourceState?.running !== true;

  const status = document.getElementById("obs-source-status");
  const button = document.getElementById("obs-enable-button");
  if (obsSourceState?.error) {
    status.textContent = t(language, obsSourceState.error);
    status.dataset.state = "error";
  } else if (obsSourceState?.running) {
    status.textContent = t(language, "OBS-Quelle aktiv · nur lokal verfügbar.");
    status.dataset.state = "running";
  } else if (obsSourceState?.enabled) {
    status.textContent = t(language, "OBS-Quelle wartet auf den lokalen Server.");
    status.dataset.state = "error";
  } else {
    status.textContent = t(language, "OBS-Quelle ist ausgeschaltet.");
    status.dataset.state = "disabled";
  }
  button.textContent = t(language, obsSourceState?.running
    ? "OBS-Quelle stoppen"
    : obsSourceState?.enabled ? "OBS-Quelle erneut starten" : "OBS-Quelle aktivieren");
  button.disabled = profiles.length === 0 || obsSettingsBusy;
  for (const checkbox of document.querySelectorAll("[data-obs-display]")) {
    checkbox.checked = obsSourceState?.display?.[checkbox.dataset.obsDisplay] !== false;
  }
  document.getElementById("obs-visibility-options").disabled = profiles.length === 0 || !obsSourceState || obsSettingsBusy;
  renderObsPreview();
}

function renderObsPreview(reload = false) {
  renderObsDpsPreview(reload);
  const preview = document.getElementById("obs-preview");
  const visible = Boolean(document.getElementById("settings-dialog").open && obsSourceState?.running);
  preview.hidden = !visible;
  document.getElementById("obs-preview-hint").hidden = visible;
  if (!visible) {
    preview.replaceChildren();
    return;
  }
  let frame = preview.querySelector("iframe");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.tabIndex = -1;
    preview.append(frame);
  }
  frame.title = t(language, "Live-Vorschau in Originalgröße");
  frame.width = obsSourceState.width;
  frame.height = obsSourceState.height;
  if (reload || frame.src !== obsSourceState.url) frame.src = obsSourceState.url;
}

function renderObsDpsPreview(reload = false) {
  const preview = document.getElementById("obs-dps-preview");
  const enabled = obsSourceState?.display?.dpsMeter !== false;
  const visible = Boolean(document.getElementById("settings-dialog").open && obsSourceState?.running && enabled);
  preview.hidden = !visible;
  const hint = document.getElementById("obs-dps-preview-hint");
  hint.hidden = visible;
  if (!visible) {
    preview.replaceChildren();
    hint.textContent = t(language, enabled
      ? "Aktiviere die OBS-Quelle und starte den DPS-Meter, um die Vorschau zu sehen."
      : "Die DPS-Meter-Quelle ist in den OBS-Einstellungen ausgeschaltet.");
    return;
  }
  let frame = preview.querySelector("iframe");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.tabIndex = -1;
    preview.append(frame);
  }
  frame.title = t(language, "DPS-Meter OBS-Live-Vorschau");
  frame.width = obsSourceState?.dpsWidth || 460;
  frame.height = obsSourceState?.dpsHeight || 260;
  if (reload || frame.src !== obsSourceState.dpsUrl) frame.src = obsSourceState.dpsUrl || "http://127.0.0.1:48921/dps";
}

async function loadObsSourceSettings() {
  renderObsSource(null);
  try {
    const result = await api.loadObsSource();
    if (result?.ok) renderObsSource(result.state);
  } catch {
    renderObsSource({ enabled: false, running: false, error: "OBS-Status konnte nicht geladen werden." });
  }
}

async function configureObsSource(enabled, profileId, display) {
  if (obsSettingsBusy) return;
  obsSettingsBusy = true;
  const button = document.getElementById("obs-enable-button");
  const select = document.getElementById("obs-profile-select");
  const options = document.getElementById("obs-visibility-options");
  button.disabled = true;
  select.disabled = true;
  options.disabled = true;
  try {
    const result = await api.configureObsSource({ enabled, profileId: profileId || select.value, display });
    if (result?.state) obsSourceState = result.state;
    if (!result?.ok) setNotice(t(language, result?.error || "OBS-Quelle konnte nicht aktualisiert werden."), "error");
    else if (display) renderObsPreview(true);
    else setNotice(t(language, enabled ? "OBS-Browser-Quelle wurde aktiviert." : "OBS-Browser-Quelle wurde gestoppt."), "success");
  } catch {
    setNotice(t(language, "OBS-Quelle konnte nicht aktualisiert werden."), "error");
  } finally {
    obsSettingsBusy = false;
    renderObsSource(null);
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

function renderSoulBindingRecommendation(item, className, details) {
  const title = document.getElementById("soul-binding-title");
  const source = document.getElementById("soul-binding-source");
  const status = document.getElementById("soul-binding-status");
  const list = document.getElementById("soul-binding-priority-list");
  const footnote = document.getElementById("soul-binding-footnote");
  const guide = getSoulBindingRecommendation(className, item.slotPosName, item.slotPos, language);
  const guideClass = guide.classGuide;
  const classLabel = guideClass ? (language === "de" ? guideClass.de : guideClass.en) : String(className || "—");
  const activeSource = guideClass?.source || soulBindingSource;
  const date = new Intl.DateTimeFormat(localeTag(language), { dateStyle: "medium", timeZone: "UTC" })
    .format(new Date(activeSource.updatedAt + "T12:00:00Z"));

  title.textContent = guideClass
    ? t(language, "Seelenbindung · {className}", { className: classLabel })
    : t(language, "Seelenbindungsempfehlung");
  source.textContent = guideClass?.source
    ? t(language, "PvE-Spielerdaten · {date} · {players} Spieler", { date: date, players: activeSource.sampleSize })
    : t(language, "PvE-Guide · {date}", { date: date });
  list.replaceChildren();
  footnote.replaceChildren();
  if (guideClass?.source) {
    footnote.append(document.createTextNode(t(language, "Brawler-PvE-Prioritäten zeigen häufige Bindungen von 652 Top-Spielern und mögliche Werte im Global-Client. Sie sind eine statistische Orientierung, keine BiS-Garantie. Quelle: ")));
    const sourceLink = document.createElement("a");
    sourceLink.href = guideClass.source.url;
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    sourceLink.textContent = t(language, "GamersTogether · Brawler-Seelenbindung");
    footnote.append(sourceLink);
  } else {
    footnote.textContent = t(language, "Wakayashi-PvE-Empfehlungen. Präzision und Kritischer Treffer nur bis zum jeweiligen Raid-Cap priorisieren; Schwellen können sich mit Updates ändern.");
  }

  if (guide.slot?.rollable === false) {
    status.textContent = t(language, "Dieser Ausrüstungsplatz ist laut Guide fest und kann nicht neu seelengebunden werden.");
    footnote.textContent = t(language, "Gürtel und Amulett haben laut Wakayashi keine neu rollbaren Seelenbindungen.");
    return;
  }
  if (!guideClass) {
    status.textContent = t(language, "Klasse „{className}“ nicht erkannt. Es werden keine Klassenwerte geraten.", { className: className || "—" });
    return;
  }
  if (!guide.slot) {
    status.textContent = t(language, "Für diesen Ausrüstungsplatz enthält der Guide keine bestätigte Empfehlung.");
    return;
  }

  if (!details) {
    status.textContent = t(language, "Klasse {className} und {slot} erkannt. Die Itemwerte werden mit den Empfehlungen abgeglichen, sobald der Profildienst sie liefert.", {
      className: classLabel,
      slot: language === "de" ? guide.slot.de : guide.slot.en
    });
  } else {
    const hasBindings = (Array.isArray(details.subStats) && details.subStats.length > 0)
      || (Array.isArray(details.subSkills) && details.subSkills.length > 0);
    status.textContent = hasBindings
      ? t(language, "Klasse und Ausrüstungsplatz erkannt. Die ausgelesenen Bindungszeilen sind unten markiert.")
      : t(language, "Das öffentliche Profil liefert für dieses Item keine auswertbaren Bindungszeilen. Die Empfehlungen bleiben sichtbar.");
  }

  for (const group of guide.groups) {
    const result = evaluateSoulBindingGroup(group, details);
    const row = document.createElement("article");
    row.className = "soul-binding-priority-row";
    row.dataset.state = result.state;

    const main = document.createElement("div");
    main.className = "soul-binding-priority-main";
    const rank = document.createElement("span");
    rank.className = "soul-binding-rank";
    rank.textContent = "P" + group.priority;
    rank.setAttribute("aria-label", t(language, "Priorität {number}", { number: group.priority }));
    const copy = document.createElement("div");
    copy.className = "soul-binding-priority-copy";
    const label = document.createElement("strong");
    label.textContent = group.label;
    copy.append(label);

    const options = document.createElement("div");
    options.className = "soul-binding-options";
    group.options.forEach(function(option, index) {
      if (index > 0 && group.kind !== "skills") {
        const separator = document.createElement("span");
        separator.className = "soul-binding-option-separator";
        separator.textContent = t(language, group.relation === "all" ? "und" : "oder");
        options.append(separator);
      }
      const chip = document.createElement("span");
      chip.className = "soul-binding-option";
      chip.textContent = language === "de" ? option.de : option.en;
      if (Number.isFinite(option.rank)) {
        const position = document.createElement("small");
        position.textContent = "#" + option.rank;
        chip.append(position);
      } else if (option.shareLabel || Number.isFinite(option.maxValue)) {
        const detail = document.createElement("small");
        const maxValue = Number.isFinite(option.maxValue)
          ? t(language, "Max. {value}", { value: numberFormat.format(option.maxValue) })
          : "";
        detail.textContent = [maxValue, option.shareLabel].filter(Boolean).join(" · ");
        chip.append(detail);
      }
      options.append(chip);
    });
    copy.append(options);
    main.append(rank, copy);

    const match = document.createElement("span");
    match.className = "soul-binding-match";
    match.textContent = result.state === "found"
      ? t(language, "Vorhanden")
      : result.state === "partial"
        ? t(language, "Teilweise")
      : result.state === "missing"
        ? t(language, "Fehlt")
        : t(language, "Keine Daten");
    row.append(main, match);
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
  const helpPanel = document.getElementById("soul-binding-help-panel");
  helpPanel.hidden = true;
  document.getElementById("soul-binding-help-toggle").setAttribute("aria-expanded", "false");
  title.dataset.noTranslate = "true";
  title.textContent = item.name;
  slot.textContent = [localizedEquipmentSlot(item.slotPosName), item.enchantLevel > 0 ? "+" + item.enchantLevel : ""].filter(Boolean).join(" · ");
  grade.textContent = item.grade || "Ausrüstung";
  document.getElementById("equipment-soul-bind").textContent = "";
  renderSoulBindingRecommendation(item, activeEntry()?.stats?.className, null);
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
      renderSoulBindingRecommendation(item, activeEntry()?.stats?.className, null);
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
    renderSoulBindingRecommendation(item, activeEntry()?.stats?.className, details);
    document.getElementById("equipment-soul-bind").textContent = details.soulBindRate ? "Seelenbindung · " + details.soulBindRate : "";
    state.textContent = "Angezeigte Werte stammen aus dem öffentlichen Charakterprofil.";
  } catch {
    if (requestToken === equipmentDetailRequestToken) {
      state.textContent = "Die Itemwerte konnten nicht geladen werden. Bitte später erneut versuchen.";
      renderSoulBindingRecommendation(item, activeEntry()?.stats?.className, null);
    }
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

function equipmentChangeKind(change) {
  if (!change.before) return { key: "added", label: "NEU" };
  if (!change.after) return { key: "removed", label: "ENTFERNT" };
  if (change.before.id !== change.after.id || change.before.name !== change.after.name) return { key: "replaced", label: "AUSGETAUSCHT" };
  return { key: "updated", label: "WERTE GEÄNDERT" };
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
  if (activeView !== "history" || document.hidden) return;
  const history = Array.isArray(entry?.history) ? entry.history : [];
  const identity = entry?.profile?.name
    ? [entry.profile.name, entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ")
    : "Wähle ein geladenes Profil aus.";
  const first = history[0] || null;
  const latest = history.at(-1) || null;
  const baseline = document.getElementById("history-baseline").value;
  const signature = JSON.stringify([
    language, activeProfileId, identity, history.length, first?.at, latest?.at,
    latest?.combatPower, latest?.gearScore, latest?.equipment, historyMetric, historyRange, baseline,
    new Date().toDateString()
  ]);
  if (signature === historyRenderSignature) return;
  historyRenderSignature = signature;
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
  renderHistorySlotProgress(history);
}

function renderHistorySlotProgress(history) {
  const list = document.getElementById("history-slot-progress");
  const empty = document.getElementById("history-slot-progress-empty");
  if (!list || !empty) return;
  list.replaceChildren();
  const firstSeen = new Map();
  const latestSeen = new Map();
  const changes = new Map();
  for (const snapshot of history) {
    if (!snapshot?.equipmentAvailable || !Array.isArray(snapshot.equipment)) continue;
    const current = new Map(snapshot.equipment.map(function(item, index) { return [historySlotKey(item, index), item]; }));
    for (const key of latestSeen.keys()) if (!current.has(key)) latestSeen.set(key, null);
    for (const [key, item] of current) {
      if (!firstSeen.has(key)) firstSeen.set(key, item);
      latestSeen.set(key, item);
    }
    if (latestSeen.size && snapshot !== history[0]) {
      const previousIndex = history.indexOf(snapshot) - 1;
      const previous = history[previousIndex];
      const delta = historyEquipmentChanges(previous, snapshot);
      for (const change of delta || []) {
        const key = historySlotKey(change.after || change.before || {}, changes.size);
        changes.set(key, (changes.get(key) || 0) + 1);
      }
    }
  }
  const entries = [...latestSeen.entries()];
  empty.hidden = entries.length > 0;
  for (const [key, latest] of entries) {
    const first = firstSeen.get(key) || latest;
    const row = document.createElement("article");
    row.className = "history-slot-progress-row";
    const label = document.createElement("strong");
    label.textContent = latest?.slotPosName || first?.slotPosName || "Ausrüstung";
    const before = document.createElement("span");
    before.textContent = first?.name || "Unbekanntes Item";
    const arrow = document.createElement("b");
    arrow.textContent = "→";
    const after = document.createElement("span");
    after.textContent = latest?.name || "Nicht ausgerüstet";
    const meta = document.createElement("small");
    const count = changes.get(key) || 0;
    meta.textContent = (count ? count + (count === 1 ? " bestätigte Änderung" : " bestätigte Änderungen") : "Keine gespeicherte Änderung")
      + (latest?.itemLevel !== null && latest?.itemLevel !== undefined ? " · Item-Level " + numberFormat.format(latest.itemLevel) : "")
      + (latest?.grade ? " · " + latest.grade : "")
      + (latest?.enchantLevel > 0 ? " · +" + latest.enchantLevel : "");
    row.append(label, before, arrow, after, meta);
    list.append(row);
  }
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
  const cutoff = historyRange === "all" ? 0 : Date.now() - Number(historyRange) * 24 * 60 * 60 * 1000;
  const values = history.filter(function(snapshot) {
    return Number.isFinite(snapshot[metric]) && Number.isFinite(snapshot.at) && snapshot.at >= cutoff;
  }).filter(function(_snapshot, index, all) {
    // At most 365 points, spread over the whole range.
    return all.length <= 365 || index === all.length - 1 || Math.floor(index * 364 / all.length) !== Math.floor((index - 1) * 364 / all.length);
  });
  const rangeLabel = historyRange === "all" ? "gesamter Verlauf" : "letzte " + historyRange + " Tage";
  document.getElementById("history-chart-count").textContent = values.length + (values.length === 1 ? " Stand · " : " Stände · ") + rangeLabel;
  svg.replaceChildren();
  empty.hidden = values.length > 0;
  empty.textContent = history.length
    ? "Für " + rangeLabel + " liegen noch keine gespeicherten Werte vor. Wähle einen längeren Zeitraum."
    : "Nach erfolgreichen Profilabrufen erscheinen hier die Veränderungen.";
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
  const accent = metric === "combatPower" ? "#83e3f2" : "#edca7d";
  for (let index = 0; index <= 3; index += 1) {
    const y = top + (bottom - top) * index / 3;
    const value = high - (high - low) * index / 3;
    svg.append(svgElement("line", { x1: left, y1: y, x2: right, y2: y, class: "chart-grid", stroke: "rgba(136,169,193,.2)", "stroke-width": 1 }));
    const labelNode = svgElement("text", { x: left - 8, y: y + 3, class: "chart-label", fill: "#91a7b9", "font-size": 10, "font-family": "Segoe UI, Arial, sans-serif", "text-anchor": "end" });
    labelNode.textContent = numberFormat.format(Math.round(value));
    svg.append(labelNode);
  }
  const points = values.map(function(snapshot, index) {
    const x = values.length === 1 ? (left + right) / 2 : left + (right - left) * index / (values.length - 1);
    const y = bottom - (snapshot[metric] - low) / (high - low) * (bottom - top);
    return { x: x, y: y, snapshot: snapshot };
  });
  if (points.length > 1) {
    svg.append(svgElement("path", {
      d: points.map(function(point, index) { return (index === 0 ? "M " : "L ") + point.x.toFixed(1) + " " + point.y.toFixed(1); }).join(" "),
      class: "chart-line",
      fill: "none",
      stroke: accent,
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      style: "fill:none;stroke:" + accent + ";stroke-width:3;stroke-linecap:round;stroke-linejoin:round"
    }));
  }
  for (const point of points) {
    const circle = svgElement("circle", {
      cx: point.x,
      cy: point.y,
      r: points.length > 14 ? 3 : 4,
      class: "chart-point",
      fill: "#0a1a28",
      stroke: accent,
      "stroke-width": 2
    });
    const title = svgElement("title");
    title.textContent = formatHistoryTime(point.snapshot.at) + " · " + label + " " + numberFormat.format(point.snapshot[metric]);
    circle.append(title);
    svg.append(circle);
  }
  document.getElementById("history-chart-oldest").textContent = formatHistoryTime(values[0].at);
  document.getElementById("history-chart-newest").textContent = formatHistoryTime(values[values.length - 1].at);
}

function historyQuickIndex(history, days) {
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - days + 1);
  const cutoffMs = cutoff.getTime();
  if (!history.length || history.at(-1).at < cutoffMs) return -1;
  for (let index = history.length - 2; index >= 0; index -= 1) {
    if (history[index].at < cutoffMs) return index;
  }
  return -1;
}

function renderHistoryComparison(history) {
  const select = document.getElementById("history-baseline");
  const metrics = document.getElementById("history-compare-metrics");
  const results = document.getElementById("history-equipment-diff");
  const sameProfile = historyComparisonProfileId === activeProfileId;
  const previousSnapshot = sameProfile ? select.selectedOptions[0]?.dataset.snapshotAt : undefined;
  historyComparisonProfileId = activeProfileId;
  if (!sameProfile) historyQuickDays = null;
  const quickIndex = historyQuickDays === null ? -1 : historyQuickIndex(history, historyQuickDays);
  if (quickIndex === -1) historyQuickDays = null;
  for (const button of document.querySelectorAll("[data-history-days]")) {
    const days = Number(button.dataset.historyDays);
    button.disabled = historyQuickIndex(history, days) === -1;
    button.setAttribute("aria-pressed", String(days === historyQuickDays));
  }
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
    option.dataset.snapshotAt = String(snapshot.at);
    option.textContent = formatHistoryTime(snapshot.at) + " · CP " + numberFormat.format(snapshot.combatPower || 0);
    select.append(option);
  }
  const retainedSelection = Array.from(select.options).find(function(option) { return option.dataset.snapshotAt === previousSnapshot; });
  select.value = quickIndex >= 0 ? String(quickIndex) : retainedSelection?.value ?? String(latestIndex - 1);
  const baseline = history[Number(select.value)];
  const latest = history[latestIndex];
  const combatDelta = Number.isFinite(baseline.combatPower) && Number.isFinite(latest.combatPower)
    ? formatHistoryDelta(latest.combatPower - baseline.combatPower) : "—";
  const gearDelta = Number.isFinite(baseline.gearScore) && Number.isFinite(latest.gearScore)
    ? formatHistoryDelta(latest.gearScore - baseline.gearScore) : "—";
  metrics.textContent = t(language, "{combat} Kampfkraft · {gear} Item-Level seit {date}", {
    combat: combatDelta, gear: gearDelta, date: formatHistoryTime(baseline.at)
  });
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
  metrics.textContent += " · " + changes.length + (changes.length === 1 ? " Ausrüstungsänderung" : " Ausrüstungsänderungen");
  for (const change of changes) {
    const row = document.createElement("div");
    const changeKind = equipmentChangeKind(change);
    row.className = "history-diff-row change-" + changeKind.key;
    const slotGroup = document.createElement("div");
    slotGroup.className = "history-diff-slot-group";
    const slot = document.createElement("span");
    slot.className = "history-diff-slot";
    slot.textContent = localizedEquipmentSlot(change.slotPosName);
    const badge = document.createElement("span");
    badge.className = "history-change-badge";
    badge.textContent = changeKind.label;
    slotGroup.append(slot, badge);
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
    row.append(slotGroup, items);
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
  name.dataset.noTranslate = "true";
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

function renderProfileComparison() {
  if (activeView !== "compare" || document.hidden) return;
  const leftSelect = document.getElementById("compare-profile-a");
  const rightSelect = document.getElementById("compare-profile-b");
  if (!leftSelect || !rightSelect) return;
  const profiles = settings?.profiles || [];
  const validIds = new Set(profiles.map(function(entry) { return entry.id; }));
  if (!validIds.has(compareProfileA)) compareProfileA = activeProfileId || profiles[0]?.id || "";
  if (!validIds.has(compareProfileB) || compareProfileB === compareProfileA) {
    compareProfileB = profiles.find(function(entry) { return entry.id !== compareProfileA; })?.id || "";
  }
  const signature = JSON.stringify([
    language, compareProfileA, compareProfileB,
    profiles.map(function(entry) {
      return [entry.id, entry.label, entry.profile, entry.fetchedAt, entry.stats];
    })
  ]);
  if (signature === compareRenderSignature) return;
  compareRenderSignature = signature;
  for (const select of [leftSelect, rightSelect]) {
    const previous = select === leftSelect ? compareProfileA : compareProfileB;
    select.replaceChildren();
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "Profil auswählen";
    select.append(empty);
    for (const entry of profiles) {
      const option = document.createElement("option");
      option.value = entry.id;
      option.textContent = [entry.profile.name || entry.label, entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ");
      select.append(option);
    }
    select.value = validIds.has(previous) ? previous : "";
  }
  leftSelect.disabled = profiles.length === 0;
  rightSelect.disabled = profiles.length < 2;
  const status = document.getElementById("profile-compare-status");
  const statsArea = document.getElementById("profile-compare-stats");
  const equipmentArea = document.getElementById("profile-compare-equipment");
  statsArea.replaceChildren();
  equipmentArea.replaceChildren();
  const left = profiles.find(function(entry) { return entry.id === leftSelect.value; });
  const right = profiles.find(function(entry) { return entry.id === rightSelect.value; });
  if (profiles.length < 2) {
    status.textContent = "Lege über „＋ Profil“ ein zweites Charakterprofil an, um Werte und Ausrüstung zu vergleichen.";
    return;
  }
  if (!left || !right) {
    status.textContent = "Wähle zwei gespeicherte Charakterprofile aus.";
    return;
  }
  if (!left.stats || !right.stats) {
    const missing = [!left.stats ? left.profile.name || left.label : "", !right.stats ? right.profile.name || right.label : ""].filter(Boolean).join(" und ");
    status.textContent = "Für " + missing + " liegt noch kein erfolgreicher Profilabruf vor. Lade diese Profile zuerst in der Übersicht.";
    return;
  }
  status.textContent = "Verglichen werden zuletzt erfolgreich gespeicherte öffentliche Profilstände. Aktualisiert: " +
    [left.fetchedAt ? formatHistoryTime(left.fetchedAt) : "—", right.fetchedAt ? formatHistoryTime(right.fetchedAt) : "—"].join(" · ");
  for (const [label, entry] of [["CHARAKTER A", left], ["CHARAKTER B", right]]) {
    const card = document.createElement("article");
    card.className = "profile-compare-card";
    const eyebrow = document.createElement("span");
    eyebrow.className = "section-label";
    eyebrow.textContent = label;
    const name = document.createElement("h4");
    name.dataset.noTranslate = "true";
    name.textContent = entry.profile.name || entry.label;
    const server = document.createElement("small");
    server.textContent = [localizedClassName(entry.stats.className, language), entry.stats.level > 0 ? "Level " + entry.stats.level : "", entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ");
    server.title = entry.fetchedAt ? t(language, "Letzter erfolgreicher Abruf: {date}.", { date: formatHistoryTime(entry.fetchedAt) }) : "";
    const metrics = document.createElement("div");
    metrics.className = "profile-compare-values";
    for (const metric of [
      { label: "KAMPFKRAFT", value: entry.stats.combatPower, type: "combat" },
      { label: "ITEM-LEVEL", value: entry.stats.gearScore, type: "gear" }
    ]) {
      const value = document.createElement("div");
      value.className = "profile-compare-value " + metric.type;
      const valueLabel = document.createElement("span");
      valueLabel.textContent = metric.label;
      const strong = document.createElement("strong");
      strong.textContent = Number.isFinite(metric.value) ? numberFormat.format(metric.value) : "—";
      value.append(valueLabel, strong);
      metrics.append(value);
    }
    card.append(eyebrow, name, server, metrics);
    statsArea.append(card);
  }
  const deltaCard = document.createElement("article");
  deltaCard.className = "profile-compare-delta";
  const deltaTitle = document.createElement("span");
  deltaTitle.className = "section-label";
  deltaTitle.textContent = "UNTERSCHIED A − B";
  const deltaCP = document.createElement("strong");
  deltaCP.textContent = Number.isFinite(left.stats.combatPower) && Number.isFinite(right.stats.combatPower)
    ? formatHistoryDelta(left.stats.combatPower - right.stats.combatPower) + " CP" : "CP —";
  const deltaIL = document.createElement("strong");
  deltaIL.textContent = Number.isFinite(left.stats.gearScore) && Number.isFinite(right.stats.gearScore)
    ? formatHistoryDelta(left.stats.gearScore - right.stats.gearScore) + " IL" : "IL —";
  deltaCard.append(deltaTitle, deltaCP, deltaIL);
  statsArea.append(deltaCard);
  const changes = historyEquipmentChanges(left.stats, right.stats);
  if (changes === null) {
    const note = document.createElement("p");
    note.className = "history-empty";
    note.textContent = "Der Profildienst hat die Ausrüstung nicht für beide Charaktere geliefert. Die Werte oben bleiben vergleichbar.";
    equipmentArea.append(note);
  } else if (!changes.length) {
    const note = document.createElement("p");
    note.className = "history-empty";
    note.textContent = "Die aktuell gelieferten Ausrüstungsteile sind gleich.";
    equipmentArea.append(note);
  } else {
    for (const change of changes) {
      const row = document.createElement("div");
      row.className = "history-diff-row";
      const slot = document.createElement("span");
      slot.className = "history-diff-slot";
      slot.textContent = localizedEquipmentSlot(change.slotPosName);
      const items = document.createElement("div");
      items.className = "history-diff-items";
      if (change.before) appendHistoryItem(items, change.before);
      else { const empty = document.createElement("span"); empty.className = "history-diff-meta"; empty.textContent = "Nicht ausgerüstet"; items.append(empty); }
      const arrow = document.createElement("b");
      arrow.className = "history-diff-arrow";
      arrow.textContent = "↔";
      items.append(arrow);
      if (change.after) appendHistoryItem(items, change.after);
      else { const empty = document.createElement("span"); empty.className = "history-diff-meta"; empty.textContent = "Nicht ausgerüstet"; items.append(empty); }
      row.append(slot, items);
      equipmentArea.append(row);
    }
  }
}

function renderProfileWorkspace(forceLoad) {
  if (activeView !== "workspace" || document.hidden) return;
  const entry = activeEntry();
  const signature = JSON.stringify([
    language, entry?.id, entry?.profile, entry?.notes, entry?.equipmentGoals
  ]);
  if (!forceLoad && signature === workspaceRenderSignature) return;
  workspaceRenderSignature = signature;
  const identity = document.getElementById("workspace-identity");
  identity.textContent = entry?.profile?.name
    ? [entry.profile.name, entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ")
    : "Lege ein Profil an und lade den Charakter, um Ziele und Notizen zuzuordnen.";
  if (forceLoad || document.getElementById("profile-notes").dataset.profileId !== (entry?.id || "")) {
    const notes = document.getElementById("profile-notes");
    notes.value = entry?.notes || "";
    notes.dataset.profileId = entry?.id || "";
  }
  const notes = document.getElementById("profile-notes");
  document.getElementById("notes-count").textContent = notes.value.length + " / 5000";
  const list = document.getElementById("equipment-goals-list");
  const empty = document.getElementById("equipment-goals-empty");
  list.replaceChildren();
  const goals = Array.isArray(entry?.equipmentGoals) ? entry.equipmentGoals : [];
  empty.hidden = goals.length > 0;
  for (const goal of goals) {
    const row = document.createElement("li");
    row.className = "equipment-goal-row" + (goal.done ? " done" : "");
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = goal.done === true;
    check.setAttribute("aria-label", "Ziel erledigt: " + goal.text);
    check.addEventListener("change", function() { void updateEquipmentGoal(goal.id, { done: check.checked }); });
    const text = document.createElement("span");
    text.dataset.noTranslate = "true";
    text.textContent = goal.text;
    label.append(check, text);
    if (goal.target) {
      const currentItems = Array.isArray(entry?.stats?.equipment) ? entry.stats.equipment : [];
      const equipped = currentItems.some(function(item) {
        return goal.target.slotPos !== null && goal.target.slotPos !== undefined
          ? item.slotPos === goal.target.slotPos && (String(item.id || "") === goal.target.itemId || String(item.name || "") === goal.target.itemName)
          : String(item.name || "") === goal.target.itemName;
      });
      const target = document.createElement("small");
      target.className = "equipment-goal-target";
      target.textContent = (equipped ? t(language, "Ausgerüstet") : t(language, "Ziel offen")) + " · " + (goal.target.slotPosName || t(language, "Ausrüstung"))
        + " · " + (goal.target.itemName || goal.text)
        + (goal.target.enchantLevel > 0 ? " +" + goal.target.enchantLevel : "")
        + (goal.target.grade ? " · " + goal.target.grade : "");
      row.classList.toggle("target-equipped", equipped);
      label.append(target);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "profile-delete-button";
    remove.textContent = "×";
    remove.title = "Ziel entfernen";
    remove.setAttribute("aria-label", "Ziel entfernen: " + goal.text);
    remove.addEventListener("click", function() { void updateEquipmentGoal(goal.id, null); });
    row.append(label, remove);
    list.append(row);
  }
  renderGearPlanner(entry);
}

function renderGearPlanner(entry) {
  const referenceSelect = document.getElementById("gear-plan-reference");
  const itemSelect = document.getElementById("gear-plan-item");
  const addButton = document.getElementById("gear-plan-add");
  const status = document.getElementById("gear-plan-status");
  const preview = document.getElementById("gear-plan-preview");
  if (!referenceSelect || !itemSelect || !addButton || !status || !preview) return;
  const currentClass = String(entry?.stats?.className || "").trim().toLocaleLowerCase();
  const eligible = (settings?.profiles || []).filter(function(candidate) {
    const candidateClass = String(candidate.stats?.className || "").trim().toLocaleLowerCase();
    return candidate.id !== entry?.id && currentClass && candidateClass === currentClass
      && Array.isArray(candidate.stats?.equipment) && candidate.stats.equipment.length;
  });
  const previousReference = referenceSelect.value;
  referenceSelect.replaceChildren();
  const referenceEmpty = document.createElement("option");
  referenceEmpty.value = "";
  referenceEmpty.textContent = eligible.length ? t(language, "Referenzprofil wählen") : t(language, "Kein passendes Profil mit Ausrüstung");
  referenceSelect.append(referenceEmpty);
  for (const candidate of eligible) {
    const option = document.createElement("option");
    option.value = candidate.id;
    option.textContent = [candidate.profile?.name || candidate.label, candidate.profile?.server].filter(Boolean).join(" · ");
    referenceSelect.append(option);
  }
  const selectedReference = eligible.find(function(candidate) { return candidate.id === previousReference; }) || eligible[0] || null;
  referenceSelect.value = selectedReference?.id || "";
  const previousItem = itemSelect.value;
  itemSelect.replaceChildren();
  const itemEmpty = document.createElement("option");
  itemEmpty.value = "";
  itemEmpty.textContent = selectedReference ? t(language, "Item als Ziel wählen") : t(language, "Keine Itemdaten verfügbar");
  itemSelect.append(itemEmpty);
  const items = selectedReference?.stats?.equipment || [];
  items.forEach(function(item, index) {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = (item.slotPosName || t(language, "Ausrüstung")) + " · " + (item.name || t(language, "Unbekanntes Item"))
      + (item.enchantLevel > 0 ? " +" + item.enchantLevel : "")
      + (item.grade ? " · " + item.grade : "");
    itemSelect.append(option);
  });
  itemSelect.value = items[Number(previousItem)] ? previousItem : "";
  status.textContent = eligible.length
    ? t(language, "Referenz sind echte Ausrüstungsdaten eines gespeicherten Charakters derselben Klasse. Das ist ein Vergleich, keine automatische BiS-Empfehlung.")
    : currentClass ? t(language, "Für eine belastbare Item-Referenz wird ein anderes gespeichertes Profil derselben Klasse mit geladenen Ausrüstungsdaten benötigt.")
      : t(language, "Die Charakterklasse ist noch nicht sicher bekannt. Ein Klassenvergleich ist deshalb nicht verfügbar.");
  addButton.disabled = !selectedReference || !items.length || !entry?.id;
  preview.replaceChildren();
  const item = itemSelect.value !== "" ? (items[Number(itemSelect.value)] || null) : null;
  if (item) {
    const line = document.createElement("span");
    line.textContent = [item.slotPosName, item.name, item.grade, item.itemLevel ? "Item-Level " + numberFormat.format(item.itemLevel) : "", item.enchantLevel > 0 ? "+" + item.enchantLevel : ""].filter(Boolean).join(" · ");
    preview.append(line);
  }
}

function renderProfileChangeFeed() {
  const list = document.getElementById("profile-change-feed");
  const empty = document.getElementById("profile-change-feed-empty");
  const count = document.getElementById("profile-change-feed-count");
  if (!list || !empty || !count) return;
  const changes = [];
  for (const entry of settings?.profiles || []) {
    const history = Array.isArray(entry.history) ? entry.history : [];
    for (let index = 1; index < history.length; index += 1) {
      const previous = history[index - 1];
      const current = history[index];
      const equipment = historyEquipmentChanges(previous, current) || [];
      const values = [];
      if (Number.isFinite(previous.combatPower) && Number.isFinite(current.combatPower) && previous.combatPower !== current.combatPower) values.push("Kampfkraft " + formatHistoryDelta(current.combatPower - previous.combatPower));
      if (Number.isFinite(previous.gearScore) && Number.isFinite(current.gearScore) && previous.gearScore !== current.gearScore) values.push("Item-Level " + formatHistoryDelta(current.gearScore - previous.gearScore));
      if (equipment.length) values.push(equipment.length + (equipment.length === 1 ? " Ausrüstungsplatz geändert" : " Ausrüstungsplätze geändert"));
      if (!values.length) continue;
      changes.push({ entry: entry, at: current.at, values: values, equipment: equipment });
    }
  }
  changes.sort(function(a, b) { return Number(b.at || 0) - Number(a.at || 0); });
  const visible = changes.slice(0, 12);
  list.replaceChildren();
  empty.hidden = visible.length > 0;
  count.textContent = visible.length + " " + t(language, visible.length === 1 ? "ÄNDERUNG" : "ÄNDERUNGEN");
  for (const change of visible) {
    const row = document.createElement("article");
    row.className = "profile-change-feed-row";
    const heading = document.createElement("strong");
    heading.textContent = (change.entry.profile?.name || change.entry.label || "Profil") + " · " + formatHistoryTime(change.at);
    heading.dataset.noTranslate = "true";
    const detail = document.createElement("span");
    const item = change.equipment[0];
    detail.textContent = change.values.join(" · ") + (item ? " · " + (item.slotPosName || "Ausrüstung") + ": " + (item.after?.name || item.before?.name || "Unbekannt") : "");
    detail.dataset.noTranslate = "true";
    row.append(heading, detail);
    list.append(row);
  }
}

async function saveWorkspace(notesValue, goalsValue) {
  if (!activeProfileId) return false;
  const result = await api.saveProfileWorkspace(activeProfileId, notesValue, goalsValue);
  if (!result.ok) {
    setNotice(result.error || "Ziele und Notizen konnten nicht gespeichert werden.", "error");
    return false;
  }
  settings = result.settings;
  renderProfiles();
  renderProfileWorkspace(true);
  setNotice("Ziele und Notizen wurden lokal gespeichert.", "success");
  return true;
}

async function updateEquipmentGoal(goalId, patch) {
  const entry = activeEntry();
  if (!entry) return;
  const goals = (entry.equipmentGoals || []).flatMap(function(goal) {
    if (goal.id !== goalId) return [goal];
    return patch ? [{ ...goal, ...patch }] : [];
  });
  await saveWorkspace(document.getElementById("profile-notes").value, goals);
}

function showProfileChange(update) {
  const change = update?.historyChange;
  if (!change || change.firstSnapshot || (!change.changes?.length && !change.equipmentChanges?.length)) return;
  const entry = update.entry;
  const title = document.createElement("strong");
  title.textContent = t(language, "Charakter geändert · {name}", { name: entry.profile.name || entry.label });
  const body = document.createElement("div");
  body.className = "history-toast-details";
  for (const item of change.changes || []) {
    const metric = document.createElement("span");
    metric.textContent = item.label + " " + formatHistoryDelta(item.delta);
    body.append(metric);
  }
  for (const item of (change.equipmentChanges || []).slice(0, 3)) {
    const row = document.createElement("span");
    const slot = t(language, item.slotPosName || "Ausrüstung");
    const before = item.before ? item.before.name + (item.before.enchantLevel ? " +" + item.before.enchantLevel : "") : t(language, "Nicht ausgerüstet");
    const after = item.after ? item.after.name + (item.after.enchantLevel ? " +" + item.after.enchantLevel : "") : t(language, "Nicht ausgerüstet");
    row.textContent = slot + ": " + before + " → " + after;
    row.dataset.noTranslate = "true";
    body.append(row);
  }
  if ((change.equipmentChanges || []).length > 3) {
    const more = document.createElement("span");
    more.textContent = t(language, "+ {count} weitere Ausrüstungsänderungen", { count: change.equipmentChanges.length - 3 });
    body.append(more);
  }
  const toast = document.createElement("div");
  toast.className = "event-toast history-toast";
  toast.append(title, body);
  const region = document.getElementById("toast-region");
  region.append(toast);
  setTimeout(function() { toast.classList.add("leaving"); setTimeout(function() { toast.remove(); }, 280); }, 6500);
}

function renderProfiles() {
  const list = document.getElementById("profiles-list");
  const profiles = settings?.profiles || [];
  const listSignature = JSON.stringify([
    language, activeProfileId,
    profiles.map(function(entry) {
      return [entry.id, entry.label, entry.profile?.name, entry.profile?.server, entry.profile?.region];
    })
  ]);
  if (listSignature !== profileListRenderSignature) {
    profileListRenderSignature = listSignature;
    list.replaceChildren();
    for (const entry of profiles) {
      const row = document.createElement("div");
      row.className = "profile-row" + (entry.id === activeProfileId ? " active" : "") + (settings.profiles.length === 1 ? " single" : "");
      const choose = document.createElement("button");
      choose.type = "button";
      choose.className = "profile-select-button";
      choose.title = "Profil auswählen";
      const title = document.createElement("strong");
      title.textContent = entry.profile.name || entry.label || "Neues Profil";
      title.dataset.noTranslate = "true";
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
  renderCharactersOverview();
  renderProfileComparison();
}

function renderCharactersOverview() {
  if (activeView !== "characters" || document.hidden) return;
  const grid = document.getElementById("characters-overview-grid");
  const empty = document.getElementById("characters-overview-empty");
  if (!grid || !empty) return;
  const profiles = settings?.profiles || [];
  const signature = JSON.stringify([
    language, activeProfileId,
    profiles.map(function(entry) {
      const stats = entry.stats;
      return [entry.id, entry.label, entry.profile?.name, entry.profile?.server, entry.profile?.region,
        entry.fetchedAt, profileFetchStates.get(entry.id), stats?.combatPower, stats?.gearScore,
        stats?.className, stats?.level, entry.history?.length, entry.history?.at(-1)?.at, entry.history?.at(-1)?.equipment];
    })
  ]);
  if (signature === charactersOverviewRenderSignature) return;
  charactersOverviewRenderSignature = signature;
  grid.replaceChildren();
  empty.hidden = profiles.length > 0;
  for (const entry of profiles) {
    const stats = entry.stats;
    const card = document.createElement("article");
    card.className = "character-overview-card" + (entry.id === activeProfileId ? " active" : "");
    const heading = document.createElement("div");
    heading.className = "character-overview-heading";
    const avatar = document.createElement("div");
    avatar.className = "character-overview-avatar";
    const iconName = resolveClassIcon(stats?.className);
    if (iconName) {
      const icon = document.createElement("img");
      icon.src = "../assets/aion2/" + iconName;
      icon.alt = "";
      avatar.append(icon);
    } else {
      avatar.textContent = String(entry.profile.name || entry.label || "?").slice(0, 1).toLocaleUpperCase();
    }
    const identity = document.createElement("div");
    identity.className = "character-overview-identity";
    const name = document.createElement("strong");
    name.textContent = entry.profile.name || entry.label || t(language, "Neues Profil");
    name.dataset.noTranslate = "true";
    const server = document.createElement("span");
    server.textContent = [entry.profile.server || t(language, "Server nicht angegeben"), String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ");
    identity.append(name, server);
    const status = document.createElement("span");
    const fetchState = profileFetchStates.get(entry.id);
    const ageMs = Number(entry.fetchedAt) > 0 ? Math.max(0, Date.now() - Number(entry.fetchedAt)) : Infinity;
    const stale = ageMs > Math.max(1, Number(entry.profile.refreshMinutes) || 5) * 2 * 60_000;
    status.className = "character-overview-status";
    status.dataset.state = fetchState === "loading" ? "loading" : fetchState === "error" ? "error" : !Number.isFinite(ageMs) ? "unknown" : stale ? "stale" : "fresh";
    status.textContent = fetchState === "loading" ? t(language, "Wird aktualisiert")
      : fetchState === "error" ? t(language, "Abruf fehlgeschlagen")
        : !Number.isFinite(ageMs) ? t(language, "Noch kein Abruf")
          : stale ? t(language, "Daten veraltet") : t(language, "Aktuell");
    heading.append(avatar, identity, status);
    const values = document.createElement("div");
    values.className = "character-overview-values";
    for (const item of [
      { label: t(language, "Kampfkraft"), value: stats && Number.isFinite(stats.combatPower) ? numberFormat.format(stats.combatPower) : "—", type: "combat" },
      { label: t(language, "Item-Level"), value: stats && Number.isFinite(stats.gearScore) ? numberFormat.format(stats.gearScore) : "—", type: "gear" }
    ]) {
      const metric = document.createElement("div");
      metric.className = "character-overview-metric " + item.type;
      const label = document.createElement("span");
      label.textContent = item.label;
      const value = document.createElement("strong");
      value.textContent = item.value;
      metric.append(label, value);
      values.append(metric);
    }
    const meta = document.createElement("div");
    meta.className = "character-overview-meta";
    const classInfo = stats ? [localizedClassName(stats.className, language), Number(stats.level) > 0 ? t(language, "Level {level}", { level: stats.level }) : ""].filter(Boolean).join(" · ") : t(language, "Noch keine Profildaten");
    const updated = entry.fetchedAt ? t(language, "Letzter Abruf · {date}", { date: historyDateFormat.format(new Date(entry.fetchedAt)) }) : t(language, "Letzter Abruf · noch keiner");
    meta.textContent = classInfo + "\n" + updated;
    meta.style.whiteSpace = "pre-line";
    meta.dataset.noTranslate = "true";
    const actions = document.createElement("div");
    actions.className = "character-overview-actions";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "secondary-button";
    open.textContent = t(language, "Profil öffnen");
    open.addEventListener("click", async function() {
      if (entry.id !== activeProfileId) await activateProfile(entry.id);
      document.getElementById("overview-tab").click();
    });
    const refresh = document.createElement("button");
    refresh.type = "button";
    refresh.className = "secondary-button";
    refresh.textContent = t(language, "Aktualisieren");
    refresh.disabled = fetchState === "loading" || !entry.profile.name;
    refresh.addEventListener("click", function() {
      if (entry.id === activeProfileId) void refreshProfile(false);
      else void refreshStoredProfile(entry.id);
    });
    actions.append(open, refresh);
    card.append(heading, values, meta, actions);
    grid.append(card);
  }
  renderProfileChangeFeed();
}

function loadProfileForm(entry) {
  activeLookupError = "";
  lastLookupResult = null;
  const profile = entry?.profile || {};
  nameField.value = profile.name || "";
  serverField.value = profile.server || "";
  regionField.value = profile.region || "eu";
  refreshField.value = String(profile.refreshMinutes || 5);
  const activeProfileLabel = document.getElementById("active-profile-label");
  if (profile.name) activeProfileLabel.dataset.noTranslate = "true";
  else delete activeProfileLabel.dataset.noTranslate;
  activeProfileLabel.textContent = profile.name
    ? [profile.name, profile.server, String(profile.region || "eu").toUpperCase()].filter(Boolean).join(" · ")
    : "Kein Profil ausgewählt";
  renderHistory(entry);
  renderProfileWorkspace(true);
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

function profileRefreshMinutes(profile) {
  return [1, 5, 10, 15].includes(Number(profile?.refreshMinutes)) ? Number(profile.refreshMinutes) : 5;
}

function profileRefreshSignature(profile) {
  return JSON.stringify([
    String(profile?.name || "").trim().toLocaleLowerCase(),
    String(profile?.server || "").trim().toLocaleLowerCase(),
    String(profile?.region || "eu"),
    profileRefreshMinutes(profile)
  ]);
}

function scheduleAutoRefresh() {
  if (profileRefreshTimeout) clearTimeout(profileRefreshTimeout);
  profileRefreshTimeout = null;
  if (profileRefreshCycleBusy) return;
  const nextDeadline = Math.min(...profileRefreshDeadlines.values());
  if (!Number.isFinite(nextDeadline)) return;
  profileRefreshTimeout = setTimeout(function() {
    profileRefreshTimeout = null;
    void runAutoRefreshCycle();
  }, Math.max(50, nextDeadline - Date.now()));
}

async function runAutoRefreshCycle() {
  if (profileRefreshCycleBusy) return;
  const now = Date.now();
  const dueIds = Array.from(profileRefreshDeadlines.entries())
    .filter(function(entry) { return entry[1] <= now; })
    .map(function(entry) { return entry[0]; });
  if (!dueIds.length) {
    scheduleAutoRefresh();
    return;
  }

  profileRefreshCycleBusy = true;
  try {
    for (let index = 0; index < dueIds.length; index += 1) {
      const profileId = dueIds[index];
      const entry = settings?.profiles?.find(function(item) { return item.id === profileId; });
      if (!entry) {
        profileRefreshDeadlines.delete(profileId);
        profileRefreshConfigurations.delete(profileId);
        continue;
      }
      const profile = profileId === activeProfileId ? selectedProfile() : entry.profile;
      if (!profile?.name) {
        profileRefreshDeadlines.delete(profileId);
        profileRefreshConfigurations.delete(profileId);
        continue;
      }
      if (profileId === activeProfileId && lookupBusy) {
        profileRefreshDeadlines.set(profileId, Date.now() + 10_000);
        continue;
      }

      try {
        if (profileId === activeProfileId) await refreshProfile(false);
        else await refreshStoredProfile(profileId);
      } catch {}

      const latestEntry = settings?.profiles?.find(function(item) { return item.id === profileId; });
      const latestProfile = profileId === activeProfileId ? selectedProfile() : latestEntry?.profile || profile;
      profileRefreshConfigurations.set(profileId, profileRefreshSignature(latestProfile));
      profileRefreshDeadlines.set(profileId, Date.now() + profileRefreshMinutes(latestProfile) * 60_000);
      if (index < dueIds.length - 1) await new Promise(function(resolve) { setTimeout(resolve, 1200); });
    }
  } finally {
    profileRefreshCycleBusy = false;
    scheduleAutoRefresh();
  }
}

function startAutoRefresh() {
  const profiles = settings?.profiles || [];
  const now = Date.now();
  const retainedIds = new Set();
  profiles.forEach(function(entry, index) {
    const profile = entry.id === activeProfileId ? selectedProfile() : entry.profile;
    if (!profile?.name) return;
    retainedIds.add(entry.id);
    const signature = profileRefreshSignature(profile);
    if (profileRefreshConfigurations.get(entry.id) !== signature || !profileRefreshDeadlines.has(entry.id)) {
      profileRefreshConfigurations.set(entry.id, signature);
      profileRefreshDeadlines.set(entry.id, now + profileRefreshMinutes(profile) * 60_000 + Math.min(index, 8) * 12_000);
    }
  });
  for (const profileId of profileRefreshDeadlines.keys()) {
    if (!retainedIds.has(profileId)) {
      profileRefreshDeadlines.delete(profileId);
      profileRefreshConfigurations.delete(profileId);
    }
  }
  scheduleAutoRefresh();
}

async function refreshStoredProfile(profileId) {
  if (backgroundRefreshIds.has(profileId)) return;
  const entry = settings?.profiles?.find(function(item) { return item.id === profileId; });
  if (!entry?.profile?.name) return;
  backgroundRefreshIds.add(profileId);
  profileFetchStates.set(profileId, "loading");
  renderCharactersOverview();
  try {
    const result = await api.lookupCharacter(profileId, entry.profile);
    if (result.ok) {
      settings = result.settings;
      profileFetchStates.set(profileId, "success");
    } else profileFetchStates.set(profileId, "error");
  } catch { profileFetchStates.set(profileId, "error"); }
  finally {
    backgroundRefreshIds.delete(profileId);
    renderCharactersOverview();
  }
}

async function refreshAllProfiles() {
  const button = document.getElementById("characters-refresh-all");
  button.disabled = true;
  try {
    for (const entry of settings?.profiles || []) {
      if (entry.profile?.name) await refreshStoredProfile(entry.id);
    }
    settings = await api.loadSettings();
    renderProfiles();
  } finally { button.disabled = false; }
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

function actionableLookupMessage(result) {
  const germanDetails = result?.error || "Das Profil konnte nicht geladen werden.";
  const nextSteps = {
    "missing-name": "Trage zuerst den Charakternamen ein.",
    ambiguous: "Trage den passenden Server im Serverfeld ein.",
    "not-found": "Prüfe Name, Server und Region; das AION-2-Profil muss öffentlich sein.",
    connection: "Prüfe deine Internetverbindung. Der letzte erfolgreiche Stand bleibt gespeichert.",
    timeout: "Der Profildienst antwortet langsam. Der letzte erfolgreiche Stand bleibt gespeichert; versuche es später erneut.",
    "rate-limited": "Warte kurz oder stelle im Profil ein längeres Aktualisierungsintervall ein.",
    unavailable: "Der öffentliche Profildienst liefert gerade keine verwendbaren Daten. Behalte den letzten Stand und versuche es später erneut.",
    incomplete: "Prüfe, ob das Profil öffentlich ist. Fehlende Werte werden nicht geschätzt; lade später erneut.",
    rejected: "Prüfe Region und Server und versuche es erneut."
  };
  const hint = nextSteps[result?.issue];
  const includeHint = hint && !germanDetails.toLocaleLowerCase().includes(hint.toLocaleLowerCase());
  const details = t(language, germanDetails);
  return includeHint ? details + " " + t(language, "Nächster Schritt:") + " " + t(language, hint) : details;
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
  profileFetchStates.set(activeProfileId, "loading");
  renderCharactersOverview();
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
      profileFetchStates.set(activeProfileId, "success");
      activeLookupError = "";
      lastLookupResult = null;
      renderProfiles();
      renderStats(result.stats, result.fetchedAt, false);
      setConnection("AION-2-Profildienst erreichbar", "online");
      setNotice("Profil erfolgreich aktualisiert.", "success");
    } else {
      profileFetchStates.set(activeProfileId, "error");
      activeLookupError = result.issue || "unknown";
      lastLookupResult = result;
      if (result.lastStats) {
        renderStats(result.lastStats, result.lastFetchedAt, true);
        setConnection("Letzter Abruf fehlgeschlagen", "error");
      } else {
        setProfileState("NICHT GELADEN", "error");
        setConnection("Profil konnte nicht geladen werden", "error");
        renderFreshness();
      }
      setNotice(actionableLookupMessage(result), "error");
    }
  } catch (error) {
    profileFetchStates.set(activeProfileId, "error");
    activeLookupError = "unknown";
    lastLookupResult = null;
    setConnection("AION-2-Profildienst nicht erreichbar", "error");
    setProfileState("ABRUF FEHLGESCHLAGEN", "error");
    renderFreshness();
    setNotice(error instanceof Error ? error.message : "Das Profil konnte nicht geladen werden.", "error");
  } finally {
    lookupBusy = false;
    submitButton.disabled = false;
    renderCharactersOverview();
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

function confirmProfileDelete(label) {
  const dialog = document.getElementById("profile-delete-dialog");
  dialog.returnValue = "";
  document.getElementById("profile-delete-title").textContent = t(language, "Profil löschen?");
  document.getElementById("profile-delete-copy").textContent = t(language, "Das gespeicherte Profil „{name}“ wird von diesem PC entfernt.", { name: label });
  return new Promise(function(resolve) {
    dialog.addEventListener("close", function() { resolve(dialog.returnValue === "delete"); }, { once: true });
    dialog.showModal();
    document.getElementById("profile-delete-cancel").focus();
  });
}

async function deleteProfile(entry) {
  const label = entry.profile.name || entry.label;
  if (!await confirmProfileDelete(label)) return;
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
  if (days) return t(language, "{count} T", { count: days }) + " " + String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  if (hours) return String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0");
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

function timeInRegion(milliseconds) {
  return new Intl.DateTimeFormat(localeTag(language), {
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
  const now = Date.now();
  let scheduleExpired = false;
  for (const id of ["shugo", "invasion", "abyss"]) {
    const event = eventSchedule[id];
    if (!event) continue;
    paintEvent(id, event);
    if (event.targetMs <= now) scheduleExpired = true;
  }
  if (scheduleExpired && !eventScheduleLoading && now >= nextEventScheduleRetryAt) {
    void loadEventSchedule();
  }
}

async function loadEventSchedule() {
  const requestedRegion = regionField.value;
  if (eventScheduleLoading) {
    if (requestedRegion !== eventScheduleLoadRegion) eventScheduleReloadPending = true;
    return;
  }
  eventScheduleLoading = true;
  eventScheduleLoadRegion = requestedRegion;
  try {
    const nextSchedule = await api.loadEvents(requestedRegion);
    if (requestedRegion !== regionField.value) {
      eventScheduleReloadPending = true;
      return;
    }
    eventSchedule = nextSchedule;
    nextEventScheduleRetryAt = 0;
    document.getElementById("event-region-label").textContent = eventSchedule.regionName;
    updateEventClocks();
  } catch {
    nextEventScheduleRetryAt = Date.now() + 30_000;
    setNotice("Der Event-Zeitplan konnte nicht berechnet werden.", "error");
  } finally {
    eventScheduleLoading = false;
    eventScheduleLoadRegion = "";
    if (eventScheduleReloadPending) {
      eventScheduleReloadPending = false;
      queueMicrotask(function() { void loadEventSchedule(); });
    }
  }
}

function currentNotificationPrefs() {
  return {
    enabled: document.getElementById("notify-enabled").checked,
    shugo: document.getElementById("notify-shugo").checked,
    invasion: document.getElementById("notify-invasion").checked,
    abyss: document.getElementById("notify-abyss").checked,
    reminders: {
      fiveMinutes: document.getElementById("notify-reminder-5m").checked,
      oneMinute: document.getElementById("notify-reminder-1m").checked,
      fifteenSeconds: document.getElementById("notify-reminder-15s").checked
    },
    eventSounds: {
      shugo: document.getElementById("notify-sound-shugo").value,
      invasion: document.getElementById("notify-sound-invasion").value,
      abyss: document.getElementById("notify-sound-abyss").value
    },
    doNotDisturb: document.getElementById("notify-dnd").checked,
    popupX: Number(document.getElementById("popup-map").dataset.x),
    popupY: Number(document.getElementById("popup-map").dataset.y),
    popupPosition: document.getElementById("popup-position").value,
    popupDisplay: document.getElementById("popup-display").value,
    popupScale: Number(document.getElementById("popup-scale").value),
    popupDuration: Number(document.getElementById("popup-duration").value),
    quietHoursEnabled: document.getElementById("notify-quiet-enabled").checked,
    quietHoursStart: document.getElementById("notify-quiet-start").value,
    quietHoursEnd: document.getElementById("notify-quiet-end").value,
    sound: document.getElementById("notification-sound").value,
    volume: Number(document.getElementById("notification-volume").value),
    customSoundFile: settings?.notifications?.customSoundFile || "",
    customSoundName: settings?.notifications?.customSoundName || ""
  };
}

function renderDndButton(prefs) {
  const button = document.getElementById("dnd-toggle-button");
  const enabled = prefs?.doNotDisturb === true;
  button.classList.toggle("active", enabled);
  button.title = t(language, enabled ? "Nicht stören ist aktiv" : "Nicht stören");
  button.setAttribute("aria-label", button.title);
  button.setAttribute("aria-pressed", String(enabled));
}

async function loadNotificationDisplays(selected) {
  const select = document.getElementById("popup-display");
  if (!select) return;
  const chosen = String(selected || select.value || "cursor");
  for (const option of Array.from(select.options)) {
    if (option.dataset.displayOption === "true") option.remove();
  }
  try {
    const displays = await api.loadNotificationDisplays();
    for (const display of displays || []) {
      const option = document.createElement("option");
      option.value = display.id;
      option.textContent = display.label;
      option.dataset.displayOption = "true";
      select.append(option);
    }
  } catch {}
  select.value = Array.from(select.options).some(function(option) { return option.value === chosen; }) ? chosen : "cursor";
}

function fillNotificationSettings(prefs) {
  const reminderPrefs = prefs.reminders || {};
  const eventSounds = prefs.eventSounds || {};
  document.getElementById("notify-enabled").checked = prefs.enabled !== false;
  document.getElementById("notify-shugo").checked = prefs.shugo !== false;
  document.getElementById("notify-invasion").checked = prefs.invasion !== false;
  document.getElementById("notify-abyss").checked = prefs.abyss !== false;
  document.getElementById("notify-reminder-5m").checked = reminderPrefs.fiveMinutes !== false;
  document.getElementById("notify-reminder-1m").checked = reminderPrefs.oneMinute !== false;
  document.getElementById("notify-reminder-15s").checked = reminderPrefs.fifteenSeconds !== false;
  document.getElementById("notify-sound-shugo").value = eventSounds.shugo || "inherit";
  document.getElementById("notify-sound-invasion").value = eventSounds.invasion || "inherit";
  document.getElementById("notify-sound-abyss").value = eventSounds.abyss || "inherit";
  document.getElementById("notify-dnd").checked = prefs.doNotDisturb === true;
  document.getElementById("popup-position").value = prefs.popupPosition || "top-right";
  placeMarker(prefs.popupX ?? .5, prefs.popupY ?? .5);
  document.getElementById("popup-scale").value = String(prefs.popupScale || 100);
  document.getElementById("popup-scale-value").textContent = String(prefs.popupScale || 100) + " %";
  document.getElementById("popup-duration").value = String(prefs.popupDuration || 6);
  void loadNotificationDisplays(prefs.popupDisplay || "cursor");
  renderDndButton(prefs);
  document.getElementById("notify-quiet-enabled").checked = prefs.quietHoursEnabled === true;
  document.getElementById("notify-quiet-start").value = prefs.quietHoursStart || "22:00";
  document.getElementById("notify-quiet-end").value = prefs.quietHoursEnd || "08:00";
  document.getElementById("notify-quiet-start").disabled = prefs.quietHoursEnabled !== true;
  document.getElementById("notify-quiet-end").disabled = prefs.quietHoursEnabled !== true;
  document.getElementById("notification-sound").value = prefs.sound || "bell";
  document.getElementById("notification-volume").value = String(prefs.volume ?? 65);
  document.getElementById("volume-value").textContent = String(prefs.volume ?? 65) + " %";
  document.getElementById("custom-sound-name").textContent = prefs.customSoundName || "Kein eigener Ton ausgewählt";
}

document.getElementById("new-profile-button").addEventListener("click", function() { void createProfile(); });
document.getElementById("profile-delete-cancel").addEventListener("click", function() {
  document.getElementById("profile-delete-dialog").close("cancel");
});
document.getElementById("profile-delete-confirm").addEventListener("click", function() {
  document.getElementById("profile-delete-dialog").close("delete");
});
document.getElementById("settings-open-button").addEventListener("click", function() {
  fillNotificationSettings(settings.notifications);
  fillDashboardPreferences(settings.dashboard);
  void loadObsSourceSettings();
  document.getElementById("settings-dialog").showModal();
});
document.getElementById("update-status-button").addEventListener("click", function() {
  fillNotificationSettings(settings.notifications);
  fillDashboardPreferences(settings.dashboard);
  void loadObsSourceSettings();
  document.getElementById("settings-dialog").showModal();
});
document.getElementById("obs-profile-select").addEventListener("change", function(event) {
  void configureObsSource(obsSourceState?.enabled === true, event.currentTarget.value);
});
document.getElementById("obs-enable-button").addEventListener("click", function() {
  void configureObsSource(obsSourceState?.running !== true, document.getElementById("obs-profile-select").value);
});
document.getElementById("obs-visibility-options").addEventListener("change", function() {
  const display = Object.fromEntries(Array.from(document.querySelectorAll("[data-obs-display]"), function(input) {
    return [input.dataset.obsDisplay, input.checked];
  }));
  void configureObsSource(obsSourceState?.enabled === true, document.getElementById("obs-profile-select").value, display);
});
document.getElementById("settings-dialog").addEventListener("close", function() { renderObsPreview(); });
document.getElementById("obs-copy-button").addEventListener("click", async function() {
  const result = await api.copyObsUrl(document.getElementById("obs-profile-select").value);
  if (result?.ok) {
    document.getElementById("obs-source-url").value = result.url;
    setNotice(t(language, "OBS-URL kopiert."), "success");
  } else {
    setNotice(t(language, result?.error || "OBS-URL konnte nicht kopiert werden."), "error");
  }
});
document.getElementById("obs-dps-copy-button").addEventListener("click", async function() {
  const result = await api.copyObsDpsUrl();
  if (result?.ok) {
    document.getElementById("obs-dps-source-url").value = result.url;
    setNotice(t(language, "DPS-OBS-URL kopiert."), "success");
  } else {
    setNotice(t(language, result?.error || "DPS-OBS-URL konnte nicht kopiert werden."), "error");
  }
});
document.getElementById("settings-close-button").addEventListener("click", function() { document.getElementById("settings-dialog").close(); });
function renderDpsMeterState(result) {
  const button = document.getElementById("dps-meter-toggle-button");
  const label = document.getElementById("dps-meter-button-label");
  const status = document.getElementById("dps-meter-status");
  if (!button || !label || !status) return;
  if (!result?.ok) {
    status.dataset.state = "error";
    const message = result?.issue === "not-built"
      ? "Der lokale DPS-Meter-Build fehlt noch."
      : result?.issue === "unsupported"
        ? "Der DPS-Meter-Begleiter ist derzeit nur für Windows eingerichtet."
        : "DPS-Meter-Status konnte nicht geprüft werden.";
    status.textContent = t(language, message);
    button.disabled = result?.issue === "not-built" || result?.issue === "unsupported";
    button.setAttribute("aria-pressed", "false");
    label.textContent = t(language, "DPS-Meter starten");
    button.querySelector("b").textContent = "▶";
    return;
  }
  status.dataset.state = result.running ? "running" : "off";
  status.textContent = t(language, result.running ? "DPS-Meter läuft." : "DPS-Meter ist ausgeschaltet.");
  label.textContent = t(language, result.running ? "DPS-Meter stoppen" : "DPS-Meter starten");
  button.setAttribute("aria-pressed", result.running ? "true" : "false");
  button.querySelector("b").textContent = result.running ? "■" : "▶";
  button.disabled = false;
}

async function refreshDpsMeterStatus() {
  if (dpsMeterActionBusy || dpsMeterRefreshBusy) return null;
  const revision = dpsMeterActionRevision;
  dpsMeterRefreshBusy = true;
  try {
    const result = await api.getDpsMeterStatus();
    if (revision === dpsMeterActionRevision) renderDpsMeterState(result);
    return result;
  } catch {
    if (revision === dpsMeterActionRevision) {
      renderDpsMeterState({ ok: false, issue: "status-failed" });
    }
    return null;
  } finally {
    dpsMeterRefreshBusy = false;
  }
}

document.getElementById("dps-meter-toggle-button").addEventListener("click", async function() {
  if (dpsMeterActionBusy) return;
  const button = document.getElementById("dps-meter-toggle-button");
  const status = document.getElementById("dps-meter-status");
  const label = document.getElementById("dps-meter-button-label");
  const feedback = document.getElementById("dps-meter-feedback");
  function showActionError(message) {
    feedback.textContent = t(language, message);
    setNotice(t(language, message), "error");
  }
  dpsMeterActionRevision += 1;
  dpsMeterActionBusy = true;
  feedback.textContent = "";
  button.disabled = true;
  try {
    const before = await api.getDpsMeterStatus();
    if (!before?.ok) {
      renderDpsMeterState(before);
      showActionError("DPS-Meter-Status konnte nicht geprüft werden.");
      return;
    }
    const shouldRun = !before.running;
    status.dataset.state = shouldRun ? "starting" : "stopping";
    status.textContent = t(language, shouldRun ? "DPS-Meter wird gestartet …" : "DPS-Meter wird beendet …");
    label.textContent = t(language, shouldRun ? "DPS-Meter wird gestartet …" : "DPS-Meter wird beendet …");
    const action = shouldRun ? await api.startDpsMeter() : await api.stopDpsMeter();
    if (!action?.ok) {
      if (!shouldRun && action?.issue === "not-running") {
        renderDpsMeterState(await api.getDpsMeterStatus());
        return;
      }
      const message = action?.issue === "not-built"
        ? "Der lokale DPS-Meter-Build fehlt noch."
        : action?.issue === "unsupported"
          ? "Der DPS-Meter-Begleiter ist derzeit nur für Windows eingerichtet."
          : shouldRun
            ? "DPS-Meter konnte nicht gestartet werden. Bestätige die Windows-Abfrage oder starte BB-AION als Administrator."
            : "DPS-Meter konnte nicht gestoppt werden. Schließe es über sein eigenes Fenster.";
      showActionError(message);
      return;
    }
    let confirmed = false;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, 600));
      const current = await api.getDpsMeterStatus();
      if (current?.ok && current.running === shouldRun) {
        renderDpsMeterState(current);
        confirmed = true;
        break;
      }
    }
    if (!confirmed) {
      const message = "Das DPS-Meter reagiert nicht. Prüfe die Windows-Abfrage und den Status erneut.";
      showActionError(message);
      return;
    }
    setNotice(t(language, shouldRun ? "DPS-Meter läuft." : "DPS-Meter wurde beendet."), "success");
  } catch {
    const message = "DPS-Meter-Status konnte nicht geprüft werden.";
    showActionError(message);
  } finally {
    dpsMeterActionBusy = false;
    // A previous poll may still be in flight; it must not overwrite this action.
    // The periodic or focus refresh will retry after that request settles.
    if (button) button.disabled = false;
    void refreshDpsMeterStatus();
  }
});
document.getElementById("github-open-button").addEventListener("click", function() { void api.openGithub(); });
document.getElementById("website-open-button").addEventListener("click", function() { void api.openWebsite(); });
document.getElementById("tutorial-open-button").addEventListener("click", function() {
  document.getElementById("settings-dialog").close();
  setTimeout(showTutorial, 120);
});
document.getElementById("notification-volume").addEventListener("input", function(event) {
  document.getElementById("volume-value").textContent = event.target.value + " %";
});
document.getElementById("popup-scale").addEventListener("input", function(event) {
  document.getElementById("popup-scale-value").textContent = event.target.value + " %";
});
document.getElementById("notification-sound").addEventListener("change", function(event) {
  if (event.target.value === "custom" && !settings.notifications.customSoundFile) void chooseNotificationSound();
});
for (const id of ["shugo", "invasion", "abyss"]) {
  document.getElementById("notify-sound-" + id).addEventListener("change", function(event) {
    if (event.target.value === "custom" && !settings.notifications.customSoundFile) void chooseNotificationSound(id);
  });
}
document.getElementById("notify-quiet-enabled").addEventListener("change", function(event) {
  document.getElementById("notify-quiet-start").disabled = !event.currentTarget.checked;
  document.getElementById("notify-quiet-end").disabled = !event.currentTarget.checked;
});
async function chooseNotificationSound(eventId) {
  const result = await api.chooseNotificationSound(eventId);
  if (result.ok) {
    settings.notifications = result.notifications;
    fillNotificationSettings(settings.notifications);
  } else if (result.error) {
    document.getElementById("custom-sound-name").textContent = result.error;
    if (eventId) document.getElementById("notify-sound-" + eventId).value = settings.notifications.eventSounds?.[eventId] || "inherit";
    else document.getElementById("notification-sound").value = settings.notifications.sound || "bell";
  } else if (result.canceled) {
    if (eventId) document.getElementById("notify-sound-" + eventId).value = settings.notifications.eventSounds?.[eventId] || "inherit";
    else document.getElementById("notification-sound").value = settings.notifications.sound || "bell";
  }
}
document.getElementById("choose-sound-button").addEventListener("click", function() { void chooseNotificationSound(); });
document.getElementById("test-sound-button").addEventListener("click", function() {
  const prefs = currentNotificationPrefs();
  void api.previewEventAlert(prefs);
});
document.getElementById("settings-save-button").addEventListener("click", async function() {
  const prefs = currentNotificationPrefs();
  if ((prefs.sound === "custom" || Object.values(prefs.eventSounds).includes("custom")) && !prefs.customSoundFile) {
    setNotice("Bitte zuerst eine Audiodatei auswählen.", "error");
    return;
  }
  const dashboardResult = await api.saveDashboardSettings(currentDashboardPreferences());
  if (!dashboardResult?.ok) {
    setNotice(dashboardResult?.error || "Dashboard-Einstellungen konnten nicht gespeichert werden.", "error");
    return;
  }
  settings = dashboardResult.settings;
  settings.notifications = await api.saveNotifications(prefs);
  renderDndButton(settings.notifications);
  applyDashboardPreferences(settings.dashboard);
  document.getElementById("settings-dialog").close();
  setNotice("Benachrichtigungseinstellungen gespeichert.", "success");
});
document.getElementById("dnd-toggle-button").addEventListener("click", async function() {
  const next = { ...settings.notifications, doNotDisturb: settings.notifications.doNotDisturb !== true };
  settings.notifications = await api.saveNotifications(next);
  renderDndButton(settings.notifications);
  setNotice(t(language, settings.notifications.doNotDisturb ? "Nicht stören ist aktiv" : "Nicht stören ist deaktiviert"), "success");
});
document.getElementById("characters-refresh-all").addEventListener("click", function() { void refreshAllProfiles(); });

for (const id of ["equipment-search", "equipment-grade-filter", "equipment-sort"]) {
  document.getElementById(id).addEventListener(id === "equipment-search" ? "input" : "change", function() {
    renderEquipment(activeEntry()?.stats || null);
  });
}
document.getElementById("equipment-filter-reset").addEventListener("click", function() {
  document.getElementById("equipment-search").value = "";
  document.getElementById("equipment-grade-filter").value = "";
  document.getElementById("equipment-sort").value = "slot";
  renderEquipment(activeEntry()?.stats || null);
});

function refreshLocaleViews() {
  petCollection.languageChanged();
  renderProfiles();
  const entry = activeEntry();
  if (entry?.stats) renderStats(entry.stats, entry.fetchedAt, true);
  else renderHistory(entry);
  renderProfileComparison();
  renderProfileWorkspace(false);
  renderFreshness();
  if (eventSchedule) updateEventClocks();
  fillNotificationSettings(settings.notifications);
  fillDashboardPreferences(settings.dashboard);
  renderObsSource(obsSourceState);
  if (lastLookupResult) setNotice(actionableLookupMessage(lastLookupResult), "error");
}

document.getElementById("app-language").addEventListener("change", async function(event) {
  const selector = event.currentTarget;
  const previousProfileLanguage = profileLanguage(language);
  selector.disabled = true;
  try {
    const result = await api.saveLanguage(selector.value);
    if (!result.ok) {
      selector.value = language;
      setNotice(result.error || "Einstellungen konnten nicht gespeichert werden.", "error");
      return;
    }
    settings = result.settings;
    applyUiLanguage(settings.language);
    refreshLocaleViews();
    renderUpdateState(await api.loadUpdateState());
    if (previousProfileLanguage === profileLanguage(language)) {
      setNotice("Sprache gespeichert.", "success");
      return;
    }
    setNotice("Sprache gespeichert. Öffentliche Profildaten werden in der gewählten Sprache aktualisiert …", "success");
  } catch {
    selector.value = language;
    setNotice("Einstellungen konnten nicht gespeichert werden.", "error");
    return;
  } finally {
    selector.disabled = false;
  }

  try {
    const refresh = await api.refreshLocalizedProfiles();
    if (refresh?.ok && refresh.updated > 0) {
      settings = await api.loadSettings();
      refreshLocaleViews();
      setNotice("Profildaten in der gewählten Sprache aktualisiert: " + refresh.updated + " Profile.", "success");
    } else {
      setNotice("Die Sprache ist gespeichert. Einige Itemnamen werden vom Profildienst möglicherweise nur auf Englisch geliefert.", "success");
    }
  } catch {
    setNotice("Die Sprache ist gespeichert. Profildaten konnten gerade nicht neu abgerufen werden.", "neutral");
  }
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
    const views = { dashboard: "dashboard-view", characters: "characters-view", history: "history-view", compare: "compare-view", workspace: "workspace-view", pets: "pets-view" };
    activeView = views[tab.dataset.view] ? tab.dataset.view : "dashboard";
    for (const button of document.querySelectorAll(".view-tab")) {
      const active = button === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    }
    for (const [viewName, id] of Object.entries(views)) document.getElementById(id).hidden = viewName !== tab.dataset.view;
    if (tab.dataset.view === "history") renderHistory(activeEntry());
    if (tab.dataset.view === "characters") renderCharactersOverview();
    if (tab.dataset.view === "compare") renderProfileComparison();
    if (tab.dataset.view === "workspace") renderProfileWorkspace(false);
    petCollection.setVisible(tab.dataset.view === "pets");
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
  historyQuickDays = null;
  renderHistoryComparison(activeEntry()?.history || []);
});
for (const button of document.querySelectorAll("[data-history-days]")) {
  button.addEventListener("click", function() {
    historyQuickDays = Number(button.dataset.historyDays);
    renderHistoryComparison(activeEntry()?.history || []);
  });
}
document.getElementById("history-range").addEventListener("change", function(event) {
  historyRange = event.currentTarget.value === "all" ? "all" : String(["7", "30"].includes(event.currentTarget.value) ? event.currentTarget.value : "30");
  renderHistoryChart(activeEntry()?.history || []);
});
document.getElementById("compare-profile-a").addEventListener("change", function(event) {
  compareProfileA = event.currentTarget.value;
  if (compareProfileA === compareProfileB) compareProfileB = settings.profiles.find(function(entry) { return entry.id !== compareProfileA; })?.id || "";
  renderProfileComparison();
});
document.getElementById("compare-profile-b").addEventListener("change", function(event) {
  compareProfileB = event.currentTarget.value;
  if (compareProfileB === compareProfileA) compareProfileA = settings.profiles.find(function(entry) { return entry.id !== compareProfileB; })?.id || "";
  renderProfileComparison();
});
document.getElementById("equipment-goal-form").addEventListener("submit", async function(event) {
  event.preventDefault();
  const input = document.getElementById("equipment-goal-input");
  const value = input.value.trim();
  const entry = activeEntry();
  if (!entry || !value) return;
  const goals = Array.isArray(entry.equipmentGoals) ? entry.equipmentGoals.slice() : [];
  if (goals.length >= 60) { setNotice("Für dieses Profil sind bereits 60 Ziele gespeichert.", "error"); return; }
  goals.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), text: value, done: false, createdAt: Date.now() });
  if (await saveWorkspace(document.getElementById("profile-notes").value, goals)) input.value = "";
});
document.getElementById("gear-plan-reference").addEventListener("change", function() {
  document.getElementById("gear-plan-item").value = "";
  renderGearPlanner(activeEntry());
});
document.getElementById("gear-plan-item").addEventListener("change", function() { renderGearPlanner(activeEntry()); });
document.getElementById("gear-plan-add").addEventListener("click", async function() {
  const entry = activeEntry();
  const referenceId = document.getElementById("gear-plan-reference").value;
  const reference = settings?.profiles?.find(function(candidate) { return candidate.id === referenceId; });
  const select = document.getElementById("gear-plan-item");
  const source = reference?.stats?.equipment || [];
  const item = select.value !== "" ? source[Number(select.value)] : null;
  if (!entry || !reference || !item) return;
  const goals = Array.isArray(entry.equipmentGoals) ? entry.equipmentGoals.slice() : [];
  if (goals.length >= 60) { setNotice("Für dieses Profil sind bereits 60 Ziele gespeichert.", "error"); return; }
  const target = {
    referenceProfileId: reference.id,
    referenceName: reference.profile?.name || reference.label,
    itemId: String(item.id || ""),
    slotPos: Number.isSafeInteger(item.slotPos) ? item.slotPos : null,
    slotPosName: String(item.slotPosName || "Ausrüstung"),
    itemName: String(item.name || "Unbekanntes Item"),
    grade: String(item.grade || ""),
    enchantLevel: Number.isFinite(item.enchantLevel) ? item.enchantLevel : 0,
    itemLevel: Number.isFinite(item.itemLevel) ? item.itemLevel : null,
    iconUrl: String(item.iconUrl || "")
  };
  goals.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    text: target.slotPosName + " · " + target.itemName,
    done: false,
    createdAt: Date.now(),
    target: target
  });
  await saveWorkspace(document.getElementById("profile-notes").value, goals);
});
document.getElementById("notes-save-button").addEventListener("click", function() {
  void saveWorkspace(document.getElementById("profile-notes").value, activeEntry()?.equipmentGoals || []);
});
document.getElementById("profile-notes").addEventListener("input", function(event) {
  document.getElementById("notes-count").textContent = event.currentTarget.value.length + " / 5000";
});
document.getElementById("history-export-button").addEventListener("click", function(event) {
  void exportHistoryReport(event.currentTarget);
});
document.getElementById("equipment-dialog-close").addEventListener("click", function() {
  document.getElementById("equipment-dialog").close();
});
document.getElementById("soul-binding-help-toggle").addEventListener("click", function(event) {
  const button = event.currentTarget;
  const panel = document.getElementById("soul-binding-help-panel");
  const expanded = button.getAttribute("aria-expanded") === "true";
  button.setAttribute("aria-expanded", String(!expanded));
  panel.hidden = expanded;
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
  profileFetchStates.set(update.profileId, "success");
  showProfileChange(update);
  renderProfiles();
  renderProfileComparison();
  if (update.profileId === activeProfileId) {
    if (update.entry.stats) renderStats(update.entry.stats, update.entry.fetchedAt, false);
    else renderHistory(update.entry);
  }
});
function renderUpdateState(state) {
  if (!state) return;
  latestUpdateState = state;
  const badge = document.getElementById("update-status-button");
  const badgeText = badge.querySelector("span");
  const details = document.getElementById("update-details");
  const checkButton = document.getElementById("update-check-button");
  const downloadButton = document.getElementById("update-download-button");
  const installButton = document.getElementById("update-install-button");
  const progressWrap = document.getElementById("update-progress-wrap");
  const progressBar = document.getElementById("update-progress-bar");
  badge.dataset.state = state.status || "idle";
  details.textContent = t(language, state.detail || "Versionsprüfung wird vorbereitet.");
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
  renderUpdatePrompt(state);
}

function renderUpdatePrompt(state) {
  const dialog = document.getElementById("update-prompt-dialog");
  const title = document.getElementById("update-prompt-title");
  const copy = document.getElementById("update-prompt-copy");
  const progressWrap = document.getElementById("update-prompt-progress-wrap");
  const progressBar = document.getElementById("update-prompt-progress-bar");
  const action = document.getElementById("update-prompt-action");
  const later = document.getElementById("update-prompt-later");
  const version = state.latestVersion || "";
  const needsChoice = ["available", "download-error", "downloaded"].includes(state.status);
  if (needsChoice && (dialog.open || updatePromptDismissedVersion !== version)) {
    const anotherModalIsOpen = Array.from(document.querySelectorAll("dialog[open]")).some(function(openDialog) { return openDialog !== dialog; });
    if (!dialog.open && !anotherModalIsOpen) dialog.showModal();
  }
  if (!dialog.open) return;

  title.textContent = state.status === "downloaded" ? t(language, "Update ist bereit")
    : state.status === "downloading" ? t(language, "Update wird heruntergeladen")
      : state.status === "download-error" ? t(language, "Download fehlgeschlagen")
        : t(language, "Neue Version verfügbar");
  copy.textContent = state.status === "available"
    ? t(language, "Version {version} ist verfügbar. Du kannst sie jetzt herunterladen oder später fortfahren.", { version: version })
    : t(language, state.detail || "Deine Einstellungen bleiben beim Aktualisieren erhalten.");
  progressWrap.hidden = state.status !== "downloading";
  progressBar.style.width = Math.min(100, Math.max(0, Number(state.percent) || 0)) + "%";

  const labels = {
    available: "Jetzt aktualisieren",
    "download-error": "Erneut versuchen",
    downloading: "Download läuft …",
    downloaded: "Jetzt neu starten"
  };
  action.querySelector("span").textContent = t(language, labels[state.status] || "Update starten");
  action.disabled = state.status === "downloading" || !["available", "download-error", "downloaded"].includes(state.status);
  later.textContent = t(language, state.status === "downloading" ? "Im Hintergrund fortfahren" : state.status === "downloaded" ? "Später neu starten" : "Später");
}

function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>\"']/g, function(character) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character];
  });
}

async function optimizeReportIcon(dataUri) {
  const image = new Image();
  image.src = dataUri;
  try { await image.decode(); } catch { return ""; }
  if (!image.naturalWidth || !image.naturalHeight) return "";
  const maxDimension = 80;
  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) return "";
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  try { return canvas.toDataURL("image/png"); } catch { return ""; }
}

async function exportHistoryReport(button) {
  const entry = activeEntry();
  if (!entry || (!entry.stats && !entry.history?.length)) {
    setNotice("Lade zuerst ein öffentliches Charakterprofil, damit der HTML-Bericht Werte enthält.", "error");
    return;
  }
  button.disabled = true;
  button.textContent = "Bericht und Itemwerte werden vorbereitet …";
  try {
    const logo = await api.loadBrandLogo();
    const stats = entry.stats || {};
    const history = Array.isArray(entry.history) ? entry.history : [];
    const latest = history.at(-1) || null;
    const selectedIndex = Number(document.getElementById("history-baseline").value);
    const baseline = Number.isInteger(selectedIndex) ? history[selectedIndex] : null;
    const changes = baseline && latest ? historyEquipmentChanges(baseline, latest) : null;
    const reportItems = Array.isArray(stats.equipment) ? stats.equipment.slice(0, 40) : [];
    const detailsBySlot = new Map();
    for (let offset = 0; offset < reportItems.length; offset += 3) {
      const batch = reportItems.slice(offset, offset + 3);
      const results = await Promise.all(batch.map(async function(item) {
        if (!Number.isSafeInteger(item.slotPos)) return null;
        try {
          const result = await api.loadEquipmentDetails(activeProfileId, item.slotPos, { quickReport: true });
          return result?.ok ? { slotPos: item.slotPos, details: result.details || {} } : null;
        } catch { return null; }
      }));
      for (const result of results) if (result) detailsBySlot.set(result.slotPos, result.details);
    }
    const equipmentRows = (await Promise.all(reportItems.map(async function(item) {
      let icon = "";
      if (item.iconUrl) {
        try {
          const image = await api.loadProfileImage(item.iconUrl);
          if (image?.ok && String(image.dataUri || "").startsWith("data:image/")) {
            const compactIcon = await optimizeReportIcon(image.dataUri);
            if (compactIcon) icon = `<img src="${compactIcon}" alt="">`;
          }
        } catch {}
      }
      const details = detailsBySlot.get(item.slotPos);
      const detailLines = details ? [...(details.mainStats || []), ...(details.subStats || []), ...(details.magicStones || []), ...(details.godStones || []), ...(details.subSkills || [])] : [];
      if (details?.soulBindRate) detailLines.push({ name: "Seelenbindung", value: details.soulBindRate });
      const detailMarkup = detailLines.length
        ? "<ul style=\"margin:0;padding:0;list-style:none\">" + detailLines.slice(0, 24).map(function(line) {
          const value = line.minValue && line.minValue !== line.value ? line.minValue + " – " + (line.value || "") : line.value;
          return "<li style=\"display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:3px 0;border-bottom:1px solid #24384a\"><span>" + htmlEscape(line.name || "Wert") + "</span><strong style=\"color:#f0d48d\">" + htmlEscape(value || "—") + "</strong>" + (line.extra ? "<small style=\"grid-column:1/-1;color:#91a7b9\">" + htmlEscape(line.extra) + "</small>" : "") + "</li>";
        }).join("") + "</ul>"
        : "<span class=\"muted\">" + htmlEscape(t(language, "Keine Itemwerte vom Profildienst geliefert.")) + "</span>";
      const itemMeta = [item.enchantLevel > 0 ? "+" + item.enchantLevel : "", item.grade, Number.isFinite(item.itemLevel) ? "Item-Level " + numberFormat.format(item.itemLevel) : ""].filter(Boolean).join(" · ") || "—";
      return "<tr><td>" + htmlEscape(localizedEquipmentSlot(item.slotPosName)) + "</td><td><div class=\"item-cell\">" + icon + "<span>" +
        htmlEscape(item.name) + "</span></div></td><td>" + htmlEscape(itemMeta) + "</td><td>" + detailMarkup + "</td></tr>";
    }))).join("");
    const historyRows = history.slice().reverse().map(function(snapshot) {
      return "<tr><td>" + htmlEscape(formatHistoryTime(snapshot.at)) + "</td><td>" +
        htmlEscape(Number.isFinite(snapshot.combatPower) ? numberFormat.format(snapshot.combatPower) : "—") + "</td><td>" +
        htmlEscape(Number.isFinite(snapshot.gearScore) ? numberFormat.format(snapshot.gearScore) : "—") + "</td><td>" +
        htmlEscape(historyChangeSummary(snapshot, history[history.indexOf(snapshot) - 1] || null)) + "</td></tr>";
    }).join("");
    let changeRows = "<tr><td colspan=\"3\">Kein Vergleichsstand ausgewählt.</td></tr>";
    if (changes === null && baseline && latest) changeRows = "<tr><td colspan=\"3\">Die Ausrüstung wurde für einen der Stände nicht geliefert.</td></tr>";
    else if (changes?.length) changeRows = changes.map(function(change) {
      const kind = equipmentChangeKind(change).label;
      const before = change.before ? change.before.name + (change.before.enchantLevel > 0 ? " +" + change.before.enchantLevel : "") : "Nicht ausgerüstet";
      const after = change.after ? change.after.name + (change.after.enchantLevel > 0 ? " +" + change.after.enchantLevel : "") : "Entfernt";
      return "<tr><td>" + htmlEscape(localizedEquipmentSlot(change.slotPosName)) + " · " + htmlEscape(kind) + "</td><td>" + htmlEscape(before) + "</td><td>" + htmlEscape(after) + "</td></tr>";
    }).join("");
    else if (changes && !changes.length) changeRows = "<tr><td colspan=\"3\">Keine Ausrüstungsänderung zwischen den ausgewählten Ständen.</td></tr>";
    const chart = document.getElementById("history-chart").children.length
      ? document.getElementById("history-chart").outerHTML.replace('class="history-chart"', 'class="history-chart chart"')
      : "<p class=\"empty\">Für den ausgewählten Zeitraum liegen noch keine Verlaufswerte vor.</p>";
    const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BB-Aion 2 Stats · ${htmlEscape(stats.name || entry.profile.name || entry.label)}</title><style>
:root{color-scheme:dark;--bg:#06101c;--panel:#0d1d2c;--line:#23384a;--text:#edf4f8;--muted:#91a7b9;--cyan:#83e3f2;--gold:#edca7d}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 90% 0%,#12384a 0,transparent 35%),var(--bg);color:var(--text);font:15px/1.5 "Segoe UI",Arial,sans-serif}.page{max-width:1080px;margin:0 auto;padding:36px 26px 28px}.top{display:flex;align-items:center;gap:16px;padding-bottom:22px;border-bottom:1px solid var(--line)}.mark{width:54px;height:54px;object-fit:contain}.kicker{color:var(--cyan);font-size:10px;font-weight:800;letter-spacing:.2em}.top h1{margin:3px 0 0;font-size:23px;letter-spacing:.08em}.top h1 em{color:var(--gold);font-style:normal}.intro{display:flex;justify-content:space-between;align-items:end;gap:20px;margin:30px 0 20px}.intro h2{margin:6px 0 0;font-size:32px;line-height:1.05}.intro p,.muted{color:var(--muted)}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.card,.section{border:1px solid var(--line);border-radius:12px;background:linear-gradient(145deg,rgba(17,37,55,.94),rgba(7,18,30,.97));box-shadow:0 12px 35px #0003}.card{padding:18px}.label{color:var(--muted);font-size:10px;font-weight:800;letter-spacing:.14em}.value{margin-top:5px;font-size:33px;font-weight:850;font-variant-numeric:tabular-nums}.value.cyan{color:var(--cyan)}.value.gold{color:var(--gold)}.meta{margin-top:5px;color:var(--muted);font-size:12px}.section{margin-top:17px;padding:18px}.section h3{margin:0 0 12px;font-size:16px}.section h3 span{color:var(--gold)}.chart{width:100%;height:auto}.chart .chart-grid{stroke:#31485a;stroke-width:1}.chart .chart-label{fill:#8fa5b7;font:10px "Segoe UI",Arial,sans-serif}.chart .chart-line{fill:none;stroke:var(--cyan);stroke-width:3}.chart .chart-point{fill:#071523;stroke:var(--gold);stroke-width:2}.item-cell{display:flex;align-items:center;gap:8px}.item-cell img{width:32px;height:32px;flex:none;object-fit:contain;border:1px solid #31485a;border-radius:6px;background:#081725}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:9px 10px;border-bottom:1px solid #24384a;text-align:left;vertical-align:top}th{color:var(--cyan);font-size:9px;letter-spacing:.12em;text-transform:uppercase}td{color:#d8e4eb}tr:last-child td{border-bottom:0}.empty{color:var(--muted);font-size:13px}.footer{display:flex;align-items:center;gap:12px;margin-top:30px;padding-top:16px;border-top:1px solid var(--line);color:var(--muted);font-size:11px}.footer img{width:34px;height:34px;object-fit:contain}.footer-brand{color:var(--text);font-weight:750}.footer a{color:var(--cyan);text-decoration:none}.footer-time{margin-left:auto;text-align:right}@media(max-width:680px){.page{padding:22px 14px}.intro{display:block}.intro h2{font-size:26px}.cards{grid-template-columns:1fr}.section{padding:13px;overflow:auto}table{min-width:560px}.footer{align-items:flex-start}.footer-time{display:none}}@media print{body{background:#06101c!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{max-width:none;padding:15mm}.section,.card{break-inside:avoid}}
</style></head><body><main class="page"><header class="top">${logo ? `<img class="mark" src="${logo}" alt="BB-Aion 2 Stats">` : ""}<div><div class="kicker">CHARAKTERBERICHT · AION 2</div><h1>BB-AION <em>2</em> STATS</h1></div></header>
<section class="intro"><div><div class="kicker">${htmlEscape([entry.profile.server, String(entry.profile.region || "eu").toUpperCase()].filter(Boolean).join(" · "))}</div><h2>${htmlEscape(stats.name || entry.profile.name || entry.label)}</h2><p>${htmlEscape([localizedClassName(stats.className, language), stats.level > 0 ? "Level " + stats.level : ""].filter(Boolean).join(" · ") || "Charakterprofil")}</p></div><p>Letzter Abruf<br><strong>${htmlEscape(entry.fetchedAt ? formatHistoryTime(entry.fetchedAt) : "Kein Abruf")}</strong></p></section>
<section class="cards"><article class="card"><div class="label">KAMPFKRAFT</div><div class="value cyan">${htmlEscape(Number.isFinite(stats.combatPower) ? numberFormat.format(stats.combatPower) : "—")}</div><div class="meta">Öffentlicher Profilwert</div></article><article class="card"><div class="label">ITEM-LEVEL</div><div class="value gold">${htmlEscape(Number.isFinite(stats.gearScore) ? numberFormat.format(stats.gearScore) : "—")}</div><div class="meta">Öffentlicher Gearscore-Wert</div></article></section>
<section class="section"><h3>Werteverlauf · <span>${htmlEscape(document.getElementById("history-chart-title").textContent)}</span></h3>${chart}</section>
<section class="section"><h3>Veränderungen im Verlauf</h3>${historyRows ? `<table><thead><tr><th>Zeitpunkt</th><th>Kampfkraft</th><th>Item-Level</th><th>Änderung</th></tr></thead><tbody>${historyRows}</tbody></table>` : `<p class="empty">Noch keine Verlaufsstände gespeichert.</p>`}</section>
<section class="section"><h3>Ausrüstungsvergleich · <span>${htmlEscape(baseline ? formatHistoryTime(baseline.at) : "Vergleichsstand")}</span></h3><table><thead><tr><th>Platz / Änderung</th><th>Vorher</th><th>Aktuell</th></tr></thead><tbody>${changeRows}</tbody></table></section>
<section class="section"><h3>Aktuell ausgerüstete Items</h3>${equipmentRows ? `<table><thead><tr><th>Ausrüstungsplatz</th><th>Item</th><th>Verstärkung / Seltenheit</th><th>Itemwerte</th></tr></thead><tbody>${equipmentRows}</tbody></table>` : `<p class="empty">Der öffentliche Profildienst hat aktuell keine Ausrüstung geliefert.</p>`}</section>
<footer class="footer">${logo ? `<img src="${logo}" alt="BB-Aion 2 Stats">` : ""}<div><div class="footer-brand">Erstellt mit BB-AION 2 Stats</div><a href="https://bbaion.nightclubcity.de/">bbaion.nightclubcity.de ↗</a></div><div class="footer-time">Bericht erstellt<br>${htmlEscape(new Date().toLocaleString(localeTag(language)))}</div></footer></main></body></html>`;
    const reportDocument = new DOMParser().parseFromString(html, "text/html");
    applyStaticTranslations(reportDocument, language);
    const localizedHtml = "<!doctype html>\n" + reportDocument.documentElement.outerHTML;
    const result = await api.exportHtmlReport({ html: localizedHtml, name: stats.name || entry.profile.name || entry.label });
    if (result.ok) setNotice("HTML-Bericht wurde im Download-Ordner gespeichert.", "success");
    else if (!result.canceled) setNotice(result.error || "HTML-Bericht konnte nicht gespeichert werden.", "error");
  } catch (error) {
    setNotice(error instanceof Error ? error.message : "HTML-Bericht konnte nicht erstellt werden.", "error");
  } finally {
    button.disabled = false;
    button.textContent = "HTML-Bericht exportieren";
  }
}

const tutorialSteps = [
  { title: "Charakter verbinden", copy: "Trage links den Charakternamen ein. Server und Region helfen, das richtige öffentliche Profil zu finden. Mit „Profil laden“ werden Kampfkraft, Item-Level, Profilbild und – sofern verfügbar – die aktuelle Ausrüstung abgerufen.", highlight: "Die Profilabfrage ist schreibgeschützt. Zugangsdaten oder Spieldateien werden nicht benötigt." },
  { title: "Mehrere Profile verwalten", copy: "Über „＋ Profil“ kannst du weitere Charaktere speichern. Wähle ein Profil in der Liste, um dessen Werte anzusehen. Das kleine Fenstersymbol öffnet das verschiebbare Kompaktfenster für den jeweiligen Charakter.", highlight: "Profile und ihre letzten erfolgreichen Abrufe werden lokal auf diesem PC gespeichert." },
  { title: "Verlauf und Vergleich nutzen", copy: "Im Bereich „Charakterverlauf“ siehst du gespeicherte Änderungen, kannst den Diagrammzeitraum einstellen und Ausrüstungsstände vergleichen. Der Bereich „Vergleich“ stellt zwei Profile nebeneinander.", highlight: "Ein Verlauf entsteht ab dem ersten erfolgreichen Abruf. Identische Abrufe werden nicht erneut als Änderung gespeichert." },
  { title: "Ziele und HTML-Bericht", copy: "Unter „Ziele & Notizen“ kannst du persönliche Ausrüstungsziele und Notizen pro Charakter festhalten. Der Verlauf lässt sich als gestalteter HTML-Bericht speichern, den du im Browser öffnen oder weitergeben kannst.", highlight: "Der Bericht enthält ein BB-AION-2-Stats-Logo und einen Link zur Website. Private Notizen werden nicht in den Bericht übernommen." },
  { title: "Events, Einstellungen und Updates", copy: "Shugo-Festival, Dimensionsüberfall und Abyss-Korridor erscheinen mit ihren geplanten Countdowns. In den Einstellungen verwaltest du Meldungen, Ton, Links zu GitHub und Website sowie die manuelle Updateprüfung über GitHub.", highlight: "Das Programm bleibt ein eigenständiges Windows-Programm und ist unabhängig vom Elgato Stream Deck Plugin." }
];

function renderTutorialStep() {
  const step = tutorialSteps[tutorialStep];
  document.getElementById("tutorial-step-count").textContent = (tutorialStep + 1) + " / " + tutorialSteps.length;
  document.getElementById("tutorial-progress-bar").style.width = ((tutorialStep + 1) / tutorialSteps.length * 100) + "%";
  document.getElementById("tutorial-title").textContent = step.title;
  document.getElementById("tutorial-copy").textContent = step.copy;
  document.getElementById("tutorial-highlight").textContent = step.highlight;
  document.getElementById("tutorial-back-button").hidden = tutorialStep === 0;
  const next = document.getElementById("tutorial-next-button");
  next.querySelector("span").textContent = tutorialStep === tutorialSteps.length - 1 ? "Fertig" : "Weiter";
  next.querySelector("b").textContent = tutorialStep === tutorialSteps.length - 1 ? "✓" : "→";
}

function showTutorial() {
  tutorialStep = 0;
  renderTutorialStep();
  const dialog = document.getElementById("tutorial-dialog");
  if (!dialog.open) dialog.showModal();
}

async function finishTutorial() {
  settings.tutorialCompleted = true;
  await api.completeTutorial();
  document.getElementById("tutorial-dialog").close();
}

document.getElementById("tutorial-next-button").addEventListener("click", function() {
  if (tutorialStep >= tutorialSteps.length - 1) { void finishTutorial(); return; }
  tutorialStep += 1;
  renderTutorialStep();
});
document.getElementById("tutorial-back-button").addEventListener("click", function() {
  tutorialStep = Math.max(0, tutorialStep - 1);
  renderTutorialStep();
});
document.getElementById("tutorial-skip-button").addEventListener("click", function() { void finishTutorial(); });
document.getElementById("tutorial-dialog").addEventListener("cancel", function(event) {
  event.preventDefault();
  void finishTutorial();
});
api.onUpdateState(renderUpdateState);
function dismissUpdatePrompt() {
  updatePromptDismissedVersion = latestUpdateState?.latestVersion || "";
  document.getElementById("update-prompt-dialog").close();
}
document.getElementById("update-prompt-later").addEventListener("click", dismissUpdatePrompt);
document.getElementById("update-prompt-dialog").addEventListener("cancel", function(event) {
  event.preventDefault();
  dismissUpdatePrompt();
});
for (const id of ["settings-dialog", "tutorial-dialog"]) {
  document.getElementById(id).addEventListener("close", function() {
    if (latestUpdateState) renderUpdatePrompt(latestUpdateState);
  });
}
document.getElementById("update-prompt-action").addEventListener("click", async function(event) {
  const button = event.currentTarget;
  button.disabled = true;
  if (latestUpdateState?.status === "downloaded") {
    button.querySelector("span").textContent = t(language, "Programm wird neu gestartet …");
    const result = await api.installUpdate();
    if (!result?.ok && result?.state) renderUpdateState(result.state);
    return;
  }
  const result = await api.downloadUpdate();
  if (result?.state) renderUpdateState(result.state);
  if (!result?.ok && !result?.state) button.disabled = false;
});
api.onLanguageChanged(function(value) {
  const nextLanguage = normalizeLanguage(value);
  if (nextLanguage === language) return;
  applyUiLanguage(nextLanguage);
  if (!settings) return;
  refreshLocaleViews();
  void api.loadUpdateState().then(renderUpdateState);
});
const newsDialog = document.getElementById("news-dialog");
let pendingNews = null;
function showNews(data) {
  if (!data || newsDialog.open) return;
  document.getElementById("news-title").textContent = data.title;
  document.getElementById("news-version").textContent = "v" + data.sections[0].version;
  const close = document.getElementById("news-close");
  close.setAttribute("aria-label", data.close);
  close.title = data.close;
  const list = data.sections.map(({ version, lines }, index) => {
    const section = document.createElement("section");
    if (index > 0) {
      const heading = document.createElement("h3");
      heading.textContent = "v" + version;
      section.append(heading);
    }
    const bullets = document.createElement("ul");
    for (const line of lines) {
      const bullet = document.createElement("li");
      bullet.textContent = line;
      bullets.append(bullet);
    }
    section.append(bullets);
    return section;
  });
  document.getElementById("news-content").replaceChildren(...list);
  newsDialog.showModal();
  // Only record the version once the dialog has had a visible paint.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (newsDialog.open && !document.hidden) void api.markNewsSeen().catch(console.error);
  }));
}
function tryPendingNews() {
  if (!pendingNews || document.hidden || document.querySelector("dialog[open]")) return;
  const data = pendingNews;
  pendingNews = null;
  showNews(data);
}
document.getElementById("news-close").addEventListener("click", () => newsDialog.close());
document.getElementById("news-open").addEventListener("click", async function() {
  try {
    const data = await api.loadNews(false);
    if (!data) return;
    pendingNews = null;
    showNews(data);
  } catch (error) { console.error(error); }
});
for (const dialog of document.querySelectorAll("dialog")) dialog.addEventListener("close", tryPendingNews);
document.addEventListener("visibilitychange", tryPendingNews);
newsDialog.addEventListener("close", () => {
  if (latestUpdateState) renderUpdatePrompt(latestUpdateState);
});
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
async function initialize() {
  settings = await api.loadSettings();
  applyUiLanguage(settings.language);
  fillNotificationSettings(settings.notifications);
  fillDashboardPreferences(settings.dashboard);
  applyDashboardPreferences(settings.dashboard);
  document.getElementById("app-language").disabled = false;
  activeProfileId = settings.activeProfileId;
  petCollection.applySettings(settings.petTracker);
  petCollection.languageChanged();
  void api.loadSettingsRecovery().then(function(recovery) {
    if (!recovery) return;
    showInfoToast(recovery.restored
      ? t(language, "Die Einstellungsdatei war beschädigt. {count} Profile wurden aus der Sicherung wiederhergestellt.", { count: recovery.profiles })
      : t(language, "Die Einstellungsdatei war beschädigt und es gab keine Sicherung. Die alte Datei liegt als {file} im Programmdatenordner.", { file: recovery.damagedCopy }));
  }).catch(console.error);
  renderProfiles();
  loadProfileForm(activeEntry());
  renderUpdateState(await api.loadUpdateState());
  void refreshDpsMeterStatus();
  if (dpsMeterPollTimer) clearInterval(dpsMeterPollTimer);
  dpsMeterPollTimer = setInterval(function() { void refreshDpsMeterStatus(); }, 4000);
  window.addEventListener("focus", function() { void refreshDpsMeterStatus(); });
  await loadEventSchedule();
  const needsLocaleRefresh = settings.profiles.some(function(entry) {
    return entry.profile?.name && entry.stats && entry.stats.language !== profileLanguage(language);
  });
  let localizedRefresh = null;
  if (needsLocaleRefresh) {
    const activeEntryBeforeLocaleRefresh = activeEntry();
    const activeFetchedAtBeforeLocaleRefresh = activeEntryBeforeLocaleRefresh?.fetchedAt || 0;
    const activeStatsBeforeLocaleRefresh = JSON.stringify(activeEntryBeforeLocaleRefresh?.stats || null);
    localizedRefresh = api.refreshLocalizedProfiles().then(async function(result) {
      let activeProfileRefreshed = false;
      if (result?.ok && result.updated > 0) {
        settings = await api.loadSettings();
        renderProfiles();
        const current = activeEntry();
        activeProfileRefreshed = Boolean(current?.fetchedAt && (
          current.fetchedAt !== activeFetchedAtBeforeLocaleRefresh || JSON.stringify(current.stats || null) !== activeStatsBeforeLocaleRefresh
        ));
        if (current?.stats) renderStats(current.stats, current.fetchedAt, true);
        else renderHistory(current);
      }
      return { ...result, activeProfileRefreshed: activeProfileRefreshed };
    }).catch(function() { return { ok: false, updated: 0 }; });
  }
  syncVisibleDashboardTimers();
  if (nameField.value.trim()) {
    if (localizedRefresh) {
      void localizedRefresh.then(function(result) {
        if (!result?.activeProfileRefreshed && nameField.value.trim()) void refreshProfile(false);
      });
    }
    else void refreshProfile(false);
  }
  if (!settings.tutorialCompleted) showTutorial();
  void api.loadNews(true).then(data => {
    pendingNews = data;
    tryPendingNews();
  }).catch(console.error);
}
void initialize();

function placeMarker(x,y) {
  const map = document.getElementById("popup-map");
  const marker = document.getElementById("popup-marker");
  const mode = document.getElementById("popup-position").value;
  map.hidden = mode === "meter";
  if (mode !== "custom" && !map.hidden) {
    x = mode.endsWith("left") ? 0 : mode.endsWith("right") ? 1 : .5;
    y = mode.startsWith("bottom") ? 1 : 0;
  }
  map.dataset.x = x;
  map.dataset.y = y;
  marker.style.left = x*100+"%";
  marker.style.top = y*100+"%";
  marker.style.transform = "translate("+(-100*x)+"%,"+(-100*y)+"%)";
}
{
  const mode = document.getElementById("popup-position");
  const map = document.getElementById("popup-map");
  mode.addEventListener("change",()=>placeMarker(+map.dataset.x,+map.dataset.y));
  function drag(e) {
    const rect = map.getBoundingClientRect();
    const marker = map.firstElementChild;
    const clamp = n => Math.max(0,Math.min(1,n));
    mode.value = "custom";
    placeMarker(clamp((e.clientX-rect.left-marker.offsetWidth/2)/(rect.width-marker.offsetWidth)),
      clamp((e.clientY-rect.top-marker.offsetHeight/2)/(rect.height-marker.offsetHeight)));
  }
  map.onpointerdown = e => { map.setPointerCapture(e.pointerId); drag(e); };
  map.onpointermove = e => { if(map.hasPointerCapture(e.pointerId)) drag(e); };
  for (const button of document.querySelectorAll(".reveal-url")) {
    const input = button.previousElementSibling;
    let timer;
    function mask() {
      clearTimeout(timer);
      input.type = "password";
      button.textContent = "Anzeigen";
    }
    button.onclick = () => {
      if(input.type === "text") return mask();
      input.type = "text";
      button.textContent = "Verbergen";
      timer = setTimeout(mask,15000);
    };
    document.getElementById("settings-dialog").addEventListener("close",mask);
    window.addEventListener("blur",mask);
  }
}

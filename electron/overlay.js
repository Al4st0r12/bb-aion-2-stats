import { applyStaticTranslations, localeTag, normalizeLanguage, t } from "./i18n.mjs";
import { localizedClassName, resolveClassIcon, shouldUseProfileImage } from "./aion2-classes.mjs";

const api = window.bbAionStats;
const profileId = new URLSearchParams(window.location.search).get("profileId") || "";
let language = "de";
let numberFormat = new Intl.NumberFormat("de-DE");
let timeFormat = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });
let entry = null;
let overlaySettings = null;
let eventSchedule = null;
let scheduleBusy = false;
let toastTimer = null;
let eventClockTimer = null;

function applyUiLanguage(value) {
  language = normalizeLanguage(value);
  const locale = localeTag(language);
  numberFormat = new Intl.NumberFormat(locale);
  timeFormat = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  applyStaticTranslations(document, language);
}

applyUiLanguage("de");

function renderOverlayMeta(stats) {
  const target = document.getElementById("overlay-meta");
  const parts = [];
  if (stats.className) parts.push({ value: localizedClassName(stats.className, language) });
  if (stats.level > 0) parts.push({ value: "Level " + stats.level });
  target.replaceChildren();
  parts.forEach(function(part, index) {
    if (index) target.append(document.createTextNode(" · "));
    const span = document.createElement("span");
    span.textContent = part.value;
    target.append(span);
  });
}

function renderProfile(value) {
  if (!value) return;
  const previousRegion = entry?.profile?.region || "eu";
  entry = value;
  const profile = entry.profile || {};
  const stats = entry.stats;
  const nameElement = document.getElementById("overlay-name");
  const displayName = stats?.name || profile.name || entry.label || "Neues Profil";
  if (stats?.name || profile.name || entry.label) nameElement.dataset.noTranslate = "true";
  else delete nameElement.dataset.noTranslate;
  nameElement.textContent = displayName;
  if (stats) renderOverlayMeta(stats);
  else document.getElementById("overlay-meta").textContent = "Charakterprofil noch nicht geladen";
  document.getElementById("overlay-combat").textContent = stats ? numberFormat.format(stats.combatPower) : "—";
  document.getElementById("overlay-gear").textContent = stats ? numberFormat.format(stats.gearScore) : "—";
  document.getElementById("overlay-server").textContent = "SERVER · " + (stats?.serverName || profile.server || "—").toLocaleUpperCase();
  document.getElementById("overlay-updated").textContent = "ABRUF · " + (entry.fetchedAt ? timeFormat.format(new Date(entry.fetchedAt)) : "—");
  const avatar = document.getElementById("overlay-avatar");
  const classIcon = resolveClassIcon(stats?.className);
  const useProfileImage = shouldUseProfileImage(stats?.className);
  const fallbackImage = classIcon ? "../assets/aion2/" + classIcon : "../assets/brand/logo.png";
  avatar.onerror = function() {
    avatar.onerror = null;
    avatar.src = "../assets/brand/logo.png";
  };
  avatar.src = !useProfileImage && classIcon ? fallbackImage : "../assets/brand/logo.png";
  avatar.alt = !useProfileImage && classIcon
    ? "Klassenicon: " + localizedClassName(stats?.className, language)
    : stats?.name ? "Profilbild von " + stats.name : "BB-AION 2 Stats";
  if (useProfileImage && stats?.profileImageUrl) {
    const expectedId = entry.id;
    const expectedUrl = stats.profileImageUrl;
    void api.loadProfileImage(stats.profileImageUrl).then(function(result) {
      if (result.ok && entry?.id === expectedId && entry.stats?.profileImageUrl === expectedUrl) avatar.src = result.dataUri;
      else if (!result.ok && entry?.id === expectedId) avatar.src = fallbackImage;
    });
  }
  document.title = "BB-AION 2 Stats · " + (stats?.name || profile.name || entry.label || "Profil");
  if ((profile.region || "eu") !== previousRegion) void loadEventSchedule();
  renderEventTimers();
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

async function loadEventSchedule() {
  if (scheduleBusy || !entry) return;
  scheduleBusy = true;
  const region = entry.profile?.region || "eu";
  try {
    eventSchedule = await api.loadEvents(region);
    renderEventTimers();
  } catch {}
  finally { scheduleBusy = false; }
  if (entry && region !== (entry.profile?.region || "eu")) void loadEventSchedule();
}

function renderEventTimers() {
  const strip = document.getElementById("overlay-event-strip");
  if (!strip) return;

  if (!eventSchedule) return;
  let scheduleExpired = false;
  for (const id of ["shugo", "invasion", "abyss"]) {
    const event = eventSchedule[id];
    const active = event.phase === "active" && event.targetMs > Date.now();
    const target = active ? event.targetMs : event.startsAtMs;
    const remaining = Math.max(0, Math.ceil((target - Date.now()) / 1000));
    const tile = strip.querySelector(".mini-event." + id);
    tile.dataset.state = active ? "active" : "upcoming";
    document.getElementById("mini-state-" + id).textContent = active ? "OFFEN" : "START IN";
    document.getElementById("mini-timer-" + id).textContent = countdown(remaining);
    if (target <= Date.now()) scheduleExpired = true;
  }
  if (scheduleExpired && !scheduleBusy) void loadEventSchedule();
}

function updateCompactLayout() { renderEventTimers(); }

function stopEventClockTimer() {
  if (eventClockTimer) clearInterval(eventClockTimer);
  eventClockTimer = null;
}

function syncEventClockTimer() {
  if (document.hidden) {
    stopEventClockTimer();
    return;
  }
  renderEventTimers();
  if (!eventClockTimer) eventClockTimer = setInterval(renderEventTimers, 1000);
}

document.addEventListener("visibilitychange", syncEventClockTimer);
window.addEventListener("pagehide", stopEventClockTimer);

function showToast(alert) {
  const toast = document.getElementById("overlay-toast");
  toast.textContent = alert.title + " · " + alert.body;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { toast.hidden = true; }, 6500);
}

function updateRangeOutput(id, value, suffix) {
  document.getElementById(id).textContent = value + suffix;
}

document.getElementById("overlay-settings-button").addEventListener("click", function() {
  const panel = document.getElementById("overlay-settings");
  panel.hidden = !panel.hidden;
});
document.getElementById("overlay-close-button").addEventListener("click", function() { void api.closeOverlay(profileId); });
document.getElementById("overlay-opacity").addEventListener("input", function(event) { updateRangeOutput("opacity-value", event.target.value, " %"); });
document.getElementById("overlay-width").addEventListener("input", function(event) { updateRangeOutput("width-value", event.target.value, " px"); });
document.getElementById("overlay-height").addEventListener("input", function(event) { updateRangeOutput("height-value", event.target.value, " px"); });
document.getElementById("overlay-save-button").addEventListener("click", async function() {
  overlaySettings = await api.saveOverlaySettings({
    opacity: Number(document.getElementById("overlay-opacity").value) / 100,
    width: Number(document.getElementById("overlay-width").value),
    height: Number(document.getElementById("overlay-height").value)
  });
  document.getElementById("overlay-settings").hidden = true;
  showToast({ title: "Einstellungen", body: "Deckkraft und Fenstergröße gespeichert." });
});
window.addEventListener("resize", function() {
  updateCompactLayout();
  void api.saveOverlayBounds(profileId);
});
api.onProfileUpdated(function(update) {
  if (update?.profileId === profileId) renderProfile(update.entry);
});
api.onLanguageChanged(function(value) {
  applyUiLanguage(value);
  if (entry) renderProfile(entry);
  renderEventTimers();
});

async function initialize() {
  const result = await api.loadOverlay(profileId);
  if (!result.ok) {
    document.getElementById("overlay-name").textContent = result.error || "Profil nicht verfügbar";
    return;
  }
  applyUiLanguage(result.language);
  overlaySettings = result.overlay;
  document.getElementById("overlay-opacity").value = String(Math.round(overlaySettings.opacity * 100));
  document.getElementById("overlay-width").value = String(overlaySettings.width);
  document.getElementById("overlay-height").value = String(overlaySettings.height);
  updateRangeOutput("opacity-value", Math.round(overlaySettings.opacity * 100), " %");
  updateRangeOutput("width-value", overlaySettings.width, " px");
  updateRangeOutput("height-value", overlaySettings.height, " px");
  renderProfile(result.entry);
  await loadEventSchedule();
  updateCompactLayout();
  syncEventClockTimer();
}
void initialize();

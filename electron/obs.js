import { applyStaticTranslations, localeTag, normalizeLanguage, t } from "./i18n.mjs";
import { localizedClassName, resolveClassIcon, shouldUseProfileImage } from "./aion2-classes.mjs";

const profileId = new URLSearchParams(window.location.search).get("profileId") || "";
let language = "de";
let state = null;
let eventSchedule = null;
let requestBusy = false;
let retryAt = 0;
const numberFormat = () => new Intl.NumberFormat(localeTag(language));
const timeFormat = () => new Intl.DateTimeFormat(localeTag(language), { hour: "2-digit", minute: "2-digit" });

function applyLanguage(value) {
  language = normalizeLanguage(value);
  document.documentElement.lang = language;
  applyStaticTranslations(document, language);
}

applyLanguage("de");

function applyOverlaySize(overlay) {
  const width = Number(overlay?.width);
  const height = Number(overlay?.height);
  if (Number.isFinite(width) && width >= 320 && width <= 800) {
    document.documentElement.style.setProperty("--overlay-width", Math.round(width - 2) + "px");
  }
  if (Number.isFinite(height) && height >= 150 && height <= 500) {
    document.documentElement.style.setProperty("--overlay-height", Math.round(height - 2) + "px");
  }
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

function renderProfile(profile) {
  if (!profile) return;
  const name = document.getElementById("obs-name");
  name.textContent = profile.name || "AION 2";
  name.dataset.noTranslate = "true";
  document.getElementById("obs-meta").textContent = [localizedClassName(profile.className, language), profile.level ? "Level " + profile.level : ""].filter(Boolean).join(" · ") || "AION 2";
  document.getElementById("obs-combat").textContent = Number.isFinite(profile.combatPower) ? numberFormat().format(profile.combatPower) : "—";
  document.getElementById("obs-gear").textContent = Number.isFinite(profile.gearScore) ? numberFormat().format(profile.gearScore) : "—";
  document.getElementById("obs-server").textContent = "SERVER · " + String(profile.serverName || "—").toLocaleUpperCase(localeTag(language));
  document.getElementById("obs-updated").textContent = "ABRUF · " + (Number.isFinite(profile.fetchedAt) ? timeFormat().format(new Date(profile.fetchedAt)) : "—");
  const avatar = document.getElementById("obs-avatar");
  const classIcon = resolveClassIcon(profile.className);
  const useProfileImage = shouldUseProfileImage(profile.className);
  const classIconUrl = classIcon ? "/assets/aion2/" + classIcon : "/assets/brand/logo.png";
  avatar.onerror = function() {
    avatar.onerror = null;
    avatar.src = classIconUrl;
  };
  avatar.src = !useProfileImage && classIcon ? classIconUrl : profile.profileImageUrl || classIconUrl;
  avatar.alt = !useProfileImage && classIcon
    ? "Klassenicon: " + localizedClassName(profile.className, language)
    : profile.name ? "Profilbild von " + profile.name : "BB-AION 2 Stats";
  document.title = "BB-AION 2 Stats · " + (profile.name || "OBS");
}

function applyDisplayOptions(display) {
  const options = display || {};
  document.querySelectorAll("[data-obs-section]").forEach(function(element) {
    element.hidden = options[element.dataset.obsSection] === false;
  });
  const events = document.getElementById("obs-event-strip");
  const visibleCount = events.querySelectorAll("[data-obs-section]:not([hidden])").length;
  events.hidden = visibleCount === 0;
  events.style.gridTemplateColumns = visibleCount > 0 ? "repeat(" + visibleCount + ", minmax(0, 1fr))" : "";
}

function showConnectionProblem(messageText) {
  if (!state) {
    const name = document.getElementById("obs-name");
    name.textContent = t(language, "Keine Verbindung");
    name.dataset.noTranslate = "true";
    document.getElementById("obs-meta").textContent = t(language, "Aktiviere die OBS-Quelle in den App-Einstellungen.");
    document.getElementById("obs-server").textContent = t(language, "VERBINDUNG · OFFLINE");
    document.getElementById("obs-updated").textContent = t(language, "ABRUF · —");
    document.title = "BB-AION 2 Stats · OBS";
  }
  const message = document.getElementById("obs-message");
  message.textContent = t(language, messageText || "BB-AION 2 Stats ist gerade nicht erreichbar.");
  message.hidden = false;
}

function renderTimers() {
  if (!eventSchedule) return;
  const now = Date.now();
  for (const id of ["shugo", "invasion", "abyss"]) {
    const event = eventSchedule[id];
    if (!event) continue;
    const active = event.phase === "active" && event.targetMs > now;
    const target = active ? event.targetMs : event.startsAtMs;
    const remaining = Math.max(0, Math.ceil((target - now) / 1000));
    const card = document.querySelector('[data-event="' + id + '"]');
    card.dataset.state = active ? "active" : "upcoming";
    document.getElementById("obs-state-" + id).textContent = active
      ? t(language, "OFFEN")
      : remaining <= 30 ? t(language, "Startet gleich") : t(language, "START IN");
    document.getElementById("obs-timer-" + id).textContent = countdown(remaining);
    if (target <= now) retryAt = Math.min(retryAt || Number.POSITIVE_INFINITY, now + 5_000);
  }
  if (retryAt && now >= retryAt) {
    retryAt = 0;
    void loadState();
  }
}

async function loadState() {
  if (requestBusy) return;
  requestBusy = true;
  try {
    const query = profileId ? "?profileId=" + encodeURIComponent(profileId) : "";
    const response = await fetch("/api/state" + query, { cache: "no-store" });
    if (!response.ok) {
      const message = response.status === 503
        ? "Die OBS-Quelle ist in der Desktop-App ausgeschaltet."
        : response.status === 404 ? "Das OBS-Profil wurde nicht gefunden." : "BB-AION 2 Stats ist gerade nicht erreichbar.";
      throw new Error(message);
    }
    const next = await response.json();
    if (next.language !== language) applyLanguage(next.language);
    state = next;
    applyOverlaySize(next.overlay);
    applyDisplayOptions(next.display);
    if (next.events) eventSchedule = next.events;
    renderProfile(next.profile);
    renderTimers();
    document.getElementById("obs-message").hidden = true;
  } catch (error) {
    showConnectionProblem(error instanceof Error ? error.message : "BB-AION 2 Stats ist gerade nicht erreichbar.");
  } finally {
    requestBusy = false;
  }
}

void loadState();
setInterval(function() { void loadState(); }, 5_000);
setInterval(renderTimers, 1_000);

document.getElementById("obs-settings-button").addEventListener("click", function() {
  document.getElementById("obs-settings-panel").hidden = false;
});
document.getElementById("obs-settings-close").addEventListener("click", function() {
  document.getElementById("obs-settings-panel").hidden = true;
});
document.getElementById("obs-hide-button").addEventListener("click", function() {
  document.querySelector(".obs-card").hidden = true;
  document.getElementById("obs-restore-button").hidden = false;
});
document.getElementById("obs-restore-button").addEventListener("click", function() {
  document.querySelector(".obs-card").hidden = false;
  document.getElementById("obs-restore-button").hidden = true;
});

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
const classIcons = {
  assassin: "class_icon_assassin.png", assassine: "class_icon_assassin.png",
  chanter: "class_icon_chanter.png", kantor: "class_icon_chanter.png",
  cleric: "class_icon_cleric.png", kleriker: "class_icon_cleric.png",
  elementalist: "class_icon_elementalist.png", elementarmagier: "class_icon_elementalist.png",
  gladiator: "class_icon_gladiator.png", ranger: "class_icon_ranger.png", jaeger: "class_icon_ranger.png",
  sorcerer: "class_icon_sorcerer.png", zauberer: "class_icon_sorcerer.png",
  templar: "class_icon_templar.png", templer: "class_icon_templar.png"
};
let settings = null;
let activeProfileId = null;
let eventSchedule = null;
let lookupBusy = false;
let visibleProfileKey = "";
let audioContext = null;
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
  document.getElementById("character-name").textContent = "Noch kein Profil";
  document.getElementById("character-meta").textContent = "Charakterdaten eintragen";
  document.getElementById("combat-power").textContent = "—";
  document.getElementById("gear-score").textContent = "—";
  document.getElementById("server-region").textContent = "SERVER · —";
  document.getElementById("last-updated").textContent = "LETZTER ABRUF · —";
  const avatar = document.getElementById("profile-avatar");
  avatar.src = "../assets/brand/logo.png";
  avatar.alt = "BB-AION 2 Stats";
  setProfileState("BEREIT", "idle");
}

function renderStats(stats, fetchedAt, cached) {
  if (!stats) return;
  const identity = [stats.region, stats.serverName, stats.name].join(":").toLocaleLowerCase();
  visibleProfileKey = identity;
  document.getElementById("character-name").textContent = stats.name;
  document.getElementById("character-meta").textContent = [stats.className, stats.level > 0 ? "Level " + stats.level : "", stats.serverName].filter(Boolean).join(" · ");
  document.getElementById("combat-power").textContent = numberFormat.format(stats.combatPower);
  document.getElementById("gear-score").textContent = numberFormat.format(stats.gearScore);
  document.getElementById("server-region").textContent = "SERVER · " + stats.serverName.toLocaleUpperCase() + " · " + String(stats.region).toLocaleUpperCase();
  document.getElementById("last-updated").textContent = "LETZTER ABRUF · " + (fetchedAt ? timeFormat.format(new Date(fetchedAt)) : "—");
  const classKey = String(stats.className).toLocaleLowerCase().replace(/[\s_-]/g, "");
  const icon = classIcons[classKey];
  const avatar = document.getElementById("profile-avatar");
  avatar.src = icon ? "../assets/aion2/" + icon : "../assets/brand/logo.png";
  avatar.alt = icon ? "Klassenicon: " + stats.className : "BB-AION 2 Stats";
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
  if (update.profileId === activeProfileId) renderProfiles();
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
  await loadEventSchedule();
  setInterval(updateEventClocks, 1000);
  if (nameField.value.trim()) void refreshProfile(false);
}
void initialize();

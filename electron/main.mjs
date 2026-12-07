import { app, BrowserWindow, dialog, ipcMain, Menu, Notification, screen, shell, Tray } from "electron";
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookupCharacter, lookupEquipmentDetails } from "../build/aion2-api.js";
import { getProfileImageDataUri } from "../build/profile-image-api.js";
import { eventTimeZones, getEventSchedule } from "../src/event-schedule.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const iconPath = join(here, "../assets/brand/app.ico");
const supportedRegions = Object.keys(eventTimeZones);
const soundExtensions = new Set([".wav", ".mp3", ".ogg"]);
const maxSoundBytes = 10 * 1024 * 1024;
const defaults = {
  profiles: [], activeProfileId: null,
  overlay: { opacity: 0.9, width: 400, height: 172, positions: {} },
  notifications: { enabled: true, shugo: true, invasion: true, abyss: true, sound: "bell", volume: 65, customSoundFile: "", customSoundName: "" },
  lastNotified: {}
};

let mainWindow = null;
let tray = null;
let appIsQuitting = false;
let eventPollTimer = null;
let eventPollBusy = false;
let previousEventSchedule = null;
let previousEventRegion = "";
const overlayWindows = new Map();
const overlayBoundsTimers = new Map();
let settingsWriteQueue = Promise.resolve();

function storagePath() { return join(app.getPath("userData"), "settings.json"); }

function cleanProfile(input) {
  const region = supportedRegions.includes(input?.region) ? input.region : "eu";
  const refresh = [1, 5, 10, 15].includes(Number(input?.refreshMinutes)) ? Number(input.refreshMinutes) : 5;
  return {
    name: String(input?.name || "").trim().slice(0, 60),
    server: String(input?.server || "").trim().slice(0, 80),
    region: region,
    refreshMinutes: refresh
  };
}

function cleanProfileEntry(input, index) {
  const profile = cleanProfile(input?.profile || input || {});
  return {
    id: String(input?.id || "profile-" + (index + 1)).slice(0, 100),
    label: String(input?.label || profile.name || "Profil " + (index + 1)).trim().slice(0, 80),
    profile: profile,
    stats: input?.stats && typeof input.stats === "object" ? input.stats : null,
    fetchedAt: input?.fetchedAt || null
  };
}

function cleanOverlay(input) {
  const positions = {};
  if (input?.positions && typeof input.positions === "object") {
    for (const [id, point] of Object.entries(input.positions)) {
      if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
        positions[String(id).slice(0, 100)] = { x: Math.round(point.x), y: Math.round(point.y) };
      }
    }
  }
  return {
    opacity: Math.min(1, Math.max(0.45, Number(input?.opacity) || defaults.overlay.opacity)),
    width: Math.min(800, Math.max(320, Math.round(Number(input?.width) || defaults.overlay.width))),
    height: Math.min(500, Math.max(150, Math.round(Number(input?.height) || defaults.overlay.height))),
    positions: positions
  };
}

function cleanNotifications(input) {
  const allowedSounds = new Set(["bell", "crystal", "deep", "off", "custom"]);
  const file = String(input?.customSoundFile || "");
  return {
    enabled: input?.enabled !== false,
    shugo: input?.shugo !== false,
    invasion: input?.invasion !== false,
    abyss: input?.abyss !== false,
    sound: allowedSounds.has(input?.sound) ? input.sound : "bell",
    volume: Math.min(100, Math.max(0, Math.round(Number(input?.volume) || 0))),
    customSoundFile: basename(file),
    customSoundName: String(input?.customSoundName || "").slice(0, 120)
  };
}

async function writeSettings(settings) {
  const task = settingsWriteQueue.then(async function() {
    const target = storagePath();
    await mkdir(dirname(target), { recursive: true });
    const temp = target + ".tmp";
    await writeFile(temp, JSON.stringify(settings, null, 2), "utf8");
    await rename(temp, target);
  });
  settingsWriteQueue = task.catch(function() {});
  await task;
}

async function readSettings() {
  let saved = {};
  try { saved = JSON.parse(await readFile(storagePath(), "utf8")); } catch {}
  let profiles;
  if (Array.isArray(saved.profiles)) {
    profiles = saved.profiles.map(cleanProfileEntry);
  } else if (saved.profile) {
    profiles = [cleanProfileEntry({
      id: "profile-1", label: saved.profile.name || "Profil 1", profile: saved.profile,
      stats: saved.lastStats, fetchedAt: saved.lastFetchedAt
    }, 0)];
  } else {
    profiles = [];
  }
  if (!profiles.length) profiles.push(cleanProfileEntry({ id: "profile-1", label: "Profil 1" }, 0));
  const activeProfileId = profiles.some(function(entry) { return entry.id === saved.activeProfileId; })
    ? saved.activeProfileId : profiles[0].id;
  return {
    profiles: profiles,
    activeProfileId: activeProfileId,
    overlay: cleanOverlay({ ...defaults.overlay, ...(saved.overlay || {}) }),
    notifications: cleanNotifications({ ...defaults.notifications, ...(saved.notifications || {}) }),
    lastNotified: saved.lastNotified && typeof saved.lastNotified === "object" ? saved.lastNotified : {}
  };
}

function getEntry(settings, id) {
  return settings.profiles.find(function(entry) { return entry.id === id; }) || null;
}

function getActiveEntry(settings) {
  return getEntry(settings, settings.activeProfileId) || settings.profiles[0] || null;
}

function safeSend(window, channel, value) {
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) window.webContents.send(channel, value);
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  tray = new Tray(iconPath);
  tray.setToolTip("BB-AION 2 Stats läuft weiter");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "BB-AION 2 Stats öffnen", click: showMainWindow },
    { type: "separator" },
    { label: "Programm beenden", click: function() { app.quit(); } }
  ]));
  tray.on("double-click", showMainWindow);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1320, height: 900, minWidth: 1050, minHeight: 720,
    show: false, autoHideMenuBar: true, backgroundColor: "#06101c",
    title: "BB-AION 2 Stats", icon: iconPath,
    webPreferences: {
      preload: join(here, "preload.cjs"), contextIsolation: true,
      nodeIntegration: false, sandbox: true, backgroundThrottling: false
    }
  });
  mainWindow.once("ready-to-show", function() { mainWindow?.show(); });
  mainWindow.webContents.setWindowOpenHandler(function(details) {
    const url = new URL(details.url);
    if (url.protocol === "https:" && (url.hostname === "github.com" || url.hostname === "bbaion.nightclubcity.de")) {
      void shell.openExternal(url.href);
    }
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", function(event, url) {
    if (!url.startsWith("file:")) event.preventDefault();
  });
  mainWindow.on("close", function(event) {
    if (!appIsQuitting) { event.preventDefault(); mainWindow?.hide(); }
  });
  mainWindow.on("closed", function() { mainWindow = null; });
  void mainWindow.loadFile(join(here, "index.html"));
}

function profileIdentity(profile) {
  return [profile.region, profile.server.toLocaleLowerCase(), profile.name.toLocaleLowerCase()].join(":");
}

function openOverlay(profileId) {
  return readSettings().then(function(settings) {
    const entry = getEntry(settings, String(profileId || ""));
    if (!entry) return { ok: false, error: "Profil nicht gefunden." };
    let window = overlayWindows.get(entry.id);
    if (window && !window.isDestroyed()) {
      if (window.isMinimized()) window.restore();
      window.show();
      window.focus();
      return { ok: true };
    }
    const display = screen.getPrimaryDisplay();
    const savedPoint = settings.overlay.positions[entry.id];
    const width = settings.overlay.width;
    const height = settings.overlay.height;
    let x = savedPoint?.x ?? (display.workArea.x + display.workArea.width - width - 32);
    let y = savedPoint?.y ?? (display.workArea.y + 120 + overlayWindows.size * 28);
    const visible = screen.getAllDisplays().some(function(item) {
      const area = item.workArea;
      return x < area.x + area.width && x + width > area.x && y < area.y + area.height && y + height > area.y;
    });
    if (!visible) { x = display.workArea.x + display.workArea.width - width - 32; y = display.workArea.y + 120; }
    window = new BrowserWindow({
      x: x, y: y, width: width, height: height,
      minWidth: 320, minHeight: 150, maxWidth: 800, maxHeight: 500,
      frame: false, transparent: true, backgroundColor: "#00000000",
      resizable: true, movable: true, alwaysOnTop: true, skipTaskbar: true,
      hasShadow: false, show: false, title: "BB-AION 2 Stats · " + (entry.profile.name || entry.label),
      icon: iconPath,
      webPreferences: {
        preload: join(here, "preload.cjs"), contextIsolation: true,
        nodeIntegration: false, sandbox: true, backgroundThrottling: false
      }
    });
    overlayWindows.set(entry.id, window);
    window.setOpacity(settings.overlay.opacity);
    window.setAlwaysOnTop(true, "screen-saver");
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    window.once("ready-to-show", function() { if (!window.isDestroyed()) window.show(); });
    window.on("move", function() { saveOverlayBounds(entry.id, window); });
    window.on("resize", function() { saveOverlayBounds(entry.id, window); });
    window.on("closed", function() { overlayWindows.delete(entry.id); });
    void window.loadFile(join(here, "overlay.html"), { query: { profileId: entry.id } });
    return { ok: true };
  });
}

function saveOverlayBounds(profileId, window) {
  const existing = overlayBoundsTimers.get(profileId);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(async function() {
    overlayBoundsTimers.delete(profileId);
    if (!window || window.isDestroyed()) return;
    try {
      const settings = await readSettings();
      const bounds = window.getBounds();
      settings.overlay.positions[profileId] = { x: bounds.x, y: bounds.y };
      settings.overlay.width = bounds.width;
      settings.overlay.height = bounds.height;
      await writeSettings(settings);
    } catch {}
  }, 250);
  overlayBoundsTimers.set(profileId, timer);
}

async function saveOverlaySettings(input) {
  const settings = await readSettings();
  settings.overlay = cleanOverlay({ ...settings.overlay, ...(input || {}) });
  await writeSettings(settings);
  for (const window of overlayWindows.values()) {
    if (!window.isDestroyed()) {
      window.setOpacity(settings.overlay.opacity);
      window.setSize(settings.overlay.width, settings.overlay.height);
    }
  }
  return settings.overlay;
}

async function importNotificationSound() {
  const result = await dialog.showOpenDialog({
    title: "Benachrichtigungston auswählen",
    properties: ["openFile"],
    filters: [{ name: "Audiodateien", extensions: ["wav", "mp3", "ogg"] }]
  });
  if (result.canceled || !result.filePaths[0]) return { ok: false, canceled: true };
  const source = result.filePaths[0];
  const extension = extname(source).toLocaleLowerCase();
  if (!soundExtensions.has(extension)) return { ok: false, error: "Bitte eine WAV-, MP3- oder OGG-Datei wählen." };
  const fileInfo = await stat(source);
  if (fileInfo.size > maxSoundBytes) return { ok: false, error: "Der Ton darf höchstens 10 MB groß sein." };
  const folder = join(app.getPath("userData"), "notification-sounds");
  const fileName = "custom-alert" + extension;
  await mkdir(folder, { recursive: true });
  await copyFile(source, join(folder, fileName));
  const settings = await readSettings();
  settings.notifications.sound = "custom";
  settings.notifications.customSoundFile = fileName;
  settings.notifications.customSoundName = basename(source).slice(0, 120);
  await writeSettings(settings);
  return { ok: true, notifications: settings.notifications };
}

async function loadNotificationSound() {
  const settings = await readSettings();
  const fileName = basename(settings.notifications.customSoundFile || "");
  const extension = extname(fileName).toLocaleLowerCase();
  if (!fileName || !soundExtensions.has(extension)) return { ok: false };
  try {
    const path = join(app.getPath("userData"), "notification-sounds", fileName);
    const fileInfo = await stat(path);
    if (fileInfo.size > maxSoundBytes) return { ok: false };
    const bytes = await readFile(path);
    const mime = extension === ".mp3" ? "audio/mpeg" : extension === ".ogg" ? "audio/ogg" : "audio/wav";
    return { ok: true, dataUri: "data:" + mime + ";base64," + bytes.toString("base64") };
  } catch { return { ok: false }; }
}

function dispatchEventAlert(settings, id, startsAtMs) {
  const prefs = settings.notifications;
  if (!prefs.enabled || !prefs[id]) return;
  const details = {
    shugo: { title: "Shugo-Festival", body: "Das Shugo-Festival beginnt jetzt." },
    invasion: { title: "Dimensionsüberfall", body: "Der Dimensionsüberfall beginnt jetzt." },
    abyss: { title: "Abyss-Korridor", body: "Der Abyss-Korridor beginnt jetzt." }
  }[id];
  if (!details) return;
  const payload = { id: id, title: details.title, body: details.body, startsAtMs: startsAtMs, sound: prefs.sound, volume: prefs.volume };
  if (Notification.isSupported()) {
    const notification = new Notification({ title: details.title, body: details.body, icon: iconPath, silent: true });
    notification.on("click", showMainWindow);
    notification.show();
  }
  safeSend(mainWindow, "events:alert", payload);
  for (const window of overlayWindows.values()) safeSend(window, "events:alert", payload);
}

async function checkEventAlerts() {
  if (eventPollBusy) return;
  eventPollBusy = true;
  try {
    const settings = await readSettings();
    const active = getActiveEntry(settings);
    const region = active?.profile.region || "eu";
    const now = new Date();
    const schedule = getEventSchedule(region, now);
    const regionChanged = region !== previousEventRegion;
    if (regionChanged) { previousEventRegion = region; previousEventSchedule = null; }
    const nowMs = now.getTime();
    let changed = false;
    for (const id of ["shugo", "invasion"]) {
      const event = schedule[id];
      if (event.phase !== "active") continue;
      const key = region + ":" + id;
      if (settings.lastNotified[key] === event.startsAtMs) continue;
      settings.lastNotified[key] = event.startsAtMs;
      changed = true;
      dispatchEventAlert(settings, id, event.startsAtMs);
    }
    if (!regionChanged && previousEventSchedule) {
      const oldAbyssStart = previousEventSchedule.abyss.startsAtMs;
      if (schedule.abyss.startsAtMs !== oldAbyssStart && nowMs >= oldAbyssStart && nowMs - oldAbyssStart <= 90_000) {
        const key = region + ":abyss";
        if (settings.lastNotified[key] !== oldAbyssStart) {
          settings.lastNotified[key] = oldAbyssStart;
          changed = true;
          dispatchEventAlert(settings, "abyss", oldAbyssStart);
        }
      }
    }
    if (changed) await writeSettings(settings);
    previousEventSchedule = schedule;
  } catch {}
  finally { eventPollBusy = false; }
}

ipcMain.handle("settings:load", async function() { return readSettings(); });

ipcMain.handle("profiles:create", async function() {
  const settings = await readSettings();
  let label = "Profil " + (settings.profiles.length + 1);
  while (settings.profiles.some(function(entry) { return entry.label === label; })) label += " neu";
  const entry = cleanProfileEntry({ id: randomUUID(), label: label }, settings.profiles.length);
  settings.profiles.push(entry);
  settings.activeProfileId = entry.id;
  await writeSettings(settings);
  return settings;
});

ipcMain.handle("profiles:activate", async function(_event, profileId) {
  const settings = await readSettings();
  if (!getEntry(settings, String(profileId || ""))) return { ok: false, error: "Profil nicht gefunden." };
  settings.activeProfileId = String(profileId);
  await writeSettings(settings);
  previousEventSchedule = null;
  return { ok: true, settings: settings };
});

ipcMain.handle("profiles:delete", async function(_event, profileId) {
  const settings = await readSettings();
  if (settings.profiles.length <= 1) return { ok: false, error: "Das letzte Profil kann nicht gelöscht werden." };
  const id = String(profileId || "");
  if (!getEntry(settings, id)) return { ok: false, error: "Profil nicht gefunden." };
  settings.profiles = settings.profiles.filter(function(entry) { return entry.id !== id; });
  if (settings.activeProfileId === id) settings.activeProfileId = settings.profiles[0].id;
  const window = overlayWindows.get(id);
  if (window && !window.isDestroyed()) window.destroy();
  overlayWindows.delete(id);
  delete settings.overlay.positions[id];
  await writeSettings(settings);
  return { ok: true, settings: settings };
});

ipcMain.handle("settings:save-profile", async function(_event, input) {
  const settings = await readSettings();
  const profileId = String(input?.profileId || settings.activeProfileId);
  const entry = getEntry(settings, profileId);
  if (!entry) return { ok: false, error: "Profil nicht gefunden." };
  const profile = cleanProfile(input?.profile || input || {});
  const changed = profileIdentity(profile) !== profileIdentity(entry.profile);
  entry.profile = profile;
  entry.label = profile.name || entry.label;
  if (changed) { entry.stats = null; entry.fetchedAt = null; }
  await writeSettings(settings);
  return { ok: true, settings: settings };
});

ipcMain.handle("profile:lookup", async function(_event, input) {
  const settings = await readSettings();
  const profileId = String(input?.profileId || settings.activeProfileId);
  const entry = getEntry(settings, profileId);
  if (!entry) return { ok: false, error: "Profil nicht gefunden." };
  const profile = cleanProfile(input?.profile || entry.profile);
  if (!profile.name) return { ok: false, error: "Bitte zuerst einen Charakternamen eintragen.", lastStats: entry.stats, lastFetchedAt: entry.fetchedAt };
  try {
    const result = await lookupCharacter(profile.name, profile.server, profile.region);
    entry.profile = profile;
    entry.label = profile.name || entry.label;
    entry.stats = result.stats;
    entry.fetchedAt = result.fetchedAt;
    await writeSettings(settings);
    const update = { profileId: entry.id, entry: entry };
    safeSend(mainWindow, "profile:updated", update);
    safeSend(overlayWindows.get(entry.id), "profile:updated", update);
    return { ok: true, stats: result.stats, fetchedAt: result.fetchedAt, settings: settings };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Das Profil konnte nicht geladen werden.",
      issue: error && typeof error === "object" ? error.issue || null : null,
      lastStats: entry.stats, lastFetchedAt: entry.fetchedAt
    };
  }
});

ipcMain.handle("profile:image", async function(_event, url) {
  try { return { ok: true, dataUri: await getProfileImageDataUri(String(url || "")) }; }
  catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Profilbild nicht verfügbar." }; }
});

ipcMain.handle("profile:equipment-details", async function(_event, input) {
  const settings = await readSettings();
  const entry = getEntry(settings, String(input?.profileId || ""));
  const slotPos = Number(input?.slotPos);
  if (!entry || !entry.stats || !Number.isSafeInteger(slotPos)) {
    return { ok: false, error: "Dieses Ausrüstungsteil ist nicht verfügbar." };
  }
  try {
    const details = await lookupEquipmentDetails(entry.stats, slotPos);
    return { ok: true, details: details };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Die Itemwerte konnten nicht geladen werden." };
  }
});

ipcMain.handle("events:get", async function(_event, region) { return getEventSchedule(String(region || "eu")); });
ipcMain.handle("overlay:open", async function(_event, profileId) { return openOverlay(profileId); });
ipcMain.handle("overlay:close", async function(_event, profileId) {
  const window = overlayWindows.get(String(profileId || ""));
  if (window && !window.isDestroyed()) window.hide();
  return true;
});
ipcMain.handle("overlay:load", async function(_event, profileId) {
  const settings = await readSettings();
  const entry = getEntry(settings, String(profileId || ""));
  return entry ? { ok: true, entry: entry, overlay: settings.overlay } : { ok: false, error: "Profil nicht gefunden." };
});
ipcMain.handle("overlay:save-settings", async function(_event, input) { return saveOverlaySettings(input); });
ipcMain.handle("overlay:save-bounds", async function(_event, profileId) {
  const window = overlayWindows.get(String(profileId || ""));
  if (window && !window.isDestroyed()) saveOverlayBounds(String(profileId), window);
  return true;
});

ipcMain.handle("notifications:save", async function(_event, input) {
  const settings = await readSettings();
  settings.notifications = cleanNotifications({ ...settings.notifications, ...(input || {}) });
  await writeSettings(settings);
  return settings.notifications;
});
ipcMain.handle("notifications:choose-sound", async function() { return importNotificationSound(); });
ipcMain.handle("notifications:load-sound", async function() { return loadNotificationSound(); });

ipcMain.handle("website:open", async function() {
  await shell.openExternal("https://bbaion.nightclubcity.de/");
  return true;
});

app.setAppUserModelId("de.nightclubcity.bbaion2stats");
app.whenReady().then(function() {
  createMainWindow();
  createTray();
  void checkEventAlerts();
  eventPollTimer = setInterval(function() { void checkEventAlerts(); }, 1000);
  app.on("activate", function() {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    else showMainWindow();
  });
});
app.on("before-quit", function() {
  appIsQuitting = true;
  if (eventPollTimer) clearInterval(eventPollTimer);
  for (const timer of overlayBoundsTimers.values()) clearTimeout(timer);
});
app.on("window-all-closed", function() {});

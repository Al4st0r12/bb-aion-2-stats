import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, screen, shell, Tray } from "electron";
import electronUpdater from "electron-updater";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookupCharacter, lookupEquipmentDetails } from "../build/aion2-api.js";
import { getProfileImageDataUri } from "../build/profile-image-api.js";
import { eventTimeZones, getEventSchedule } from "../src/event-schedule.mjs";
import { normalizeLanguage, profileLanguage, t } from "./i18n.mjs";
import { notes, startNews } from "./news.mjs";
import { writeFileAtomically } from "./atomic-file.mjs";
import { cleanObsDisplay, createObsServer, OBS_DPS_HEIGHT, OBS_DPS_WIDTH, OBS_HOST, OBS_PORT, obsBrowserUrl, obsDpsBrowserUrl } from "./obs-server.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const { autoUpdater } = electronUpdater;
const iconPath = join(here, "../assets/brand/app.ico");
const supportedRegions = Object.keys(eventTimeZones);
const soundExtensions = new Set([".wav", ".mp3", ".ogg"]);
const maxSoundBytes = 10 * 1024 * 1024;
const maxHistoryEntries = 365;
const hourlyEventIntervalMs = 60 * 60_000;
const defaults = {
  language: "de",
  profiles: [], activeProfileId: null,
  dashboard: { compact: false, showEquipment: true, showEvents: true, order: "profile-first" },
  overlay: { opacity: 0.9, width: 400, height: 172, positions: {} },
  obs: { enabled: false, profileId: null },
  notifications: {
    enabled: true, shugo: true, invasion: true, abyss: true,
    reminders: { fiveMinutes: true, oneMinute: true, fifteenSeconds: true },
    eventSounds: { shugo: "inherit", invasion: "inherit", abyss: "inherit" },
    doNotDisturb: false,
    popupPosition: "top-right", popupDisplay: "cursor", popupScale: 100, popupDuration: 6,
    quietHoursEnabled: false, quietHoursStart: "22:00", quietHoursEnd: "08:00",
    sound: "bell", volume: 65, customSoundFile: "", customSoundName: ""
  },
  lastNotified: {}, tutorialCompleted: false
};

let mainWindow = null;
let tray = null;
let appIsQuitting = false;
let eventPopup = null;
const eventPopupQueue = [];
let eventPollTimer = null;
let eventPollBusy = false;
let previousEventSchedule = null;
let previousEventRegion = "";
let updateState = {
  status: "checking",
  currentVersion: app.getVersion(),
  latestVersion: null,
  percent: 0,
  detail: "Versionsprüfung wird vorbereitet."
};
let updateCheckPromise = null;
const overlayWindows = new Map();
const overlayBoundsTimers = new Map();
let obsServer = null;
let obsServerError = "";
let settingsWriteQueue = Promise.resolve();

function storagePath() { return join(app.getPath("userData"), "settings.json"); }

function dpsEngineExecutable() {
  return app.isPackaged
    ? join(process.resourcesPath, "dps-meter", "BB-AION-2-Stats-DPS.exe")
    : join(here, "../dps-engine/src-tauri/target/release/a2tools-dps-meter.exe");
}

async function startDpsMeterWithElevation() {
  if (process.platform !== "win32") return { ok: false, issue: "unsupported" };
  const executable = dpsEngineExecutable();
  try { await stat(executable); } catch { return { ok: false, issue: "not-built" }; }

  const encodedPath = Buffer.from(executable, "utf16le").toString("base64");
  const script = `$ErrorActionPreference = 'Stop'; $path = [Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('${encodedPath}')); Start-Process -FilePath $path -Verb RunAs | Out-Null`;
  const encodedScript = Buffer.from(script, "utf16le").toString("base64");
  return new Promise(function(resolve) {
    execFile("powershell.exe", ["-NoLogo", "-NoProfile", "-WindowStyle", "Hidden", "-EncodedCommand", encodedScript], {
      windowsHide: true,
      timeout: 20000,
      maxBuffer: 1024 * 32
    }, function(error) {
      resolve(error ? { ok: false, issue: "start-failed" } : { ok: true });
    });
  });
}

async function getDpsMeterStatus() {
  if (process.platform !== "win32") return { ok: false, issue: "unsupported", running: false };
  const executable = dpsEngineExecutable();
  try { await stat(executable); } catch { return { ok: false, issue: "not-built", running: false }; }
  return new Promise(function(resolve) {
    execFile("tasklist.exe", ["/FI", "IMAGENAME eq BB-AION-2-Stats-DPS.exe", "/FO", "CSV", "/NH"], {
      windowsHide: true,
      timeout: 5000,
      maxBuffer: 1024 * 32
    }, function(error, stdout) {
      if (error) resolve({ ok: false, issue: "status-failed", running: false });
      else resolve({ ok: true, running: String(stdout || "").toLowerCase().includes('"bb-aion-2-stats-dps.exe"') });
    });
  });
}

async function stopDpsMeterWithElevation() {
  if (process.platform !== "win32") return { ok: false, issue: "unsupported" };
  const executable = dpsEngineExecutable();
  try { await stat(executable); } catch { return { ok: false, issue: "not-built" }; }

  const encodedPath = Buffer.from(executable, "utf16le").toString("base64");
  const stopScript = `$ErrorActionPreference = 'Stop'; $path = [Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('${encodedPath}')); $name = [IO.Path]::GetFileName($path); $targets = @(Get-CimInstance Win32_Process -Filter (\"Name='$name'\") | Where-Object { $_.ExecutablePath -and $_.ExecutablePath -ieq $path }); if ($targets.Count -eq 0) { exit 4 }; foreach ($target in $targets) { $process = Get-Process -Id $target.ProcessId -ErrorAction SilentlyContinue; if ($process) { [void]$process.CloseMainWindow() } }; Start-Sleep -Seconds 2; foreach ($target in $targets) { $stillRunning = Get-CimInstance Win32_Process -Filter (\"ProcessId=$($target.ProcessId)\") -ErrorAction SilentlyContinue; if ($stillRunning -and $stillRunning.ExecutablePath -ieq $path) { Stop-Process -Id $target.ProcessId -Force -ErrorAction SilentlyContinue } }; exit 0`;
  const encodedStopScript = Buffer.from(stopScript, "utf16le").toString("base64");
  const launcherScript = `$ErrorActionPreference = 'Stop'; $encoded = '${encodedStopScript}'; $child = Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoLogo','-NoProfile','-WindowStyle','Hidden','-EncodedCommand',$encoded) -Verb RunAs -Wait -PassThru; exit $child.ExitCode`;
  const encodedLauncher = Buffer.from(launcherScript, "utf16le").toString("base64");
  return new Promise(function(resolve) {
    execFile("powershell.exe", ["-NoLogo", "-NoProfile", "-WindowStyle", "Hidden", "-EncodedCommand", encodedLauncher], {
      windowsHide: true,
      timeout: 90000,
      maxBuffer: 1024 * 32
    }, function(error) {
      if (!error) resolve({ ok: true });
      else if (error.code === 4) resolve({ ok: false, issue: "not-running" });
      else resolve({ ok: false, issue: "stop-failed" });
    });
  });
}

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

function safeImageUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || (url.hostname !== "profileimg.plaync.com" && !url.hostname.endsWith(".playnccdn.com"))) return "";
    return url.href.slice(0, 1200);
  } catch { return ""; }
}

function cleanHistoryItem(input) {
  if (!input || typeof input !== "object") return null;
  const slotPos = Number.isSafeInteger(input.slotPos) ? input.slotPos : null;
  return {
    id: String(input.id || "").slice(0, 100),
    slotPos: slotPos,
    slotPosName: String(input.slotPosName || "Ausrüstung").slice(0, 80),
    name: String(input.name || "Unbekanntes Item").slice(0, 120),
    grade: String(input.grade || "").slice(0, 60),
    enchantLevel: Number.isFinite(input.enchantLevel) ? Math.max(0, Math.min(100, Math.round(input.enchantLevel))) : 0,
    exceedLevel: Number.isFinite(input.exceedLevel) ? Math.max(0, Math.min(100, Math.round(input.exceedLevel))) : 0,
    itemLevel: Number.isFinite(input.itemLevel) ? Math.max(0, Math.min(100000, Math.round(input.itemLevel))) : null,
    iconUrl: safeImageUrl(input.iconUrl)
  };
}

function cleanHistory(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(-maxHistoryEntries).map(function(snapshot) {
    if (!snapshot || typeof snapshot !== "object" || !Number.isFinite(snapshot.at)) return null;
    const at = Math.round(snapshot.at);
    if (!Number.isSafeInteger(at) || Math.abs(at) > 8_640_000_000_000_000) return null;
    const equipmentAvailable = snapshot.equipmentAvailable === true && Array.isArray(snapshot.equipment);
    return {
      at: Math.max(0, at),
      combatPower: Number.isFinite(snapshot.combatPower) ? Math.max(0, Math.round(snapshot.combatPower)) : null,
      gearScore: Number.isFinite(snapshot.gearScore) ? Math.max(0, Math.round(snapshot.gearScore)) : null,
      equipmentAvailable: equipmentAvailable,
      equipment: equipmentAvailable ? snapshot.equipment.slice(0, 40).map(cleanHistoryItem).filter(Boolean) : null
    };
  }).filter(Boolean);
}

function cleanProfileEntry(input, index) {
  const profile = cleanProfile(input?.profile || input || {});
  const equipmentGoals = Array.isArray(input?.equipmentGoals) ? input.equipmentGoals.slice(0, 60).map(function(goal) {
    if (!goal || typeof goal !== "object") return null;
    const text = String(goal.text || "").trim().slice(0, 120);
    if (!text) return null;
    return {
      id: String(goal.id || randomUUID()).slice(0, 100),
      text: text,
      done: goal.done === true,
      createdAt: Number.isFinite(goal.createdAt) ? Math.max(0, Math.round(goal.createdAt)) : Date.now(),
      target: goal.target && typeof goal.target === "object" ? {
        referenceProfileId: String(goal.target.referenceProfileId || "").slice(0, 100),
        referenceName: String(goal.target.referenceName || "").slice(0, 80),
        itemId: String(goal.target.itemId || "").slice(0, 100),
        slotPos: Number.isSafeInteger(goal.target.slotPos) ? goal.target.slotPos : null,
        slotPosName: String(goal.target.slotPosName || "Ausrüstung").slice(0, 80),
        itemName: String(goal.target.itemName || "").slice(0, 120),
        grade: String(goal.target.grade || "").slice(0, 60),
        enchantLevel: Number.isFinite(goal.target.enchantLevel) ? Math.max(0, Math.min(100, Math.round(goal.target.enchantLevel))) : 0,
        itemLevel: Number.isFinite(goal.target.itemLevel) ? Math.max(0, Math.min(100000, Math.round(goal.target.itemLevel))) : null,
        iconUrl: safeImageUrl(goal.target.iconUrl)
      } : null
    };
  }).filter(Boolean) : [];
  return {
    id: String(input?.id || "profile-" + (index + 1)).slice(0, 100),
    label: String(input?.label || profile.name || "Profil " + (index + 1)).trim().slice(0, 80),
    profile: profile,
    stats: input?.stats && typeof input.stats === "object" ? input.stats : null,
    fetchedAt: input?.fetchedAt || null,
    history: cleanHistory(input?.history),
    equipmentGoals: equipmentGoals,
    notes: String(input?.notes || "").slice(0, 5000)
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

function cleanObs(input, profiles, activeProfileId) {
  const requestedId = String(input?.profileId || "");
  const profileId = profiles.some(function(entry) { return entry.id === requestedId; })
    ? requestedId : activeProfileId;
  return {
    enabled: input?.enabled === true,
    profileId: profileId,
    display: cleanObsDisplay(input?.display)
  };
}

function cleanDashboard(input) {
  return {
    compact: input?.compact === true,
    showEquipment: input?.showEquipment !== false,
    showEvents: input?.showEvents !== false,
    order: input?.order === "events-first" ? "events-first" : "profile-first"
  };
}

function cleanClockTime(value, fallback) {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback;
}

function cleanNotifications(input) {
  const allowedSounds = new Set(["bell", "crystal", "deep", "off", "custom"]);
  const allowedPositions = new Set(["top-right", "top-left", "bottom-right", "bottom-left", "top-center", "custom", "meter"]);
  const file = String(input?.customSoundFile || "");
  const eventSounds = {};
  for (const id of ["shugo", "invasion", "abyss"]) {
    const sound = input?.eventSounds?.[id];
    eventSounds[id] = sound === "inherit" || allowedSounds.has(sound) ? sound : "inherit";
  }
  const reminders = input?.reminders || {};
  const duration = Number(input?.popupDuration);
  const scale = Number(input?.popupScale);
  const requestedDisplay = String(input?.popupDisplay || "cursor");
  return {
    enabled: input?.enabled !== false,
    shugo: input?.shugo !== false,
    invasion: input?.invasion !== false,
    abyss: input?.abyss !== false,
    reminders: {
      fiveMinutes: reminders.fiveMinutes !== false,
      oneMinute: reminders.oneMinute !== false,
      fifteenSeconds: reminders.fifteenSeconds !== false
    },
    eventSounds: eventSounds,
    doNotDisturb: input?.doNotDisturb === true,
    popupX: Math.max(0, Math.min(1, Number(input?.popupX) || 0)),
    popupY: Math.max(0, Math.min(1, Number(input?.popupY) || 0)),
    popupPosition: allowedPositions.has(input?.popupPosition) ? input.popupPosition : "top-right",
    popupDisplay: requestedDisplay === "cursor" || requestedDisplay === "primary" || /^\d{1,20}$/.test(requestedDisplay) ? requestedDisplay : "cursor",
    popupScale: Number.isFinite(scale) ? Math.min(140, Math.max(75, Math.round(scale))) : 100,
    popupDuration: [4, 6, 8, 10, 15].includes(duration) ? duration : 6,
    quietHoursEnabled: input?.quietHoursEnabled === true,
    quietHoursStart: cleanClockTime(input?.quietHoursStart, defaults.notifications.quietHoursStart),
    quietHoursEnd: cleanClockTime(input?.quietHoursEnd, defaults.notifications.quietHoursEnd),
    sound: allowedSounds.has(input?.sound) ? input.sound : "bell",
    volume: Math.min(100, Math.max(0, Math.round(Number(input?.volume) || 0))),
    customSoundFile: basename(file),
    customSoundName: String(input?.customSoundName || "").slice(0, 120)
  };
}

async function persistSettingsToDisk(settings) {
  const target = storagePath();
  await writeFileAtomically(target, JSON.stringify(settings, null, 2));
}

async function writeSettings(settings) {
  const task = settingsWriteQueue.then(async function() {
    const latest = await readSettings();
    settings.language = latest.language;
    await persistSettingsToDisk(settings);
  });
  settingsWriteQueue = task.catch(function() {});
  await task;
}

async function mutateSettings(mutator) {
  const task = settingsWriteQueue.then(async function() {
    const settings = await readSettings();
    const result = await mutator(settings);
    if (result !== null) await persistSettingsToDisk(settings);
    return result;
  });
  settingsWriteQueue = task.catch(function() {});
  return task;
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
    language: normalizeLanguage(saved.language),
    profiles: profiles,
    activeProfileId: activeProfileId,
    dashboard: cleanDashboard({ ...defaults.dashboard, ...(saved.dashboard || {}) }),
    overlay: cleanOverlay({ ...defaults.overlay, ...(saved.overlay || {}) }),
    obs: cleanObs(saved.obs || defaults.obs, profiles, activeProfileId),
    notifications: cleanNotifications({ ...defaults.notifications, ...(saved.notifications || {}) }),
    lastNotified: saved.lastNotified && typeof saved.lastNotified === "object" ? saved.lastNotified : {},
    tutorialCompleted: saved.tutorialCompleted === true
  };
}

function getEntry(settings, id) {
  return settings.profiles.find(function(entry) { return entry.id === id; }) || null;
}

function getActiveEntry(settings) {
  return getEntry(settings, settings.activeProfileId) || settings.profiles[0] || null;
}

function currentObsState(settings) {
  const profileId = settings.obs.profileId || settings.activeProfileId;
  return {
    enabled: settings.obs.enabled,
    running: Boolean(obsServer?.listening),
    error: obsServerError,
    profileId: profileId,
    display: settings.obs.display,
    url: obsBrowserUrl(),
    dpsUrl: obsDpsBrowserUrl(),
    port: OBS_PORT,
    width: settings.overlay.width,
    height: settings.overlay.height,
    dpsWidth: OBS_DPS_WIDTH,
    dpsHeight: OBS_DPS_HEIGHT
  };
}

async function startObsServer() {
  if (obsServer?.listening) return;
  const server = createObsServer({
    root: join(here, ".."),
    getSettings: readSettings,
    getEventSchedule: getEventSchedule
  });
  await new Promise(function(resolve, reject) {
    const onError = function(error) {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = function() {
      server.off("error", onError);
      resolve();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(OBS_PORT, OBS_HOST);
  });
  obsServer = server;
  obsServerError = "";
}

async function stopObsServer() {
  const server = obsServer;
  obsServer = null;
  if (!server?.listening) return;
  await new Promise(function(resolve) { server.close(function() { resolve(); }); });
}

function describeObsServerError(error) {
  if (error?.code === "EADDRINUSE") return "Der lokale OBS-Port " + OBS_PORT + " ist bereits belegt. Schließe das andere Programm und versuche es erneut.";
  if (error?.code === "EACCES") return "Windows verweigert den lokalen OBS-Port " + OBS_PORT + ".";
  return "Der lokale OBS-Webserver konnte nicht gestartet werden.";
}

async function configureObsSource(input) {
  const updated = await mutateSettings(function(settings) {
    const requestedId = String(input?.profileId || settings.obs.profileId || settings.activeProfileId || "");
    if (!getEntry(settings, requestedId)) return null;
    settings.obs = {
      enabled: input?.enabled === true,
      profileId: requestedId,
      display: cleanObsDisplay(input?.display ?? settings.obs.display)
    };
    return settings;
  });
  if (!updated) return { ok: false, error: "Bitte zuerst ein gültiges Profil auswählen." };
  if (updated.obs.enabled) {
    try {
      await startObsServer();
    } catch (error) {
      obsServerError = describeObsServerError(error);
      const saved = await mutateSettings(function(settings) {
        settings.obs = { ...settings.obs, enabled: false };
        return settings;
      });
      return { ok: false, error: obsServerError, state: currentObsState(saved) };
    }
  } else {
    obsServerError = "";
    await stopObsServer();
  }
  return { ok: true, state: currentObsState(updated) };
}

function safeSend(window, channel, value) {
  if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) window.webContents.send(channel, value);
}

function publishUpdateState(values) {
  updateState = { ...updateState, ...values, currentVersion: app.getVersion() };
  safeSend(mainWindow, "updates:state", updateState);
  return updateState;
}

function readableUpdateError(error) {
  const raw = error instanceof Error ? error.message : String(error || "");
  if (/ENOTFOUND|ECONN|ETIMEDOUT|network|fetch failed|404|403/i.test(raw)) {
    return "GitHub ist gerade nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.";
  }
  return "Das Update konnte nicht abgeschlossen werden. Bitte versuche es später erneut.";
}

function configureAutoUpdater() {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) {
    updateState = {
      status: "unavailable", currentVersion: app.getVersion(), latestVersion: null, percent: 0,
      detail: process.env.PORTABLE_EXECUTABLE_DIR
        ? "Updates innerhalb des Programms sind für die portable Version nicht verfügbar."
        : "Die Versionsprüfung ist in der installierten Programmversion verfügbar."
    };
    return;
  }
  autoUpdater.crossOriginHeaders = function() { return []; };
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.allowDowngrade = false;
  autoUpdater.disableWebInstaller = true;
  autoUpdater.on("checking-for-update", function() {
    publishUpdateState({ status: "checking", latestVersion: null, percent: 0, detail: "Suche nach der neuesten Version …" });
  });
  autoUpdater.on("update-available", function(info) {
    publishUpdateState({
      status: "available", latestVersion: info.version, percent: 0,
      detail: "Version " + info.version + " ist verfügbar. Du kannst den Download jetzt starten."
    });
  });
  autoUpdater.on("update-not-available", function(info) {
    publishUpdateState({
      status: "current", latestVersion: info.version || app.getVersion(), percent: 100,
      detail: "Du verwendest bereits die aktuelle Version " + app.getVersion() + "."
    });
  });
  autoUpdater.on("download-progress", function(progress) {
    const percent = Number.isFinite(progress.percent) ? Math.min(100, Math.max(0, progress.percent)) : 0;
    publishUpdateState({
      status: "downloading", latestVersion: updateState.latestVersion, percent: percent,
      detail: "Update wird heruntergeladen · " + Math.floor(percent) + "%"
    });
  });
  autoUpdater.on("update-downloaded", function(info) {
    publishUpdateState({
      status: "downloaded", latestVersion: info.version || updateState.latestVersion, percent: 100,
      detail: "Version " + (info.version || updateState.latestVersion) + " ist bereit zur Installation."
    });
  });
  autoUpdater.on("error", function(error) {
    const failedDownload = updateState.status === "downloading";
    publishUpdateState({
      status: failedDownload ? "download-error" : "error",
      detail: readableUpdateError(error), percent: 0
    });
  });
}

async function checkForUpdates() {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return publishUpdateState({
    status: "unavailable", detail: process.env.PORTABLE_EXECUTABLE_DIR
      ? "Updates innerhalb des Programms sind für die portable Version nicht verfügbar."
      : "Die Versionsprüfung ist in der installierten Programmversion verfügbar."
  });
  if (updateCheckPromise) return updateCheckPromise;
  if (updateState.status === "downloading" || updateState.status === "downloaded") return updateState;
  publishUpdateState({ status: "checking", percent: 0, detail: "Suche nach der neuesten Version …" });
  updateCheckPromise = autoUpdater.checkForUpdates().then(function() {
    return updateState;
  }).catch(function(error) {
    if (updateState.status === "checking") publishUpdateState({ status: "error", detail: readableUpdateError(error), percent: 0 });
    return updateState;
  }).finally(function() { updateCheckPromise = null; });
  return updateCheckPromise;
}

async function downloadUpdate() {
  if (!app.isPackaged || !["available", "download-error"].includes(updateState.status)) {
    return { ok: false, state: updateState };
  }
  publishUpdateState({ status: "downloading", percent: 0, detail: "Update wird heruntergeladen …" });
  try {
    await autoUpdater.downloadUpdate();
    return { ok: true, state: updateState };
  } catch (error) {
    const state = publishUpdateState({ status: "download-error", percent: 0, detail: readableUpdateError(error) });
    return { ok: false, state: state };
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createTray() {
  tray = new Tray(iconPath);
  void readSettings().then(function(settings) { updateTrayLanguage(settings.language); });
  tray.on("double-click", showMainWindow);
}

function updateTrayLanguage(language) {
  if (!tray) return;
  tray.setToolTip(t(language, "BB-AION 2 Stats läuft weiter"));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t(language, "BB-AION 2 Stats öffnen"), click: showMainWindow },
    { type: "separator" },
    { label: t(language, "Programm beenden"), click: function() { app.quit(); } }
  ]));
}

let startupNews;
function loadStartupNews() {
  startupNews ??= (async () => {
    if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return null;
    const origin = (await readFile(join(process.resourcesPath, "install-origin.txt"), "utf8").catch(() => "")).trim();
    if (!origin.startsWith("@")) return null;
    const args = { file: join(app.getPath("userData"), "release-state.json"), current: app.getVersion(), origin };
    const state = await startNews({ ...args, show: () => false });
    return { args, state };
  })();
  return startupNews;
}

ipcMain.handle("news:load", async (event, automatic) => {
  if (event.sender !== mainWindow?.webContents) return null;
  const startup = await loadStartupNews();
  if (automatic === true && !startup?.state.pending) return null;
  const { language } = await readSettings();
  return notes(join(here, "../release-notes"), app.getVersion(), startup?.state.from, language);
});

ipcMain.handle("news:seen", async (event) => {
  if (event.sender !== mainWindow?.webContents || !mainWindow.isVisible()) return false;
  const startup = await loadStartupNews();
  if (!startup?.state.pending) return false;
  // Serialize acknowledgments if the settings button and launch trigger overlap.
  startupNews = startNews({ ...startup.args, show: () => true })
    .then(state => ({ args: startup.args, state }))
    .catch(error => { startupNews = Promise.resolve(startup); throw error; });
  return !(await startupNews).state.pending;
});

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1320, height: 900, minWidth: 1050, minHeight: 720,
    show: false, autoHideMenuBar: true, backgroundColor: "#06101c",
    title: "BB-AION 2 Stats", icon: iconPath,
    webPreferences: {
      preload: join(here, "preload.cjs"), contextIsolation: true,
      nodeIntegration: false, sandbox: true, backgroundThrottling: true
    }
  });
  mainWindow.once("ready-to-show", function() { mainWindow?.show(); });
  mainWindow.webContents.setWindowOpenHandler(function(details) {
    const url = new URL(details.url);
    if (url.protocol === "https:" && (url.hostname === "github.com" || url.hostname === "bbaion.nightclubcity.de" || url.hostname === "aion2.gamerstogether.cz")) {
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

function historySlotKey(item, index) {
  return item.slotPos !== null ? "slot:" + item.slotPos : "name:" + item.slotPosName.toLocaleLowerCase() + ":" + index;
}

function historyItemSignature(item) {
  return [item.id, item.name, item.grade, item.enchantLevel, item.exceedLevel, item.itemLevel].join("|");
}

function compareHistoryEquipment(previous, current) {
  if (!previous?.equipmentAvailable || !current?.equipmentAvailable) return [];
  const before = new Map(previous.equipment.map(function(item, index) { return [historySlotKey(item, index), item]; }));
  const after = new Map(current.equipment.map(function(item, index) { return [historySlotKey(item, index), item]; }));
  const changes = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const oldItem = before.get(key) || null;
    const newItem = after.get(key) || null;
    if (oldItem && newItem && historyItemSignature(oldItem) === historyItemSignature(newItem)) continue;
    changes.push({
      slotPos: newItem?.slotPos ?? oldItem?.slotPos ?? null,
      slotPosName: newItem?.slotPosName || oldItem?.slotPosName || "Ausrüstung",
      before: oldItem,
      after: newItem
    });
  }
  return changes;
}

function snapshotSignature(snapshot) {
  return JSON.stringify({
    combatPower: snapshot.combatPower,
    gearScore: snapshot.gearScore,
    equipmentAvailable: snapshot.equipmentAvailable,
    equipment: snapshot.equipment?.map(function(item) {
      return [item.slotPos, item.slotPosName, item.id, item.name, item.grade, item.enchantLevel, item.exceedLevel, item.itemLevel];
    }) || null
  });
}

function recordHistorySnapshot(entry, stats, fetchedAt) {
  const snapshot = {
    at: Number.isFinite(fetchedAt) ? Math.max(0, Math.round(fetchedAt)) : Date.now(),
    combatPower: Number.isFinite(stats.combatPower) ? Math.max(0, Math.round(stats.combatPower)) : null,
    gearScore: Number.isFinite(stats.gearScore) ? Math.max(0, Math.round(stats.gearScore)) : null,
    equipmentAvailable: stats.equipmentAvailable === true && Array.isArray(stats.equipment),
    equipment: stats.equipmentAvailable === true && Array.isArray(stats.equipment)
      ? stats.equipment.slice(0, 40).map(cleanHistoryItem).filter(Boolean) : null
  };
  entry.history = cleanHistory(entry.history);
  const previous = entry.history.at(-1) || null;
  if (previous && snapshotSignature(previous) === snapshotSignature(snapshot)) return null;
  const valueChanges = [];
  if (previous) {
    for (const field of [
      { key: "combatPower", label: "Kampfkraft" },
      { key: "gearScore", label: "Item-Level" }
    ]) {
      const before = previous[field.key];
      const after = snapshot[field.key];
      if (before !== null && after !== null && before !== after) {
        valueChanges.push({ label: field.label, before: before, after: after, delta: after - before });
      }
    }
  }
  const equipmentChanges = compareHistoryEquipment(previous, snapshot);
  entry.history.push(snapshot);
  entry.history = entry.history.slice(-maxHistoryEntries);
  return {
    firstSnapshot: !previous,
    changes: valueChanges,
    equipmentChanges: equipmentChanges
  };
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
        nodeIntegration: false, sandbox: true, backgroundThrottling: true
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

async function importNotificationSound(eventId) {
  const settings = await readSettings();
  const result = await dialog.showOpenDialog({
    title: t(settings.language, "Benachrichtigungston auswählen"),
    properties: ["openFile"],
    filters: [{ name: t(settings.language, "Audiodateien"), extensions: ["wav", "mp3", "ogg"] }]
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
  if (["shugo", "invasion", "abyss"].includes(eventId)) settings.notifications.eventSounds[eventId] = "custom";
  else settings.notifications.sound = "custom";
  settings.notifications.customSoundFile = fileName;
  settings.notifications.customSoundName = basename(source).slice(0, 120);
  settings.notifications = cleanNotifications(settings.notifications);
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

function showNextEventPopup() {
  if (appIsQuitting || eventPopup || eventPopupQueue.length === 0) return;
  const alert = eventPopupQueue.shift();
  const popupSettings = cleanNotifications(alert.popup || defaults.notifications);
  const displays = screen.getAllDisplays();
  const display = popupSettings.popupDisplay === "primary"
    ? screen.getPrimaryDisplay()
    : popupSettings.popupDisplay === "cursor"
      ? screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
      : displays.find(function(item) { return String(item.id) === popupSettings.popupDisplay; }) || screen.getPrimaryDisplay();
  const { workArea } = display;
  const scale = popupSettings.popupScale / 100;
  const width = Math.round(352 * scale);
  const height = Math.round(108 * scale);
  const margin = 18;
  const x = popupSettings.popupPosition === "custom" ? workArea.x + Math.round((workArea.width-width)*popupSettings.popupX) : popupSettings.popupPosition.endsWith("left") ? workArea.x + margin
    : popupSettings.popupPosition === "top-center" ? workArea.x + Math.round((workArea.width - width) / 2)
      : workArea.x + workArea.width - width - margin;
  const y = popupSettings.popupPosition === "custom" ? workArea.y + Math.round((workArea.height-height)*popupSettings.popupY) : popupSettings.popupPosition.startsWith("bottom") ? workArea.y + workArea.height - height - margin : workArea.y + margin;
  const popup = new BrowserWindow({
    width, height,
    x: Math.max(workArea.x, Math.min(x, workArea.x + workArea.width - width)),
    y: Math.max(workArea.y, Math.min(y, workArea.y + workArea.height - height)),
    show: false, frame: false, transparent: true, skipTaskbar: true,
    resizable: false, focusable: false, alwaysOnTop: true,
    webPreferences: {
      preload: join(here, "preload.cjs"), contextIsolation: true,
      nodeIntegration: false, sandbox: true, backgroundThrottling: false,
      autoplayPolicy: "no-user-gesture-required"
    }
  });
  eventPopup = popup;
  popup.setAlwaysOnTop(true, "screen-saver");
  popup.setIgnoreMouseEvents(true);
  let dismissTimer;
  popup.once("closed", function() {
    clearTimeout(dismissTimer);
    eventPopup = null;
    showNextEventPopup();
  });
  void popup.loadFile(join(here, "event-popup.html")).then(async function() {
    if (popup.isDestroyed() || appIsQuitting) return;
    popup.webContents.setZoomFactor(scale);
    safeSend(popup, "events:alert", alert);
    let embedded = false;
    if (popupSettings.popupPosition === "meter") {
      try {
        if ((await getDpsMeterStatus()).running) {
          const path = join(app.getPath("temp"), "bb-aion-event-203.json");
          const temp = path + "." + randomUUID();
          await writeFile(temp, JSON.stringify({ title: alert.title, body: alert.body || alert.kicker, until: Date.now() + popupSettings.popupDuration * 1000 }), {flag:"wx"});
          await rename(temp, path);
          embedded = true;
        }
      } catch { /* Keep the normal desktop alert available. */ }
    }
    if (popup.isDestroyed()) return;
    if (!embedded) popup.showInactive();
    dismissTimer = setTimeout(function() {
      if (!popup.isDestroyed()) popup.close();
    }, popupSettings.popupDuration * 1000);
  }).catch(function() {
    if (!popup.isDestroyed()) popup.destroy();
  });
}

function dispatchEventAlert(settings, id, startsAtMs, reminderSeconds, closesAtMs) {
  const prefs = settings.notifications;
  if (!prefs.enabled || !prefs[id] || prefs.doNotDisturb || isInQuietHours(prefs, new Date())) return;
  const germanDetails = {
    shugo: { title: "Shugo-Festival", body: "Das Shugo-Festival beginnt jetzt.", reminder: "Das Shugo-Festival beginnt in {time}." },
    invasion: { title: "Dimensionsüberfall", body: "Der Dimensionsüberfall beginnt jetzt.", reminder: "Der Dimensionsüberfall beginnt in {time}." },
    abyss: { title: "Abyss-Korridor", body: "Der Abyss-Korridor beginnt jetzt.", reminder: "Der Abyss-Korridor beginnt in {time}." }
  }[id];
  if (!germanDetails) return;
  const reminderLabel = t(settings.language, reminderSeconds === 300 ? "5 Minuten" : reminderSeconds === 60 ? "1 Minute" : "15 Sekunden");
  const details = {
    title: t(settings.language, germanDetails.title),
    body: reminderSeconds ? t(settings.language, germanDetails.reminder, { time: reminderLabel }) : t(settings.language, germanDetails.body)
  };
  const eventSound = prefs.eventSounds[id];
  eventPopupQueue.push({
    id, ...details, startsAtMs, closesAtMs, language: settings.language,
    kicker: reminderSeconds ? t(settings.language, "Erinnerung · {time}", { time: reminderLabel }) : t(settings.language, "Event beginnt"),
    sound: eventSound && eventSound !== "inherit" ? eventSound : prefs.sound,
    volume: prefs.volume,
    popup: prefs
  });
  showNextEventPopup();
}

function isInQuietHours(prefs, date) {
  if (!prefs.quietHoursEnabled) return false;
  const toMinutes = function(value) {
    const [hours, minutes] = String(value || "").split(":").map(Number);
    return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : null;
  };
  const start = toMinutes(prefs.quietHoursStart);
  const end = toMinutes(prefs.quietHoursEnd);
  if (start === null || end === null || start === end) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  return start < end ? now >= start && now < end : now >= start || now < end;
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
      const nextStartMs = event.phase === "active" ? event.startsAtMs + hourlyEventIntervalMs : event.startsAtMs;
      if (event.phase === "active") {
        const key = region + ":" + id;
        if (settings.lastNotified[key] !== event.startsAtMs) {
          settings.lastNotified[key] = event.startsAtMs;
          changed = true;
          dispatchEventAlert(settings, id, event.startsAtMs, undefined, event.targetMs);
        }
      }
      const reminderChecks = [
        [300, settings.notifications.reminders.fiveMinutes],
        [60, settings.notifications.reminders.oneMinute],
        [15, settings.notifications.reminders.fifteenSeconds]
      ];
      for (const [seconds, enabled] of reminderChecks) {
        const alertAtMs = nextStartMs - seconds * 1000;
        if (!enabled || nowMs < alertAtMs || nowMs - alertAtMs > 5000) continue;
        const reminderKey = region + ":" + id + ":reminder-" + seconds;
        if (settings.lastNotified[reminderKey] === nextStartMs) continue;
        settings.lastNotified[reminderKey] = nextStartMs;
        changed = true;
        dispatchEventAlert(settings, id, nextStartMs, seconds);
      }
    }
    const abyssNextStartMs = schedule.abyss.startsAtMs;
    for (const [seconds, enabled] of [
      [300, settings.notifications.reminders.fiveMinutes],
      [60, settings.notifications.reminders.oneMinute],
      [15, settings.notifications.reminders.fifteenSeconds]
    ]) {
      const alertAtMs = abyssNextStartMs - seconds * 1000;
      if (!enabled || nowMs < alertAtMs || nowMs - alertAtMs > 5000) continue;
      const reminderKey = region + ":abyss:reminder-" + seconds;
      if (settings.lastNotified[reminderKey] === abyssNextStartMs) continue;
      settings.lastNotified[reminderKey] = abyssNextStartMs;
      changed = true;
      dispatchEventAlert(settings, "abyss", abyssNextStartMs, seconds);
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
    const cutoff = nowMs - 14 * 24 * 60 * 60_000;
    for (const [key, value] of Object.entries(settings.lastNotified)) {
      if (!Number.isFinite(value) || value < cutoff) { delete settings.lastNotified[key]; changed = true; }
    }
    if (changed) await writeSettings(settings);
    previousEventSchedule = schedule;
  } catch {}
  finally { eventPollBusy = false; }
}

ipcMain.handle("settings:load", async function() { return readSettings(); });
ipcMain.handle("settings:save-dashboard", async function(event, input) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "Dashboard-Einstellungen konnten nicht gespeichert werden." };
  const dashboard = cleanDashboard(input);
  const settings = await mutateSettings(function(current) {
    current.dashboard = dashboard;
    return current;
  });
  return { ok: true, settings: settings };
});
ipcMain.handle("settings:save-language", async function(event, value) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "Einstellungen konnten nicht gespeichert werden." };
  const settings = await mutateSettings(function(current) {
    current.language = normalizeLanguage(value);
    return current;
  });
  updateTrayLanguage(settings.language);
  safeSend(mainWindow, "language:changed", settings.language);
  for (const window of overlayWindows.values()) safeSend(window, "language:changed", settings.language);
  return { ok: true, settings: settings };
});
ipcMain.handle("tutorial:complete", async function(event) {
  if (event.sender !== mainWindow?.webContents) return false;
  const settings = await readSettings();
  settings.tutorialCompleted = true;
  await writeSettings(settings);
  return true;
});
ipcMain.handle("obs:load", async function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false };
  const settings = await readSettings();
  if (settings.obs.enabled && !obsServer?.listening && !obsServerError) {
    try { await startObsServer(); }
    catch (error) { obsServerError = describeObsServerError(error); }
  }
  return { ok: true, state: currentObsState(settings) };
});
ipcMain.handle("obs:configure", async function(event, input) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "OBS-Einstellungen konnten nicht gespeichert werden." };
  return configureObsSource(input);
});
ipcMain.handle("obs:copy-url", async function(event, profileId) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "OBS-URL kann nicht kopiert werden." };
  const settings = await readSettings();
  const entry = getEntry(settings, String(profileId || settings.obs.profileId || ""));
  if (!entry) return { ok: false, error: "Bitte zuerst ein gültiges Profil auswählen." };
  const url = obsBrowserUrl();
  clipboard.writeText(url);
  return { ok: true, url: url };
});
ipcMain.handle("obs:copy-dps-url", async function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "OBS-URL kann nicht kopiert werden." };
  const settings = await readSettings();
  if (settings.obs?.enabled !== true) return { ok: false, error: "Bitte zuerst die OBS-Browser-Quelle aktivieren." };
  const url = obsDpsBrowserUrl();
  clipboard.writeText(url);
  return { ok: true, url: url };
});
ipcMain.handle("brand:logo", async function(event) {
  if (event.sender !== mainWindow?.webContents) return "";
  try { return "data:image/png;base64," + (await readFile(join(here, "../assets/brand/logo.png"))).toString("base64"); }
  catch { return ""; }
});
ipcMain.handle("reports:export-html", async function(event, input) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "HTML-Export nicht verfügbar." };
  const html = (typeof input?.html === "string" ? input.html : "").trimStart();
  if (!/^<!doctype\s+html(?:\s|>)/i.test(html) || Buffer.byteLength(html, "utf8") > 10 * 1024 * 1024) {
    return { ok: false, error: "Der HTML-Bericht ist ungültig oder zu groß." };
  }
  const safeName = String(input?.name || "Charakter")
    .replace(/[<>:\"/\\|?*\x00-\x1f]/g, "-").trim().slice(0, 70) || "Charakter";
  const timestamp = new Date().toISOString().replace("T", "_").replace(/[:.]/g, "-").replace(/Z$/, "");
  const downloadsPath = app.getPath("downloads");
  const filePath = join(downloadsPath, "BB-AION-2-Stats-" + safeName + "-" + timestamp + ".html");
  try {
    await mkdir(downloadsPath, { recursive: true });
    await writeFile(filePath, html, { encoding: "utf8", flag: "wx" });
    return { ok: true, filePath: filePath };
  } catch {
    return { ok: false, error: "Der Bericht konnte nicht im Download-Ordner gespeichert werden. Prüfe den verfügbaren Speicherplatz und versuche es erneut." };
  }
});
ipcMain.handle("updates:load-state", function() { return updateState; });
ipcMain.handle("updates:check", function(event) {
  if (event.sender !== mainWindow?.webContents) return { status: "error", detail: "Updateprüfung nicht verfügbar." };
  return checkForUpdates();
});
ipcMain.handle("updates:download", function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, state: updateState };
  return downloadUpdate();
});
ipcMain.handle("updates:install", function(event) {
  if (event.sender !== mainWindow?.webContents || !app.isPackaged || updateState.status !== "downloaded") {
    return { ok: false, state: updateState };
  }
  setTimeout(function() { autoUpdater.quitAndInstall(true, true); }, 200);
  return { ok: true };
});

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
  if (changed) { entry.stats = null; entry.fetchedAt = null; entry.history = []; }
  await writeSettings(settings);
  return { ok: true, settings: settings };
});

ipcMain.handle("profiles:save-workspace", async function(event, input) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, error: "Profildaten konnten nicht gespeichert werden." };
  const settings = await readSettings();
  const entry = getEntry(settings, String(input?.profileId || ""));
  if (!entry) return { ok: false, error: "Profil nicht gefunden." };
  entry.notes = String(input?.notes || "").slice(0, 5000);
  entry.equipmentGoals = cleanProfileEntry({ equipmentGoals: input?.equipmentGoals }, 0).equipmentGoals;
  await writeSettings(settings);
  return { ok: true, entry: entry, settings: settings };
});

ipcMain.handle("profile:lookup", async function(_event, input) {
  const settings = await readSettings();
  const profileId = String(input?.profileId || settings.activeProfileId);
  const entry = getEntry(settings, profileId);
  if (!entry) return { ok: false, error: "Profil nicht gefunden." };
  const profile = cleanProfile(input?.profile || entry.profile);
  if (!profile.name) return { ok: false, error: "Bitte zuerst einen Charakternamen eintragen.", lastStats: entry.stats, lastFetchedAt: entry.fetchedAt };
  try {
    const result = await lookupCharacter(profile.name, profile.server, profile.region, profileLanguage(settings.language));
    let commitError = "";
    const committed = await mutateSettings(function(latestSettings) {
      const latestEntry = getEntry(latestSettings, profileId);
      if (profileLanguage(latestSettings.language) !== result.stats.language) {
        commitError = "Die Programmsprache wurde geändert. Bitte den Profilabruf erneut starten.";
        return null;
      }
      if (!latestEntry || profileIdentity(latestEntry.profile) !== profileIdentity(profile)) {
        commitError = "Das Profil wurde während des Abrufs geändert. Bitte erneut laden.";
        return null;
      }
      const historyChange = recordHistorySnapshot(latestEntry, result.stats, result.fetchedAt);
      latestEntry.profile = profile;
      latestEntry.label = profile.name || latestEntry.label;
      latestEntry.stats = result.stats;
      latestEntry.fetchedAt = result.fetchedAt;
      return { settings: latestSettings, entry: latestEntry, historyChange: historyChange };
    });
    if (!committed) return { ok: false, error: commitError || "Das Profil konnte nicht gespeichert werden." };
    const latestEntry = committed.entry;
    const latestSettings = committed.settings;
    const historyChange = committed.historyChange;
    const update = { profileId: latestEntry.id, entry: latestEntry, historyChange: historyChange };
    safeSend(mainWindow, "profile:updated", update);
    safeSend(overlayWindows.get(latestEntry.id), "profile:updated", update);
    return { ok: true, stats: result.stats, fetchedAt: result.fetchedAt, settings: latestSettings, historyChange: historyChange };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Das Profil konnte nicht geladen werden.",
      issue: error && typeof error === "object" ? error.issue || null : null,
      lastStats: entry.stats, lastFetchedAt: entry.fetchedAt
    };
  }
});

ipcMain.handle("profiles:refresh-localized", async function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, updated: 0 };
  const initialSettings = await readSettings();
  const language = profileLanguage(initialSettings.language);
  let updated = 0;
  for (let index = 0; index < initialSettings.profiles.length; index += 1) {
    const candidate = initialSettings.profiles[index];
    if (!candidate.profile.name) continue;
    try {
      const result = await lookupCharacter(candidate.profile.name, candidate.profile.server, candidate.profile.region, language);
      let languageWasChanged = false;
      const latestEntry = await mutateSettings(function(latestSettings) {
        if (profileLanguage(latestSettings.language) !== language) { languageWasChanged = true; return null; }
        const currentEntry = getEntry(latestSettings, candidate.id);
        if (!currentEntry || profileIdentity(currentEntry.profile) !== profileIdentity(candidate.profile)) return null;
        currentEntry.stats = result.stats;
        currentEntry.fetchedAt = result.fetchedAt;
        return currentEntry;
      });
      if (languageWasChanged) break;
      if (!latestEntry) continue;
      const update = { profileId: latestEntry.id, entry: latestEntry, historyChange: null, localeRefresh: true };
      safeSend(mainWindow, "profile:updated", update);
      safeSend(overlayWindows.get(latestEntry.id), "profile:updated", update);
      updated += 1;
    } catch {}
    if (index < initialSettings.profiles.length - 1) await new Promise(function(resolve) { setTimeout(resolve, 800); });
  }
  return { ok: true, updated: updated };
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
    const requestOptions = input?.quickReport === true ? { timeoutMs: 3_500, attempts: 1 } : undefined;
    const details = await lookupEquipmentDetails(entry.stats, slotPos, requestOptions);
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
  return entry ? { ok: true, entry: entry, overlay: settings.overlay, language: settings.language } : { ok: false, error: "Profil nicht gefunden." };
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
ipcMain.handle("notifications:get-displays", async function(event) {
  if (event.sender !== mainWindow?.webContents) return [];
  const settings = await readSettings();
  const primaryId = String(screen.getPrimaryDisplay().id);
  return screen.getAllDisplays().map(function(display, index) {
    const area = display.workArea;
    return {
      id: String(display.id),
      label: t(settings.language, "Bildschirm {number}", { number: index + 1 })
        + (String(display.id) === primaryId ? " · " + t(settings.language, "Hauptbildschirm") : "")
        + " · " + area.width + " × " + area.height
    };
  });
});
ipcMain.handle("notifications:choose-sound", async function(_event, eventId) {
  const selectedEvent = ["shugo", "invasion", "abyss"].includes(eventId) ? eventId : "";
  return importNotificationSound(selectedEvent);
});
ipcMain.handle("notifications:load-sound", async function() { return loadNotificationSound(); });
ipcMain.handle("notifications:preview", async function(event, input) {
  if (event.sender !== mainWindow?.webContents) return false;
  const { language } = await readSettings();
  const prefs = cleanNotifications(input);
  const { volume } = prefs;
  const sound = prefs.eventSounds.shugo !== "inherit" ? prefs.eventSounds.shugo : prefs.sound;
  if (eventPopup || eventPopupQueue.length) return false;
  eventPopupQueue.push({
    id: "shugo", language, sound, volume,
    kicker: t(language, "Vorschau der Eventmeldung"),
    title: t(language, "Shugo-Festival"),
    closesAtMs: Date.now() + 180_000,
    popup: prefs
  });
  showNextEventPopup();
  return true;
});

ipcMain.handle("dps-meter:start", async function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, issue: "unauthorized" };
  return startDpsMeterWithElevation();
});
ipcMain.handle("dps-meter:status", async function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, issue: "unauthorized", running: false };
  return getDpsMeterStatus();
});
ipcMain.handle("dps-meter:stop", async function(event) {
  if (event.sender !== mainWindow?.webContents) return { ok: false, issue: "unauthorized" };
  return stopDpsMeterWithElevation();
});

ipcMain.handle("website:open", async function(event) {
  if (event.sender !== mainWindow?.webContents) return false;
  await shell.openExternal("https://bbaion.nightclubcity.de/");
  return true;
});
ipcMain.handle("github:open", async function(event) {
  if (event.sender !== mainWindow?.webContents) return false;
  await shell.openExternal("https://github.com/Al4st0r12/bb-aion-2-stats");
  return true;
});

app.setAppUserModelId("de.nightclubcity.bbaion2stats");
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(function() {
  app.on("second-instance",showMainWindow);
  configureAutoUpdater();
  createMainWindow();
  createTray();
  void readSettings().then(async function(settings) {
    if (!settings.obs.enabled) return;
    try { await startObsServer(); }
    catch (error) { obsServerError = describeObsServerError(error); }
  });
  if (app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR) setTimeout(function() { void checkForUpdates(); }, 5000);
  void checkEventAlerts();
  eventPollTimer = setInterval(function() { void checkEventAlerts(); }, 1000);
  app.on("activate", function() {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    else showMainWindow();
  });
});
app.on("before-quit", function() {
  appIsQuitting = true;
  const obs = obsServer;
  obsServer = null;
  if (obs?.listening) obs.close();
  if (eventPollTimer) clearInterval(eventPollTimer);
  for (const timer of overlayBoundsTimers.values()) clearTimeout(timer);
});
app.on("window-all-closed", function() {});

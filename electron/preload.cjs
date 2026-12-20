const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("bbAionStats", Object.freeze({
  loadNews: automatic => ipcRenderer.invoke("news:load", automatic === true),
  markNewsSeen: () => ipcRenderer.invoke("news:seen"),
  loadSettings: function() { return ipcRenderer.invoke("settings:load"); },
  saveDashboardSettings: function(settings) { return ipcRenderer.invoke("settings:save-dashboard", settings); },
  saveLanguage: function(language) { return ipcRenderer.invoke("settings:save-language", language); },
  refreshLocalizedProfiles: function() { return ipcRenderer.invoke("profiles:refresh-localized"); },
  completeTutorial: function() { return ipcRenderer.invoke("tutorial:complete"); },
  loadBrandLogo: function() { return ipcRenderer.invoke("brand:logo"); },
  exportHtmlReport: function(input) { return ipcRenderer.invoke("reports:export-html", input); },
  loadUpdateState: function() { return ipcRenderer.invoke("updates:load-state"); },
  checkForUpdates: function() { return ipcRenderer.invoke("updates:check"); },
  downloadUpdate: function() { return ipcRenderer.invoke("updates:download"); },
  installUpdate: function() { return ipcRenderer.invoke("updates:install"); },
  createProfile: function() { return ipcRenderer.invoke("profiles:create"); },
  activateProfile: function(profileId) { return ipcRenderer.invoke("profiles:activate", profileId); },
  deleteProfile: function(profileId) { return ipcRenderer.invoke("profiles:delete", profileId); },
  saveProfile: function(profileId, profile) { return ipcRenderer.invoke("settings:save-profile", { profileId: profileId, profile: profile }); },
  saveProfileWorkspace: function(profileId, notes, equipmentGoals) {
    return ipcRenderer.invoke("profiles:save-workspace", { profileId: profileId, notes: notes, equipmentGoals: equipmentGoals });
  },
  lookupCharacter: function(profileId, profile) { return ipcRenderer.invoke("profile:lookup", { profileId: profileId, profile: profile }); },
  loadProfileImage: function(url) { return ipcRenderer.invoke("profile:image", url); },
  loadEquipmentDetails: function(profileId, slotPos, options) { return ipcRenderer.invoke("profile:equipment-details", { profileId: profileId, slotPos: slotPos, quickReport: options?.quickReport === true }); },
  loadEvents: function(region) { return ipcRenderer.invoke("events:get", region); },
  openOverlay: function(profileId) { return ipcRenderer.invoke("overlay:open", profileId); },
  closeOverlay: function(profileId) { return ipcRenderer.invoke("overlay:close", profileId); },
  loadOverlay: function(profileId) { return ipcRenderer.invoke("overlay:load", profileId); },
  saveOverlaySettings: function(settings) { return ipcRenderer.invoke("overlay:save-settings", settings); },
  saveOverlayBounds: function(profileId) { return ipcRenderer.invoke("overlay:save-bounds", profileId); },
  loadObsSource: function() { return ipcRenderer.invoke("obs:load"); },
  configureObsSource: function(settings) { return ipcRenderer.invoke("obs:configure", settings); },
  copyObsUrl: function(profileId) { return ipcRenderer.invoke("obs:copy-url", profileId); },
  copyObsDpsUrl: function() { return ipcRenderer.invoke("obs:copy-dps-url"); },
  saveNotifications: function(settings) { return ipcRenderer.invoke("notifications:save", settings); },
  loadNotificationDisplays: function() { return ipcRenderer.invoke("notifications:get-displays"); },
  chooseNotificationSound: function(eventId) { return ipcRenderer.invoke("notifications:choose-sound", eventId || ""); },
  loadNotificationSound: function() { return ipcRenderer.invoke("notifications:load-sound"); },
  previewEventAlert: function(settings) { return ipcRenderer.invoke("notifications:preview", settings); },
  startDpsMeter: function() { return ipcRenderer.invoke("dps-meter:start"); },
  stopDpsMeter: function() { return ipcRenderer.invoke("dps-meter:stop"); },
  getDpsMeterStatus: function() { return ipcRenderer.invoke("dps-meter:status"); },
  openWebsite: function() { return ipcRenderer.invoke("website:open"); },
  openGithub: function() { return ipcRenderer.invoke("github:open"); },
  onProfileUpdated: function(callback) {
    const listener = function(_event, value) { callback(value); };
    ipcRenderer.on("profile:updated", listener);
    return function() { ipcRenderer.removeListener("profile:updated", listener); };
  },
  onLanguageChanged: function(callback) {
    const listener = function(_event, value) { callback(value); };
    ipcRenderer.on("language:changed", listener);
    return function() { ipcRenderer.removeListener("language:changed", listener); };
  },
  onUpdateState: function(callback) {
    const listener = function(_event, value) { callback(value); };
    ipcRenderer.on("updates:state", listener);
    return function() { ipcRenderer.removeListener("updates:state", listener); };
  },
  onEventAlert: function(callback) {
    const listener = function(_event, value) { callback(value); };
    ipcRenderer.on("events:alert", listener);
    return function() { ipcRenderer.removeListener("events:alert", listener); };
  }
}));

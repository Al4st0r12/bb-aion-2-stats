const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("bbAionStats", Object.freeze({
  loadNews: automatic => ipcRenderer.invoke("news:load", automatic === true),
  markNewsSeen: () => ipcRenderer.invoke("news:seen"),
  loadSettings: function() { return ipcRenderer.invoke("settings:load"); },
  loadSettingsRecovery: function() { return ipcRenderer.invoke("settings:recovery"); },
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
  loadPetRadar: function() { return ipcRenderer.invoke("pets:radar"); },
  loadPetCollection: function() { return ipcRenderer.invoke("pets:collection"); },
  savePetSettings: function(settings) { return ipcRenderer.invoke("pets:save-settings", settings); },
  setPetFavourite: function(id, on) { return ipcRenderer.invoke("pets:favourite", id, on); },
  setPetGoal: function(id, level) { return ipcRenderer.invoke("pets:goal", id, level); },
  resetPetSession: function() { return ipcRenderer.invoke("pets:reset-session"); },
  openPetMap: function(id) { return ipcRenderer.invoke("pets:map-open", id); },
  closePetMap: function() { return ipcRenderer.invoke("pets:map-close"); },
  loadPetMap: function() { return ipcRenderer.invoke("pets:map"); },
  onPetMap: function(callback) { ipcRenderer.on("pets:map", function(_event, value) { callback(value); }); },
  onPetDesign: function(callback) { ipcRenderer.on("pets:design", function(_event, value) { callback(value); }); },
  onPetView: function(callback) { ipcRenderer.on("pets:view", function(_event, value) { callback(value); }); },
  onPetSettings: function(callback) { ipcRenderer.on("pets:settings", function(_event, value) { callback(value); }); },
  onPetChanged: function(callback) { ipcRenderer.on("pets:changed", function() { callback(); }); },
  onPetNotice: function(callback) { ipcRenderer.on("pets:notice", function(_event, value) { callback(value); }); },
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

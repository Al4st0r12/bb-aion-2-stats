const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("bbAionStats", Object.freeze({
  loadSettings: function() { return ipcRenderer.invoke("settings:load"); },
  loadUpdateState: function() { return ipcRenderer.invoke("updates:load-state"); },
  checkForUpdates: function() { return ipcRenderer.invoke("updates:check"); },
  downloadUpdate: function() { return ipcRenderer.invoke("updates:download"); },
  installUpdate: function() { return ipcRenderer.invoke("updates:install"); },
  createProfile: function() { return ipcRenderer.invoke("profiles:create"); },
  activateProfile: function(profileId) { return ipcRenderer.invoke("profiles:activate", profileId); },
  deleteProfile: function(profileId) { return ipcRenderer.invoke("profiles:delete", profileId); },
  saveProfile: function(profileId, profile) { return ipcRenderer.invoke("settings:save-profile", { profileId: profileId, profile: profile }); },
  lookupCharacter: function(profileId, profile) { return ipcRenderer.invoke("profile:lookup", { profileId: profileId, profile: profile }); },
  loadProfileImage: function(url) { return ipcRenderer.invoke("profile:image", url); },
  loadEquipmentDetails: function(profileId, slotPos) { return ipcRenderer.invoke("profile:equipment-details", { profileId: profileId, slotPos: slotPos }); },
  loadEvents: function(region) { return ipcRenderer.invoke("events:get", region); },
  openOverlay: function(profileId) { return ipcRenderer.invoke("overlay:open", profileId); },
  closeOverlay: function(profileId) { return ipcRenderer.invoke("overlay:close", profileId); },
  loadOverlay: function(profileId) { return ipcRenderer.invoke("overlay:load", profileId); },
  saveOverlaySettings: function(settings) { return ipcRenderer.invoke("overlay:save-settings", settings); },
  saveOverlayBounds: function(profileId) { return ipcRenderer.invoke("overlay:save-bounds", profileId); },
  saveNotifications: function(settings) { return ipcRenderer.invoke("notifications:save", settings); },
  chooseNotificationSound: function() { return ipcRenderer.invoke("notifications:choose-sound"); },
  loadNotificationSound: function() { return ipcRenderer.invoke("notifications:load-sound"); },
  openWebsite: function() { return ipcRenderer.invoke("website:open"); },
  onProfileUpdated: function(callback) {
    const listener = function(_event, value) { callback(value); };
    ipcRenderer.on("profile:updated", listener);
    return function() { ipcRenderer.removeListener("profile:updated", listener); };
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

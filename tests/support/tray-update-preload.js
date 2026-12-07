"use strict";

// Test-only preload for tests/tray-update-e2e.js: the three bridge calls the
// tray's Check for Updates… uses, answered by the test (not GitHub), and the
// real "tray-update-check" message from the main process.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  checkForUpdates: () => ipcRenderer.invoke("test-update-check"),
  openExternal: (url) => ipcRenderer.invoke("test-open-external", String(url)),
  onTrayUpdateCheck: (callback) => {
    ipcRenderer.on("tray-update-check", () => callback());
  }
});

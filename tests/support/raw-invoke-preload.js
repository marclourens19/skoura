"use strict";

// Test-only session preload (tests/notes-window-e2e.js): stands in for a
// compromised page, which could call any channel, so the test can check that
// the main process itself refuses what a window may not ask.
const { contextBridge, ipcRenderer } = require("electron");

try {
  contextBridge.exposeInMainWorld("rawInvokeForTestBridge", (channel, ...args) => ipcRenderer.invoke(String(channel), ...args));
} catch {
  // A page that already has it needs nothing more.
}

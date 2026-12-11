"use strict";

// Skoura's page with the notes calls there from the start, as the app's own
// preload has them, so what runs at start-up can use them. Saving the study
// data always works. Restores are answered by the test's main process.

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  persistStore: async () => ({ ok: true }),
  notes: {
    loadNotebook: () => ipcRenderer.invoke("notes-load-notebook"),
    saveNotebook: (notebook) => ipcRenderer.invoke("notes-save-notebook", notebook),
    loadPage: (id) => ipcRenderer.invoke("notes-load-page", String(id)),
    savePage: (page) => ipcRenderer.invoke("notes-save-page", page),
    deletePage: (id) => ipcRenderer.invoke("notes-delete-page", String(id)),
    restoreBegin: async () => ({ ok: true }),
    restoreEnd: async () => ({ ok: true }),
    exportMarkdown: async () => ({ ok: true }),
    onSaveNow: () => () => {}
  }
});

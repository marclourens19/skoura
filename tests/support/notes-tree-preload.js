"use strict";

// The notes calls alone, for tests that run Skoura's page without the app's
// own preload: the page hands them to Notes as window.desktop.notes.

const { contextBridge, ipcRenderer } = require("electron");

// As in the app's preload: the test asks the page to save at once, as Skoura
// does before it quits, sleeps or hides its window.
const saveHandlers = new Set();
ipcRenderer.on("notes-save-now", async (_event, ticket) => {
  await Promise.allSettled([...saveHandlers].map((handler) => Promise.resolve().then(handler)));
  ipcRenderer.send("notes-save-now-done", ticket);
});

contextBridge.exposeInMainWorld("notesTestStore", {
  loadNotebook: () => ipcRenderer.invoke("notes-load-notebook"),
  saveNotebook: (notebook) => ipcRenderer.invoke("notes-save-notebook", notebook),
  loadPage: (id) => ipcRenderer.invoke("notes-load-page", String(id)),
  savePage: (page) => ipcRenderer.invoke("notes-save-page", page),
  deletePage: (id) => ipcRenderer.invoke("notes-delete-page", String(id)),
  addPicture: (bytes) => ipcRenderer.invoke("notes-add-picture", bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes),
  studyDay: (date) => ipcRenderer.invoke("notes-study-day", String(date)),
  studyProgress: () => ipcRenderer.invoke("notes-study-progress"),
  restoreBegin: async () => ({ ok: true }),
  restoreEnd: async () => ({ ok: true }),
  exportMarkdown: (pageId) => ipcRenderer.invoke("notes-export-markdown", pageId ? { pageId: String(pageId) } : {}),
  onSaveNow: (handler) => {
    if (typeof handler !== "function") return () => {};
    saveHandlers.add(handler);
    return () => { saveHandlers.delete(handler); };
  }
});

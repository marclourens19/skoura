const { contextBridge, ipcRenderer } = require("electron");

// The Notes window's bridge (src/notes.html): only the notes calls, the
// theme, and the two things it asks of Skoura's own window (what can be
// linked, and opening a link there). Nothing else: no study data, no local
// storage restore, no settings. The main process answers this window on
// these channels only, whatever its page asks.

const notesSaveHandlers = new Set();
ipcRenderer.on("notes-save-now", async (_event, ticket) => {
  await Promise.allSettled([...notesSaveHandlers].map((handler) => Promise.resolve().then(handler)));
  ipcRenderer.send("notes-save-now-done", ticket);
});

const themeListeners = new Set();
ipcRenderer.on("notes-theme-changed", (_event, theme) => {
  themeListeners.forEach((listener) => {
    try {
      listener(String(theme));
    } catch {
      // One listener failing never stops the others.
    }
  });
});

// A backup restore happens in Skoura's Settings, never here.
const notHere = () => Promise.resolve({ ok: false, error: "Restoring a backup is done in Skoura's Settings." });

contextBridge.exposeInMainWorld("desktop", {
  platform: process.platform,
  notes: Object.freeze({
    onSaveNow: (handler) => {
      if (typeof handler !== "function") return () => {};
      notesSaveHandlers.add(handler);
      return () => { notesSaveHandlers.delete(handler); };
    },
    loadNotebook: () => ipcRenderer.invoke("notes-load-notebook"),
    saveNotebook: (notebook) => ipcRenderer.invoke("notes-save-notebook", notebook),
    loadPage: (id) => ipcRenderer.invoke("notes-load-page", String(id)),
    savePage: (page) => ipcRenderer.invoke("notes-save-page", page),
    deletePage: (id) => ipcRenderer.invoke("notes-delete-page", String(id)),
    addPicture: (bytes) => ipcRenderer.invoke("notes-add-picture", bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes),
    studyDay: (date) => ipcRenderer.invoke("notes-study-day", String(date)),
    studyProgress: () => ipcRenderer.invoke("notes-study-progress"),
    restoreBegin: notHere,
    restoreEnd: notHere,
    exportMarkdown: (pageId) => ipcRenderer.invoke("notes-export-markdown", pageId ? { pageId: String(pageId) } : {})
  }),
  notesWindow: Object.freeze({
    // "system", "light" or "dark", as Skoura's Settings has it.
    theme: () => ipcRenderer.invoke("notes-window-theme"),
    onTheme: (listener) => {
      if (typeof listener !== "function") return () => {};
      themeListeners.add(listener);
      return () => { themeListeners.delete(listener); };
    },
    // What can be linked, from Skoura's window: { ok, entries }.
    linkCatalogue: () => ipcRenderer.invoke("notes-window-catalogue"),
    // Opens a Skoura link in Skoura's window and brings it forward.
    openLink: (ref) => ipcRenderer.invoke("notes-window-open-link", ref),
    // Skoura's window asks for a page: handler(kind, value), kind being
    // "openFor", "addGrammarPoint" or "openGrammarLog".
    onOpenPage: (handler) => {
      if (typeof handler !== "function") return () => {};
      const heard = (_event, request) => handler(String(request?.kind || ""), request?.value ?? null);
      ipcRenderer.on("notes-window-do", heard);
      return () => { ipcRenderer.removeListener("notes-window-do", heard); };
    }
  })
});

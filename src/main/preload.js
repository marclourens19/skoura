const { contextBridge, ipcRenderer } = require("electron");

// Restore anything local storage has lost before the app's own script reads it.
// This is what makes an update, a profile reset or a storage eviction survivable:
// the JSON file on disk is the durable copy, local storage is just the working one.
// Existing values always win, so a live profile is never overwritten by an older
// snapshot. The page is told which records the disk holds (onDisk) and which
// of those local storage now matches (matching), so its first save sends only
// the records that differ.
let hydrated = { restored: 0, available: false, error: null, onDisk: [], matching: [] };
try {
  const snapshot = ipcRenderer.sendSync("store-hydrate-sync");
  hydrated.available = Boolean(snapshot);
  if (snapshot && typeof snapshot === "object") {
    Object.entries(snapshot).forEach(([key, value]) => {
      if (typeof key !== "string" || typeof value !== "string") return;
      hydrated.onDisk.push(key);
      const existing = window.localStorage.getItem(key);
      if (existing === null) {
        window.localStorage.setItem(key, value);
        hydrated.restored += 1;
        hydrated.matching.push(key);
      } else if (existing === value) {
        hydrated.matching.push(key);
      }
    });
  }
} catch (error) {
  hydrated.error = String(error && error.message ? error.message : error);
}

// The いらすとや picture files this install has. They are not in git, so a
// developer checkout or a build without them has none; src/shared/pictures.js
// then shows placeholders instead of broken images.
let pictureFiles = [];
try {
  const listed = ipcRenderer.sendSync("picture-files-sync");
  if (Array.isArray(listed)) pictureFiles = listed.filter((file) => typeof file === "string");
} catch {
  pictureFiles = [];
}

// Notes waiting to be saved: Skoura asks before it quits, sleeps or hides the
// window. Every handler the page added saves first; the answer goes back at
// once when there are none (Notes not opened yet).
const notesSaveHandlers = new Set();
ipcRenderer.on("notes-save-now", async (_event, ticket) => {
  await Promise.allSettled([...notesSaveHandlers].map((handler) => Promise.resolve().then(handler)));
  ipcRenderer.send("notes-save-now-done", ticket);
});

contextBridge.exposeInMainWorld("desktop", {
  hydration: hydrated,
  pictureFiles,
  persistStore: (payload) => ipcRenderer.invoke("store-persist", payload),
  platform: process.platform,
  // The pages' test hooks (setKeysForTests and the like) do nothing in the
  // app itself: only the tests' own pages, which have no preload, use them.
  noTestHooks: true,
  notify: (title, body) => ipcRenderer.invoke("show-notification", { title, body }),
  notificationStatus: () => ipcRenderer.invoke("notification-status"),
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
  openContactEmail: (which) => ipcRenderer.invoke("open-contact-email", String(which ?? "")),
  listReadingBooks: () => ipcRenderer.invoke("reading-library-list"),
  loadReadingPage: (id, page) => ipcRenderer.invoke("reading-library-page", id, page),
  loadReadingAudio: (id, page, voice) => ipcRenderer.invoke("reading-library-audio", id, page, voice),
  saveReadingEpub: (id) => ipcRenderer.invoke("reading-library-save-epub", id),
  setNativeTheme: (theme) => ipcRenderer.invoke("set-native-theme", theme),
  exportBackup: (contents) => ipcRenderer.invoke("export-backup", contents),
  importBackup: () => ipcRenderer.invoke("import-backup"),
  // The daily automatic backups (src/main/auto-backups.js), picked by date.
  listAutoBackups: () => ipcRenderer.invoke("auto-backups-list"),
  readAutoBackup: (date) => ipcRenderer.invoke("auto-backup-read", String(date ?? "")),
  ankiStatus: () => ipcRenderer.invoke("anki-status"),
  ankiLaunch: () => ipcRenderer.invoke("anki-launch"),
  ankiLocate: () => ipcRenderer.invoke("anki-locate"),
  ankiConnectProbe: () => ipcRenderer.invoke("anki-connect-probe"),
  // The Japanese voice (VOICEVOX, run by the main process). synthesize gives
  // { ok, audio: Uint8Array of WAV } for one line of text at a speed.
  voiceStatus: () => ipcRenderer.invoke("voice-status"),
  // Starts the engine; given a voice, also loads that voice's model.
  voicePrepare: (voice) => ipcRenderer.invoke("voice-prepare", /^(fe)?male[23]?$/.test(String(voice)) ? String(voice) : undefined),
  // Lines to make ahead, so a listen button plays at once.
  // voice is "female" (四国めたん), "male" (玄野武宏), or a Vocab
  // conversation's second or third voice ("female2", "female3", "male2").
  voicePreload: (lines, speed, voice) => ipcRenderer.invoke("voice-preload", {
    lines: Array.isArray(lines) ? lines.slice(0, 250).map((line) => String(line ?? "")) : [],
    speed: Number(speed) || 1,
    voice: /^(fe)?male[23]?$/.test(String(voice)) ? String(voice) : "female"
  }),
  voiceSynthesize: (text, speed, voice) => ipcRenderer.invoke("voice-synthesize", { text: String(text ?? ""), speed: Number(speed) || 1, voice: /^(fe)?male[23]?$/.test(String(voice)) ? String(voice) : "female" }),
  ankiConnectSessionReviews: (startedAt, endedAt) =>
    ipcRenderer.invoke("anki-connect-session-reviews", { startedAt, endedAt }),
  ankiConnectSessionUniqueCards: (startedAt, endedAt, newWords = false) =>
    ipcRenderer.invoke("anki-connect-session-unique-cards", { startedAt, endedAt, newWords }),
  loadAnkiHistory: (options) => ipcRenderer.invoke("anki-history-load", options),
  loadAnkiSession: (id) => ipcRenderer.invoke("anki-history-session", id),
  upsertAnkiSession: (session, { nameNewSession = false } = {}) =>
    ipcRenderer.invoke("anki-history-upsert", session, nameNewSession),
  renameAnkiSession: (id, title) => ipcRenderer.invoke("anki-history-rename", { id, title }),
  deleteAnkiSession: (id) => ipcRenderer.invoke("anki-history-delete", id),
  analyzeAnkiHistory: () => ipcRenderer.invoke("anki-history-analysis"),
  exportAnkiHistory: () => ipcRenderer.invoke("anki-history-export"),
  saveAnkiHistory: (history) => ipcRenderer.invoke("anki-history-save", history),
  // The certification exam: the main process talks to the service and keeps
  // its tokens (main/certification.js). Each call returns { ok, ... } or
  // { ok: false, error }.
  certification: Object.freeze({
    local: () => ipcRenderer.invoke("certification-local"),
    status: () => ipcRenderer.invoke("certification-status"),
    start: () => ipcRenderer.invoke("certification-start"),
    state: () => ipcRenderer.invoke("certification-state"),
    startSection: (sectionId) => ipcRenderer.invoke("certification-section-start", String(sectionId)),
    clips: (list) => ipcRenderer.invoke("certification-clips", list),
    // Leaving Skoura during a section: n is 1 (a warning) or 2 (the end).
    leave: (n) => ipcRenderer.invoke("certification-leave", Number(n)),
    handIn: (sectionId, answers) => ipcRenderer.invoke("certification-hand-in", String(sectionId), answers),
    abandon: () => ipcRenderer.invoke("certification-abandon"),
    claim: (details) => ipcRenderer.invoke("certification-claim", details),
    publicKeys: () => ipcRenderer.invoke("certification-public-keys"),
    savePdf: (id) => ipcRenderer.invoke("certificate-save-pdf", String(id)),
    print: (id) => ipcRenderer.invoke("certificate-print", String(id))
  }),
  // The certification exam's guard: screenshots show black and nothing can
  // be copied while it is on (main/exam-shield.js).
  examGuard: (enabled) => ipcRenderer.invoke("exam-guard", enabled === true),
  activityState: () => ipcRenderer.invoke("activity-state"),
  requestBackgroundClose: () => ipcRenderer.send("request-background-close"),
  quitApp: () => ipcRenderer.invoke("quit-app"),
  startupSettings: () => ipcRenderer.invoke("startup-settings-get"),
  setStartupEnabled: (enabled) => ipcRenderer.invoke("startup-settings-set", Boolean(enabled)),
  backgroundSettings: () => ipcRenderer.invoke("background-settings-get"),
  setKeepRunningInTray: (enabled) => ipcRenderer.invoke("background-settings-set", Boolean(enabled)),
  openLocalDataFolder: () => ipcRenderer.invoke("open-local-data-folder"),
  applicationInfo: () => ipcRenderer.invoke("application-info"),
  checkForUpdates: () => ipcRenderer.invoke("update-check"),
  getUpdateSettings: () => ipcRenderer.invoke("update-settings-get"),
  setUpdateWeekly: (enabled) => ipcRenderer.invoke("update-settings-set", enabled === true),
  legalDocument: (name) => ipcRenderer.invoke("legal-document", name),
  openLegalLink: (url) => ipcRenderer.invoke("open-legal-link", url),
  copyDiagnostics: () => ipcRenderer.invoke("diagnostics-copy"),
  getBugReportDetails: (choices) => ipcRenderer.invoke("bug-report-details", { theme: String(choices?.theme ?? ""), level: String(choices?.level ?? "") }),
  copyText: (value) => ipcRenderer.invoke("copy-text", value),
  clearLocalData: () => ipcRenderer.invoke("clear-local-data"),
  // The answer log (main/study-log.js): batches of answers, at most 500.
  logAnswers: (answers) => ipcRenderer.invoke("study-log-add", { answers: Array.isArray(answers) ? answers.slice(0, 500) : [] }),
  logAnswersOnClose: (answers) => ipcRenderer.send("study-log-add-now", { answers: Array.isArray(answers) ? answers.slice(0, 500) : [] }),
  answerLogTimes: (from, to) => ipcRenderer.invoke("study-log-answer-times", { from: Number(from) || 0, to: Number(to) || 0 }),
  // Notes (main/notes-store.js): the notebook and one file per page. Every
  // call answers { ok, ... }; the main process checks every argument.
  notes: Object.freeze({
    // handler() saves what the page hasn't saved yet; Skoura asks before it
    // quits, sleeps or hides the window. Returns a call that stops it.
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
    // A picture's bytes (an ArrayBuffer or Uint8Array): { ok, name, width,
    // height } once the main process has cleaned it and kept it.
    addPicture: (bytes) => ipcRenderer.invoke("notes-add-picture", bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes),
    // A journal day's study: minutes and what was practiced. Read-only.
    studyDay: (date) => ipcRenderer.invoke("notes-study-day", String(date)),
    studyProgress: () => ipcRenderer.invoke("notes-study-progress"),
    // Restoring a backup: swap the notes in, then keep them or put the old
    // ones back once the rest of the restore has worked or failed.
    restoreBegin: (from) => ipcRenderer.invoke("notes-restore-begin", from),
    restoreEnd: (keep) => ipcRenderer.invoke("notes-restore-end", keep === true),
    // Markdown: one page, or with no page the whole notebook.
    exportMarkdown: (pageId) => ipcRenderer.invoke("notes-export-markdown", pageId ? { pageId: String(pageId) } : {})
  }),
  // Notes beside Skoura: its own window. onChange(listener) hears
  // { open } when it opens or closes; answerCatalogue(handler) gives it what
  // can be linked; onOpenLink(handler) opens a link clicked there.
  // Notes is closed while a marked test runs (main/notes-lock.js). set(owner,
  // on) answers { ok, locked }; onChange(listener) hears { locked }.
  notesLock: Object.freeze({
    set: (owner, on) => ipcRenderer.invoke("notes-lock", String(owner), on === true),
    settle: () => ipcRenderer.invoke("notes-lock-settle"),
    state: () => ipcRenderer.invoke("notes-lock-state"),
    onChange: (listener) => {
      if (typeof listener !== "function") return () => {};
      const heard = (_event, value) => listener({ locked: value?.locked === true });
      ipcRenderer.on("notes-lock-changed", heard);
      return () => { ipcRenderer.removeListener("notes-lock-changed", heard); };
    }
  }),
  notesWindow: Object.freeze({
    open: () => ipcRenderer.invoke("notes-window-open"),
    close: () => ipcRenderer.invoke("notes-window-close"),
    state: () => ipcRenderer.invoke("notes-window-state"),
    // A section's Notes button while it is open: "openFor" (a Skoura link),
    // "addGrammarPoint" or "openGrammarLog" opens that page there.
    relay: (kind, value) => ipcRenderer.invoke("notes-window-relay", String(kind), value ?? null),
    onChange: (listener) => {
      if (typeof listener !== "function") return () => {};
      const heard = (_event, value) => listener({ open: value?.open === true });
      ipcRenderer.on("notes-window-changed", heard);
      return () => { ipcRenderer.removeListener("notes-window-changed", heard); };
    },
    answerCatalogue: (handler) => {
      if (typeof handler !== "function") return () => {};
      const heard = async (_event, ticket) => {
        try {
          const entries = await handler();
          ipcRenderer.send("notes-catalogue-answer", ticket, { ok: true, entries });
        } catch {
          ipcRenderer.send("notes-catalogue-answer", ticket, { ok: false });
        }
      };
      ipcRenderer.on("notes-catalogue-request", heard);
      return () => { ipcRenderer.removeListener("notes-catalogue-request", heard); };
    },
    onOpenLink: (handler) => {
      if (typeof handler !== "function") return () => {};
      const heard = (_event, ref) => handler(ref);
      ipcRenderer.on("notes-open-link", heard);
      return () => { ipcRenderer.removeListener("notes-open-link", heard); };
    }
  }),
  onBackgroundTick: (callback) => {
    ipcRenderer.on("background-tick", (_event, now) => callback(now));
  },
  onSystemSuspend: (callback) => {
    ipcRenderer.on("system-suspend", (_event, now) => callback(now));
  },
  // The tray's Check for Updates… (tray-menu.js).
  onTrayUpdateCheck: (callback) => {
    ipcRenderer.on("tray-update-check", () => callback());
  },
  onSystemResume: (callback) => {
    ipcRenderer.on("system-resume", (_event, now) => callback(now));
  }
});

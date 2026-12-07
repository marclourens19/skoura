const { contextBridge, ipcRenderer } = require("electron");

// Restore anything local storage has lost before the app's own script reads it.
// This is what makes an update, a profile reset or a storage eviction survivable:
// the JSON file on disk is the durable copy, local storage is just the working one.
// Existing values always win, so a live profile is never overwritten by an older
// snapshot.
let hydrated = { restored: 0, available: false, error: null };
try {
  const snapshot = ipcRenderer.sendSync("store-hydrate-sync");
  hydrated.available = Boolean(snapshot);
  if (snapshot && typeof snapshot === "object") {
    Object.entries(snapshot).forEach(([key, value]) => {
      if (typeof key !== "string" || typeof value !== "string") return;
      if (window.localStorage.getItem(key) !== null) return;
      window.localStorage.setItem(key, value);
      hydrated.restored += 1;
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

contextBridge.exposeInMainWorld("desktop", {
  hydration: hydrated,
  pictureFiles,
  persistStore: (payload) => ipcRenderer.invoke("store-persist", payload),
  storeStatus: () => ipcRenderer.invoke("store-status"),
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
  ankiConnectMedia: (filename) => ipcRenderer.invoke("anki-connect-media", filename),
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
  getDiagnostics: () => ipcRenderer.invoke("diagnostics-get"),
  copyDiagnostics: () => ipcRenderer.invoke("diagnostics-copy"),
  getBugReportDetails: (choices) => ipcRenderer.invoke("bug-report-details", { theme: String(choices?.theme ?? ""), level: String(choices?.level ?? "") }),
  copyText: (value) => ipcRenderer.invoke("copy-text", value),
  clearLocalData: () => ipcRenderer.invoke("clear-local-data"),
  // The answer log (main/study-log.js): batches of answers, at most 500.
  logAnswers: (answers) => ipcRenderer.invoke("study-log-add", { answers: Array.isArray(answers) ? answers.slice(0, 500) : [] }),
  logAnswersOnClose: (answers) => ipcRenderer.send("study-log-add-now", { answers: Array.isArray(answers) ? answers.slice(0, 500) : [] }),
  answerLogCounts: () => ipcRenderer.invoke("study-log-counts"),
  answerLogItemCounts: (from, to, weeks) => ipcRenderer.invoke("study-log-item-counts", {
    from: Number(from) || 0,
    to: Number(to) || 0,
    weeks: Array.isArray(weeks) ? weeks.slice(0, 6).map(String) : []
  }),
  answerLogTimes: (from, to) => ipcRenderer.invoke("study-log-answer-times", { from: Number(from) || 0, to: Number(to) || 0 }),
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

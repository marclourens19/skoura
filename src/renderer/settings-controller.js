// Settings controller: theme, level selector, startup, backup, and dialog lifecycle.
function saveSettings() {
  settings = {
    selected: [...selectedKeys],
    script: selectedScript,
    direction: selectedDirection,
    // autoAdvance and instantCheck are still written so an older version
    // reading this file keeps the learner's answer behaviour.
    autoAdvance: !elements.kanaPressEnter.checked,
    instantCheck: !elements.kanaPressEnter.checked,
    pressEnterToContinue: elements.kanaPressEnter.checked,
    roundLength: elements.kanaRoundLength.value,
    kanaFont: elements.kanaFont.value,
    kanaInk: elements.kanaBlackInk.checked ? "black" : "colour",
    theme: selectedTheme,
    jlptLevel: selectedJlptLevel,
    sidebarCollapsed,
    notesPagesOpen,
    hideMasteredFurigana,
    japaneseVoice,
    pageTurnSound,
    // Left out until decided, so an undecided learner is still asked.
    ...(typeof ankiInUse === "boolean" ? { useAnki: ankiInUse } : {}),
    showKana: showKanaWhenMastered,
    hasChosenSet: true
  };
  saveJson(SETTINGS_KEY, settings);
}

// The alpha teaches one honest level. Do not fill the menu with four disabled
// promises: the compact note communicates the future path without making the
// current product look unfinished. The id stays the saved key ("N5"); learners
// see Skoura Japanese Proficiency (JlptLevel.sjpName): "SJP-5 Japanese".
const JLPT_LEVELS = [
  { id: "N5", available: true, sjp: "SJP-5", name: "SJP-5 Japanese", option: "Beginner Japanese", note: "Prepares you for the JLPT N5", short: "For the JLPT N5" }
];

function renderLevelOptions() {
  elements.levelOptions.replaceChildren(...JLPT_LEVELS.map((level) => {
    const current = level.id === selectedJlptLevel;
    const option = document.createElement("button");
    option.type = "button";
    option.className = `level-option${current ? " is-current" : ""}${level.available ? "" : " is-locked"}`;
    option.dataset.level = level.id;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(current));
    if (!level.available) option.setAttribute("aria-disabled", "true");
    option.tabIndex = current ? 0 : -1;

    const id = document.createElement("span");
    id.className = "level-option-id";
    id.textContent = level.sjp;
    const name = document.createElement("span");
    name.className = "level-option-name";
    const label = document.createElement("span");
    label.textContent = level.option;
    const note = document.createElement("small");
    note.className = "level-option-note";
    note.textContent = level.note;
    name.append(label, note);
    const state = document.createElement("span");
    state.className = "level-option-state";
    state.textContent = level.available ? (current ? "Current" : "") : "Soon";

    option.append(id, name, state);
    option.addEventListener("click", () => {
      if (!level.available) return;
      applyJlptLevel(level.id);
      saveSettings();
      closeLevelMenu(true);
    });
    return option;
  }));
}

function applyJlptLevel(level) {
  const match = JLPT_LEVELS.find((entry) => entry.id === level && entry.available);
  // A level saved by a future version that this build cannot offer falls back to
  // N5 rather than leaving the picker showing something it cannot deliver.
  selectedJlptLevel = match ? match.id : "N5";
  const active = JLPT_LEVELS.find((entry) => entry.id === selectedJlptLevel);
  elements.levelTriggerValue.textContent = active?.name || "SJP-5 Japanese";
  elements.levelTriggerHint.textContent = active?.short || "For the JLPT N5";
  renderLevelOptions();
  if (typeof profileViewMode !== "undefined" && !elements.profileView.hidden) renderProfileStats();
}

function levelMenuOpen() {
  return !elements.levelMenu.hidden;
}

function openLevelMenu(preferLast = false) {
  renderLevelOptions();
  elements.levelMenu.hidden = false;
  elements.levelTrigger.setAttribute("aria-expanded", "true");
  const options = [...elements.levelOptions.querySelectorAll(".level-option")];
  const current = preferLast
    ? options.at(-1)
    : options.find((option) => option.getAttribute("aria-selected") === "true") || options[0];
  if (current) {
    options.forEach((option) => { option.tabIndex = option === current ? 0 : -1; });
    current.focus();
  }
}

function closeLevelMenu(returnFocus = false) {
  if (!levelMenuOpen()) return;
  elements.levelMenu.hidden = true;
  elements.levelTrigger.setAttribute("aria-expanded", "false");
  if (returnFocus) elements.levelTrigger.focus();
}

elements.levelTrigger.addEventListener("click", () => {
  if (levelMenuOpen()) closeLevelMenu(true);
  else openLevelMenu();
});

// A native select handled all of this for free; replacing it means providing it.
elements.levelMenu.addEventListener("keydown", (event) => {
  const options = [...elements.levelOptions.querySelectorAll(".level-option")];
  if (!options.length) return;
  const index = Math.max(0, options.indexOf(document.activeElement));
  let targetIndex = index;
  if (event.key === "ArrowDown") targetIndex = (index + 1) % options.length;
  else if (event.key === "ArrowUp") targetIndex = (index - 1 + options.length) % options.length;
  else if (event.key === "Home") targetIndex = 0;
  else if (event.key === "End") targetIndex = options.length - 1;
  else if (event.key === "Tab") {
    closeLevelMenu();
    return;
  } else return;
  event.preventDefault();
  options.forEach((option, optionIndex) => { option.tabIndex = optionIndex === targetIndex ? 0 : -1; });
  options[targetIndex].focus();
});

// Escape is handled on the document rather than the menu so it still works if
// focus has drifted outside — tabbing away should not strand an open menu.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !levelMenuOpen()) return;
  event.preventDefault();
  closeLevelMenu(true);
});

elements.levelTrigger.addEventListener("keydown", (event) => {
  if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
    if (levelMenuOpen()) return;
    event.preventDefault();
    openLevelMenu(event.key === "ArrowUp");
  }
});

document.addEventListener("pointerdown", (event) => {
  if (!levelMenuOpen()) return;
  if (event.target.closest(".level-picker")) return;
  closeLevelMenu();
});

function applyTheme(theme) {
  selectedTheme = ["system", "light", "dark"].includes(theme) ? theme : "system";
  if (selectedTheme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = selectedTheme;
  // Keeps the native title bar and window chrome in step with the in-app
  // choice — without this the OS chrome only ever follows the system theme.
  window.desktop?.setNativeTheme?.(selectedTheme);

  document.querySelectorAll(".theme-option").forEach((button) => {
    const active = button.dataset.themeChoice === selectedTheme;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
}

document.querySelectorAll(".theme-option").forEach((button) => {
  button.addEventListener("click", () => {
    applyTheme(button.dataset.themeChoice);
    saveSettings();
  });
});

function setBackupStatus(message, isError = false) {
  elements.backupStatus.textContent = message || "";
  elements.backupStatus.hidden = !message;
  elements.backupStatus.classList.toggle("is-error", Boolean(isError));
}

async function buildBackup() {
  const data = {};
  BACKUP_KEYS.filter((key) => key !== ANKI_STATS_KEY).forEach((key) => {
    const stored = loadJson(key, null);
    if (stored !== null) data[key] = stored;
  });
  // Anki history lives in SQLite, not local storage, but remains part of a
  // user-created backup so exporting still produces one complete archive.
  data[ANKI_STATS_KEY] = window.desktop?.exportAnkiHistory
    ? await window.desktop.exportAnkiHistory()
    : ankiStats;
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
}

// Only known datasets are ever restored, so a hand-edited file cannot
// write arbitrary entries into local storage.
function readBackup(contents) {
  let payload;
  try {
    payload = JSON.parse(contents);
  } catch {
    return { error: "That file is not valid JSON." };
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || payload.format !== BACKUP_FORMAT) {
    return { error: "That file is not a Skoura backup." };
  }
  if (!Number.isInteger(payload.version) || payload.version < 1) {
    return { error: "That backup uses an invalid version." };
  }
  if (payload.version > BACKUP_VERSION) {
    return { error: "That backup was made by a newer version of this app." };
  }
  const data = payload.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { error: "That backup does not contain any study data." };
  }
  const restore = {};
  BACKUP_KEYS.forEach((key) => {
    const value = data[key];
    if (value && typeof value === "object" && !Array.isArray(value)) restore[key] = value;
  });
  if (!Object.keys(restore).length) {
    return { error: "That backup does not contain any study data." };
  }
  return { payload, restore };
}

// What a restore does to the notes, in one sentence. notes: the backup's
// notes ({ pages, pictures }), null when it has none, or { error }.
function describeNotes(notes) {
  if (!notes) return "It has no notes, so your notes stay as they are.";
  if (notes.error) return `Its notes can't be restored (${notes.error}), so your notes stay as they are.`;
  const pages = `${notes.pages} page${notes.pages === 1 ? "" : "s"}`;
  const pictures = notes.pictures ? ` and ${notes.pictures} picture${notes.pictures === 1 ? "" : "s"}` : "";
  return `Its notes (${pages}${pictures}) replace the notes on this PC.`;
}

function describeBackup(payload, restore, { automatic = false, notes = null } = {}) {
  const tasks = restore[ACCOUNTABILITY_KEY]?.tasks;
  const taskCount = Array.isArray(tasks) ? tasks.length : 0;
  const kanaCount = Object.keys(restore[PROGRESS_KEY] || {}).length;
  const ankiSessionCount = Array.isArray(restore[ANKI_STATS_KEY]?.sessions)
    ? restore[ANKI_STATS_KEY].sessions.length
    : 0;
  const vocabSessionCount = Array.isArray(restore[VOCAB_PRACTICE_KEY]?.sessions)
    ? restore[VOCAB_PRACTICE_KEY].sessions.length
    : 0;
  const stamp = new Date(payload.exportedAt);
  const when = Number.isNaN(stamp.getTime()) ? "an unknown date" : stamp.toLocaleString("en-GB");
  if (automatic) {
    return [
      `This automatic backup holds your data as it was on ${when}.`,
      `It has ${taskCount} task${taskCount === 1 ? "" : "s"}, progress for ${kanaCount} kana and ${vocabSessionCount} Vocab repair session${vocabSessionCount === 1 ? "" : "s"}. Your Anki history stays as it is. Everything else saved on this PC now will be replaced.`,
      describeNotes(notes)
    ].join("\n\n");
  }
  return [
    `This backup was made on ${when}.`,
    `It holds ${taskCount} task${taskCount === 1 ? "" : "s"}, progress for ${kanaCount} kana, ${ankiSessionCount} Anki session${ankiSessionCount === 1 ? "" : "s"} and ${vocabSessionCount} Vocab repair session${vocabSessionCount === 1 ? "" : "s"}. What is saved on this PC now will be replaced.`,
    describeNotes(notes)
  ].join("\n\n");
}

elements.exportBackup.addEventListener("click", async () => {
  if (!window.desktop?.exportBackup) {
    setBackupStatus("Backup is only available in the desktop app.", true);
    return;
  }
  elements.exportBackup.disabled = true;
  try {
    const result = await window.desktop.exportBackup(JSON.stringify(await buildBackup(), null, 2));
    if (result?.canceled) setBackupStatus("Export cancelled.");
    else if (result?.ok) setBackupStatus(`Backup saved to ${result.filePath}`);
    else setBackupStatus(result?.error || "Could not save that backup.", true);
  } catch {
    setBackupStatus("Could not save that backup.", true);
  } finally {
    elements.exportBackup.disabled = false;
  }
});

let pendingBackupRestore = null;
// { keep: [...] } for an automatic backup; {} for a backup file.
let pendingBackupRestoreOptions = {};

// Notes' own window saves and closes before the notes are replaced or
// deleted, so it can't save its copy over them afterwards.
async function closeNotesWindowFirst() {
  try {
    if (typeof closeNotesBeside === "function") await closeNotesBeside();
    else await window.desktop?.notesWindow?.close?.();
  } catch {
    // The main process refuses a restore while it is still open.
  }
}

// keep: backup keys this restore leaves exactly as they are. An automatic
// backup passes the ones the data file never holds (the Anki history and
// the terms), so restoring it can't clear them.
// notes: which notes to swap in ({ token } for a backup file, { date } for
// an automatic backup), or null to leave the notes alone. The main process
// swaps them first and keeps the old ones until the rest has worked.
async function applyBackupRestore(restore, { keep = [], notes = null } = {}) {
  const swapNotes = Boolean(notes) && Boolean(window.desktop?.notes?.restoreBegin);
  if (swapNotes) {
    await closeNotesWindowFirst();
    const begun = await window.desktop.notes.restoreBegin(notes);
    if (!begun?.ok) return { ok: false, error: begun?.error || "The notes could not be restored. Nothing was changed." };
  }
  const externalAnkiHistory = Boolean(window.desktop?.saveAnkiHistory) && !keep.includes(ANKI_STATS_KEY);
  const localKeys = [
    ...BACKUP_KEYS.filter((key) => !keep.includes(key) && (key !== ANKI_STATS_KEY || !externalAnkiHistory)),
    ACTIVE_SESSIONS_KEY,
    ANKI_CAPTURE_STATE_KEY
  ];
  // Changes still kept in memory are written first, so "previous" is what
  // the learner last did.
  writeKeptRecords();
  const previousLocal = new Map(localKeys.map((key) => [key, localStorage.getItem(key)]));
  let previousAnki = null;
  // The snapshot would measure the data being replaced; wait for the reload.
  holdStudySnapshots(true);

  try {
    if (externalAnkiHistory) {
      if (!window.desktop?.exportAnkiHistory) throw new Error("The Anki history database is unavailable.");
      previousAnki = await window.desktop.exportAnkiHistory();
      if (!previousAnki || !Array.isArray(previousAnki.sessions)) {
        throw new Error("The existing Anki history could not be read safely.");
      }
    }

    // Restore is a replacement, not a merge. Datasets omitted from the backup
    // are deliberately cleared, as are in-progress sessions that cannot be
    // resumed safely against a different data snapshot.
    localKeys.forEach((key) => localStorage.removeItem(key));
    forgetKeptRecords();
    for (const [key, value] of Object.entries(restore)) {
      if (!localKeys.includes(key)) continue;
      localStorage.setItem(key, JSON.stringify(value));
    }

    if (externalAnkiHistory) {
      const history = restore[ANKI_STATS_KEY] || { sessions: [] };
      const historyResult = await window.desktop.saveAnkiHistory(history);
      if (!historyResult?.ok) throw new Error(historyResult?.error || "Could not restore the Anki history file.");
      localStorage.removeItem(ANKI_STATS_KEY);
    }

    const persisted = await flushPersistToDisk();
    if (!persisted?.ok) throw new Error(persisted?.error || "Could not save the restored data to disk.");
    if (swapNotes) await window.desktop.notes.restoreEnd(true);
    return { ok: true };
  } catch (error) {
    if (swapNotes) {
      try { await window.desktop.notes.restoreEnd(false); } catch {}
    }
    for (const [key, value] of previousLocal) {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
    forgetKeptRecords();
    if (externalAnkiHistory && previousAnki) {
      try { await window.desktop.saveAnkiHistory(previousAnki); } catch {}
    }
    await flushPersistToDisk();
    holdStudySnapshots(false);
    return { ok: false, error: error?.message || "Could not restore that backup. Your previous data was put back." };
  }
}

elements.importBackup.addEventListener("click", async () => {
  if (!window.desktop?.importBackup) {
    setBackupStatus("Restoring is only available in the desktop app.", true);
    return;
  }
  elements.importBackup.disabled = true;
  try {
    const file = await window.desktop.importBackup();
    if (file?.canceled) {
      setBackupStatus("Import cancelled.");
      return;
    }
    if (!file?.ok) {
      setBackupStatus(file?.error || "Could not read that file.", true);
      return;
    }
    const { payload, restore, error } = readBackup(file.contents);
    if (error) {
      setBackupStatus(error, true);
      return;
    }
    // The main process keeps the file's notes and sends only what they hold.
    const notes = file.notes?.token ? file.notes : file.notes?.error ? { error: file.notes.error } : null;
    pendingBackupRestore = restore;
    pendingBackupRestoreOptions = notes?.token ? { notes: { token: notes.token } } : {};
    elements.restoreBackupDescription.textContent = describeBackup(payload, restore, { notes });
    elements.restoreBackupDialog.showModal();
  } catch {
    setBackupStatus("Could not restore that backup.", true);
  } finally {
    elements.importBackup.disabled = false;
  }
});

function cancelBackupRestore() {
  pendingBackupRestore = null;
  pendingBackupRestoreOptions = {};
  if (elements.restoreBackupDialog.open) elements.restoreBackupDialog.close();
  setBackupStatus("Restore cancelled. Nothing was changed.");
}

elements.cancelRestoreBackup.addEventListener("click", cancelBackupRestore);
elements.restoreBackupDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  cancelBackupRestore();
});

elements.confirmRestoreBackup.addEventListener("click", async () => {
  if (!pendingBackupRestore) return;
  elements.confirmRestoreBackup.disabled = true;
  const restore = pendingBackupRestore;
  try {
    const result = await applyBackupRestore(restore, pendingBackupRestoreOptions);
    if (!result.ok) {
      elements.restoreBackupDialog.close();
      setBackupStatus(result.error, true);
      return;
    }
    elements.restoreBackupDialog.close();
    setBackupStatus("Backup restored. Reloading…");
    setTimeout(() => location.reload(), 100);
  } catch {
    elements.restoreBackupDialog.close();
    setBackupStatus("Could not restore that backup.", true);
  } finally {
    pendingBackupRestore = null;
    pendingBackupRestoreOptions = {};
    elements.confirmRestoreBackup.disabled = false;
  }
});

// ---- Restore an automatic backup ---------------------------------------------
// The main process keeps a daily copy of the data file (src/main/auto-backups.js).
// A copy is turned into the export format and goes through readBackup and the
// same confirm-and-restore steps as a backup file.

// What a copy of the data file never holds, so restoring one keeps it.
const AUTO_BACKUP_KEEPS = BACKUP_KEYS.filter((key) => !PERSIST_KEYS.includes(key));

function automaticBackupPayload(backup) {
  const data = {};
  BACKUP_KEYS.forEach((key) => {
    const raw = backup?.data?.[key];
    if (typeof raw !== "string") return;
    try { data[key] = JSON.parse(raw); } catch { /* readBackup skips what isn't there */ }
  });
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: backup?.savedAt, data };
}

function setAutoBackupStatus(message, isError = false) {
  elements.backupAutoStatus.textContent = message || "";
  elements.backupAutoStatus.hidden = !message;
  elements.backupAutoStatus.classList.toggle("is-error", Boolean(isError));
}

function automaticBackupRow(backup) {
  const day = dateFromKey(backup.date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const copy = document.createElement("span");
  copy.className = "settings-row-copy";
  const title = document.createElement("strong");
  title.textContent = day;
  const note = document.createElement("small");
  copy.append(title, note);
  if (!backup.ok) {
    const row = document.createElement("div");
    row.className = "settings-link-row is-damaged";
    note.textContent = backup.error || "This backup can't be restored.";
    row.append(copy);
    return row;
  }
  const saved = new Date(backup.savedAt);
  note.textContent = Number.isNaN(saved.getTime())
    ? "Your data from that day"
    : `Your data as of ${saved.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`;
  // Skoura dates its copies by the PC's clock, so a copy "from the future"
  // means the clock was changed; it may not be the newest.
  if (backup.afterToday) note.textContent += ". Dated after today: your PC's clock may have been changed.";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "settings-link-row";
  button.dataset.backupDate = backup.date;
  const chevron = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  chevron.setAttribute("class", "settings-chevron");
  chevron.setAttribute("viewBox", "0 0 24 24");
  chevron.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M9 6l6 6-6 6");
  chevron.append(path);
  button.append(copy, chevron);
  button.addEventListener("click", () => chooseAutomaticBackup(backup.date));
  return button;
}

function renderAutomaticBackups(backups) {
  elements.backupAutoList.replaceChildren(...backups.map(automaticBackupRow));
  elements.backupAutoEmpty.hidden = backups.length > 0;
}

async function openAutomaticBackups() {
  if (!window.desktop?.listAutoBackups) {
    setBackupStatus("Automatic backups are only available in the desktop app.", true);
    return;
  }
  elements.backupAutoRestore.disabled = true;
  try {
    const listed = await window.desktop.listAutoBackups();
    if (!listed?.ok || !Array.isArray(listed.backups)) {
      setBackupStatus(listed?.error || "The automatic backups could not be read.", true);
      return;
    }
    renderAutomaticBackups(listed.backups);
    setAutoBackupStatus("");
    elements.backupAutoDialog.showModal();
  } catch {
    setBackupStatus("The automatic backups could not be read.", true);
  } finally {
    elements.backupAutoRestore.disabled = false;
  }
}

async function chooseAutomaticBackup(date) {
  const rows = [...elements.backupAutoList.querySelectorAll("button")];
  rows.forEach((row) => { row.disabled = true; });
  try {
    const backup = await window.desktop.readAutoBackup(date);
    if (!backup?.ok) {
      setAutoBackupStatus(backup?.error || "That backup could not be read.", true);
      return;
    }
    const { payload, restore, error } = readBackup(JSON.stringify(automaticBackupPayload(backup)));
    if (error) {
      setAutoBackupStatus(error, true);
      return;
    }
    // backup.notes: what that day's notes hold, null when it has none.
    const notes = backup.notes?.error ? { error: backup.notes.error } : backup.notes || null;
    pendingBackupRestore = restore;
    pendingBackupRestoreOptions = { keep: AUTO_BACKUP_KEEPS, notes: notes && !notes.error ? { date } : null };
    elements.backupAutoDialog.close();
    elements.restoreBackupDescription.textContent = describeBackup(payload, restore, { automatic: true, notes });
    elements.restoreBackupDialog.showModal();
  } catch {
    setAutoBackupStatus("That backup could not be read.", true);
  } finally {
    rows.forEach((row) => { row.disabled = false; });
  }
}

elements.backupAutoRestore.addEventListener("click", openAutomaticBackups);
elements.backupAutoCancel.addEventListener("click", () => elements.backupAutoDialog.close());

function showStartupStatus(message, isError = false) {
  elements.startupStatus.textContent = message;
  elements.startupStatus.classList.toggle("is-error", Boolean(isError));
  requestAnimationFrame(updateSettingsScrollbar);
}

function startupEnabledMessage() {
  return elements.keepRunningInTray.checked
    ? "Opens quietly in the tray when you sign in to your PC."
    : "Opens Skoura when you sign in to your PC.";
}

const STARTUP_OFF_MESSAGE = "Off. Skoura only runs when you open it.";

function backgroundMessage(keepRunning) {
  return keepRunning
    ? (ankiEnabled()
      ? "Reminders, open sessions and Anki tracking keep going after you close the window."
      : "Reminders and open sessions keep going after you close the window.")
    : "Off. Closing the window quits Skoura and stops reminders.";
}

function showBackgroundStatus(message, isError = false) {
  elements.backgroundStatus.textContent = message;
  elements.backgroundStatus.classList.toggle("is-error", Boolean(isError));
  requestAnimationFrame(updateSettingsScrollbar);
}

async function refreshBackgroundStatus() {
  if (!window.desktop?.backgroundSettings) {
    elements.keepRunningInTray.checked = false;
    elements.keepRunningInTray.disabled = true;
    showBackgroundStatus("The tray is only available in the desktop app.");
    return;
  }
  elements.keepRunningInTray.disabled = true;
  showBackgroundStatus("Checking this setting…");
  try {
    const status = await window.desktop.backgroundSettings();
    elements.keepRunningInTray.checked = status?.keepRunningInTray !== false;
    showBackgroundStatus(backgroundMessage(elements.keepRunningInTray.checked));
  } catch {
    elements.keepRunningInTray.checked = true;
    showBackgroundStatus("This setting could not be read.", true);
  } finally {
    elements.keepRunningInTray.disabled = false;
  }
}

async function refreshStartupStatus() {
  if (!window.desktop?.startupSettings) {
    elements.startWithWindows.checked = false;
    elements.startWithWindows.disabled = true;
    showStartupStatus("Starting with Windows is only available in the desktop app.");
    return;
  }
  elements.startWithWindows.disabled = true;
  showStartupStatus("Checking Windows startup…");
  try {
    const status = await window.desktop.startupSettings();
    elements.startWithWindows.checked = Boolean(status?.enabled);
    if (!status?.supported) {
      elements.startWithWindows.disabled = true;
      showStartupStatus("Starting automatically only works on Windows.");
      return;
    }
    elements.startWithWindows.disabled = false;
    if (status.enabled) {
      showStartupStatus(startupEnabledMessage());
    } else if (status.registered && !status.allowedByWindows) {
      showStartupStatus("Windows turned this off. Switch it on here to turn it back on.");
    } else {
      showStartupStatus(STARTUP_OFF_MESSAGE);
    }
  } catch {
    elements.startWithWindows.checked = false;
    elements.startWithWindows.disabled = false;
    showStartupStatus("Windows startup status could not be read.", true);
  }
}

// Reads the environment's real notification capability and turns it into one
// plain-language line so a learner knows whether a scheduled reminder can
// actually reach them, without exposing platform detail they cannot act on.
async function refreshNotificationHealth() {
  const hasDesktop = Boolean(window.desktop?.notify);
  let supported = false;
  if (hasDesktop) {
    try {
      const status = await window.desktop.notificationStatus();
      supported = Boolean(status?.supported);
    } catch {
      supported = false;
    }
  }
  const health = window.NotificationHealth.notificationHealth({
    hasDesktop,
    supported,
    hasWebNotification: "Notification" in window,
    permission: "Notification" in window ? Notification.permission : null
  });
  elements.notificationHealth.classList.toggle("is-ok", health.ok);
  elements.notificationHealth.classList.toggle("is-warning", !health.ok);
  elements.notificationHealthLabel.textContent = health.short;
  elements.notificationHealthLabel.dataset.state = health.ok ? "ok" : "warning";
  elements.notificationHealthDetail.textContent = health.detail;
  requestAnimationFrame(updateSettingsScrollbar);
}

async function refreshSettingsStatus() {
  elements.settingsTestReminderStatus.textContent = "";
  const appInfo = window.desktop?.applicationInfo?.().then((info) => {
    if (!info) return;
    elements.applicationVersion.textContent = `${info.name} ${info.version}`;
    elements.applicationBuild.textContent = `${info.build} · Windows ${info.arch} · Electron ${info.electron}`;
  }).catch(() => {
    elements.applicationBuild.textContent = "Version information is unavailable.";
  });
  await Promise.all([
    refreshBackgroundStatus(),
    refreshStartupStatus(),
    refreshNotificationHealth(),
    refreshAnkiPathStatus(),
    refreshUpdateSettings(),
    appInfo
  ]);
  requestAnimationFrame(updateSettingsScrollbar);
}

elements.settingsTestReminder.addEventListener("click", async () => {
  elements.settingsTestReminder.disabled = true;
  try {
    await sendTestReminder(elements.settingsTestReminderStatus);
    await refreshNotificationHealth();
  } finally {
    elements.settingsTestReminder.disabled = false;
  }
});

elements.quitSkoura.addEventListener("click", async () => {
  elements.quitSkoura.disabled = true;
  elements.quitSkoura.textContent = "Quitting…";
  try {
    await window.desktop?.quitApp?.();
  } catch {
    elements.quitSkoura.disabled = false;
    elements.quitSkoura.textContent = "Quit now";
  }
});

// The Japanese voice: chosen here, used by every listen button (the voice
// script reads the saved choice when it starts, and setVoice after).
const japaneseVoiceSelect = document.querySelector("#japaneseVoice");
japaneseVoiceSelect.value = japaneseVoice;
japaneseVoiceSelect.addEventListener("change", () => {
  japaneseVoice = japaneseVoiceSelect.value === "male" ? "male" : "female";
  saveSettings();
  window.JapaneseVoice?.setVoice(japaneseVoice);
});
document.querySelector("#japaneseVoiceTest").addEventListener("click", () => {
  window.JapaneseVoice?.speak("こんにちは。いっしょに日本語を勉強しましょう。");
});

const hideMasteredFuriganaToggle = document.querySelector("#hideMasteredFurigana");
hideMasteredFuriganaToggle.checked = hideMasteredFurigana;
hideMasteredFuriganaToggle.addEventListener("change", () => {
  hideMasteredFurigana = hideMasteredFuriganaToggle.checked;
  saveSettings();
});

const pageTurnSoundToggle = document.querySelector("#pageTurnSound");
pageTurnSoundToggle.checked = pageTurnSound;
pageTurnSoundToggle.addEventListener("change", () => {
  pageTurnSound = pageTurnSoundToggle.checked;
  saveSettings();
});

elements.keepRunningInTray.addEventListener("change", async () => {
  const requested = elements.keepRunningInTray.checked;
  elements.keepRunningInTray.disabled = true;
  showBackgroundStatus(requested ? "Turning this on…" : "Turning this off…");
  try {
    const status = await window.desktop?.setKeepRunningInTray?.(requested);
    if (!status?.ok) {
      elements.keepRunningInTray.checked = status?.keepRunningInTray !== false;
      showBackgroundStatus(status?.error || "This setting could not be changed.", true);
    } else {
      elements.keepRunningInTray.checked = Boolean(status.keepRunningInTray);
      showBackgroundStatus(backgroundMessage(status.keepRunningInTray));
      if (elements.startWithWindows.checked) showStartupStatus(startupEnabledMessage());
    }
  } catch {
    elements.keepRunningInTray.checked = !requested;
    showBackgroundStatus("This setting could not be changed.", true);
  } finally {
    elements.keepRunningInTray.disabled = false;
  }
});

elements.startWithWindows.addEventListener("change", async () => {
  const requested = elements.startWithWindows.checked;
  elements.startWithWindows.disabled = true;
  showStartupStatus(requested ? "Turning this on…" : "Turning this off…");
  try {
    const status = await window.desktop?.setStartupEnabled?.(requested);
    if (!status || status.error) {
      elements.startWithWindows.checked = Boolean(status?.enabled);
      showStartupStatus(status?.error || "Windows startup could not be updated.", true);
    } else {
      elements.startWithWindows.checked = Boolean(status.enabled);
      showStartupStatus(status.enabled
        ? startupEnabledMessage()
        : STARTUP_OFF_MESSAGE);
    }
  } catch {
    elements.startWithWindows.checked = !requested;
    showStartupStatus("Windows startup could not be updated.", true);
  } finally {
    elements.startWithWindows.disabled = false;
  }
});

elements.openLocalDataFolder.addEventListener("click", async () => {
  elements.openLocalDataFolder.disabled = true;
  try {
    const result = await window.desktop?.openLocalDataFolder?.();
    setBackupStatus(result?.ok ? "Opened the local data folder." : (result?.error || "The local data folder could not be opened."), !result?.ok);
  } catch {
    setBackupStatus("The local data folder could not be opened.", true);
  } finally {
    elements.openLocalDataFolder.disabled = false;
  }
});

// A Skoura certificate kept on this PC goes too: say so before anything is
// deleted. One with a public page can still be checked online; one kept in
// the app only can't be got back without a backup.
function deleteAllDataCertificateWarning() {
  const saved = loadJson(CERTIFICATES_KEY, null);
  const list = Array.isArray(saved?.certificates) ? saved.certificates : [];
  const published = list.map((entry) => {
    try { return JSON.parse(entry.signed).published === true; } catch { return false; }
  });
  if (!list.length) return "";
  return published.every(Boolean)
    ? "Your Skoura certificate is deleted from this PC too. It can still be checked online by its certificate ID, but to keep your own copy (and its Score Report), export a backup first."
    : "Your Skoura certificate is deleted from this PC too, and it has no public page, so it can't be got back. Export a backup first to keep it.";
}

elements.deleteAllLocalData.addEventListener("click", () => {
  const warning = deleteAllDataCertificateWarning();
  elements.deleteAllDataCertificate.textContent = warning;
  elements.deleteAllDataCertificate.hidden = !warning;
  elements.deleteAllDataAcknowledgement.value = "";
  elements.confirmDeleteAllData.disabled = true;
  elements.deleteAllDataStatus.hidden = true;
  elements.deleteAllDataDialog.showModal();
});

elements.deleteAllDataAcknowledgement.addEventListener("input", () => {
  elements.confirmDeleteAllData.disabled = elements.deleteAllDataAcknowledgement.value.trim() !== "DELETE";
});

function cancelDeleteAllData() {
  if (elements.deleteAllDataDialog.open) elements.deleteAllDataDialog.close();
  elements.deleteAllDataAcknowledgement.value = "";
  elements.confirmDeleteAllData.disabled = true;
}

elements.cancelDeleteAllData.addEventListener("click", cancelDeleteAllData);
elements.deleteAllDataDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  cancelDeleteAllData();
});

elements.confirmDeleteAllData.addEventListener("click", async () => {
  if (elements.deleteAllDataAcknowledgement.value.trim() !== "DELETE") return;
  elements.confirmDeleteAllData.disabled = true;
  elements.cancelDeleteAllData.disabled = true;
  elements.deleteAllDataStatus.hidden = false;
  elements.deleteAllDataStatus.classList.remove("is-error");
  elements.deleteAllDataStatus.textContent = "Deleting local data…";
  // Stays suspended through the reload on success, so nothing (including the
  // pagehide save of active sessions) can write the deleted data back.
  suspendPersistence();
  try {
    await closeNotesWindowFirst();
    const result = await window.desktop?.clearLocalData?.();
    if (!result?.ok) throw new Error(result?.error || "The desktop app did not complete deletion.");
    localStorage.clear();
    forgetKeptRecords();
    elements.deleteAllDataStatus.textContent = "Local data deleted. Reloading Skoura…";
    setTimeout(() => location.reload(), 350);
  } catch (error) {
    resumePersistence();
    elements.deleteAllDataStatus.classList.add("is-error");
    elements.deleteAllDataStatus.textContent = error?.message || "Local data could not be deleted.";
    elements.cancelDeleteAllData.disabled = false;
    elements.confirmDeleteAllData.disabled = false;
  }
});

function setDiagnosticsStatus(message, isError = false) {
  elements.diagnosticsStatus.textContent = message || "";
  elements.diagnosticsStatus.hidden = !message;
  elements.diagnosticsStatus.classList.toggle("is-error", Boolean(isError));
}

elements.copyDiagnostics.addEventListener("click", async () => {
  elements.copyDiagnostics.disabled = true;
  try {
    const result = await window.desktop?.copyDiagnostics?.();
    setDiagnosticsStatus(result?.ok ? "Diagnostics copied to the clipboard." : (result?.error || "Diagnostics could not be copied."), !result?.ok);
  } catch {
    setDiagnosticsStatus("Diagnostics could not be copied.", true);
  } finally {
    elements.copyDiagnostics.disabled = false;
  }
});

// The bundled documents use headings, paragraphs and lists. Build the nodes
// explicitly, and open source links through the main process on click.
function appendInlineMarkdown(parent, text) {
  const pattern = new RegExp(
    /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/.source + "|(" + LegalLinks.httpsPattern.source + ")", "gu"
  );
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parent.append(text.slice(last, match.index));
    if (match[1] || match[2]) {
      const node = document.createElement(match[1] ? "strong" : "code");
      node.textContent = match[1] || match[2];
      parent.append(node);
    } else {
      const rawUrl = match[4] || match[5];
      const url = LegalLinks.withoutPunctuation(rawUrl);
      const href = LegalLinks.hrefFor(url);
      const label = match[3] || url;
      if (href) {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        link.addEventListener("click", async (event) => {
          event.preventDefault();
          const request = legalDialogRequest;
          try {
            const result = await window.desktop?.openLegalLink?.(href);
            if (request === legalDialogRequest && elements.legalDialog.open) {
              elements.legalDialogStatus.textContent = result?.ok ? "" : "The source link could not be opened.";
            }
          } catch {
            if (request === legalDialogRequest && elements.legalDialog.open) {
              elements.legalDialogStatus.textContent = "The source link could not be opened.";
            }
          }
        });
        link.addEventListener("auxclick", (event) => event.preventDefault());
        parent.append(link);
      } else {
        parent.append(label);
      }
      if (match[5]) parent.append(rawUrl.slice(url.length));
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parent.append(text.slice(last));
}

function renderLegalMarkdown(source) {
  const nodes = [];
  let paragraph = [];
  let list = null;
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const node = document.createElement("p");
    appendInlineMarkdown(node, paragraph.join(" "));
    nodes.push(node);
    paragraph = [];
  };
  let skippedTitle = false;
  String(source).split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const item = line.match(/^(?:[-*]|(\d+)\.)\s+(.*)$/);
    if (!line) {
      flushParagraph();
      list = null;
    } else if (heading) {
      flushParagraph();
      list = null;
      if (heading[1].length === 1 && !skippedTitle) {
        skippedTitle = true;
        return;
      }
      const node = document.createElement("h3");
      appendInlineMarkdown(node, heading[2]);
      nodes.push(node);
    } else if (item) {
      flushParagraph();
      const ordered = Boolean(item[1]);
      if (!list || (list.tagName === "OL") !== ordered) {
        list = document.createElement(ordered ? "ol" : "ul");
        nodes.push(list);
      }
      const node = document.createElement("li");
      appendInlineMarkdown(node, item[2]);
      list.append(node);
    } else if (list && /^\s{2,}/.test(raw)) {
      // A wrapped list item continues on an indented line.
      list.lastElementChild.append(` ${line}`);
    } else {
      list = null;
      paragraph.push(line);
    }
  });
  flushParagraph();
  return nodes;
}

const NOTICE_LABELS = new Map([
  ["JLPT Word List", "MIT"],
  ["Vocabulary review references", "Study references"],
  ["KRADFILE", "CC BY-SA 4.0"],
  ["KanjiVG", "CC BY-SA 3.0"],
  ["いらすとや", "Illustration credits"],
  ["Skoura Books", "Illustrations and narration"],
  ["Storybooks Japan", "CC BY 3.0 and CC BY-NC 3.0"],
  ["Aozora Bunko short stories", "Public domain"],
  ["Fonts", "SIL Open Font License 1.1"],
  ["Electron", "MIT and runtime notices"],
  ["VOICEVOX", "LGPL v3 engine · VOICEVOX:四国めたん, 玄野武宏"],
  ["FSRS", "Scheduling model (MIT reference code)"],
  ["Anki logo", "Logo attribution"],
  ["External grammar resources", "Linked study resources"],
  ["Development and packaging dependencies", "Build tools"]
]);

function renderThirdPartyNotices(source) {
  const [intro, ...sections] = source.split(/(?=^##[ \t]+)/m);
  const list = document.createElement("div");
  list.className = "settings-card settings-licence-list";
  const chevron = elements.openLicenses.querySelector(".settings-chevron");
  for (const section of sections) {
    const [heading, ...nodes] = renderLegalMarkdown(section);
    const title = heading.textContent;
    const details = document.createElement("details");
    details.className = "settings-licence-entry";
    const summary = document.createElement("summary");
    summary.className = "settings-link-row";
    const copy = document.createElement("span");
    copy.className = "settings-row-copy";
    const label = document.createElement("strong");
    label.textContent = title;
    copy.append(label);
    if (NOTICE_LABELS.has(title)) copy.append(Object.assign(document.createElement("small"), { textContent: NOTICE_LABELS.get(title) }));
    summary.append(copy, chevron.cloneNode(true));
    const content = document.createElement("div");
    content.className = "settings-doc settings-licence-body";
    content.append(...nodes);
    details.append(summary, content);
    list.append(details);
  }
  return sections.length ? [...renderLegalMarkdown(intro), list] : renderLegalMarkdown(source);
}

const LEGAL_DOCUMENTS = {
  privacy: {
    title: "How Skoura handles your data",
    intro: "What Skoura saves on this PC, and what it connects to.",
    summary: [
      "Everything you study is saved on this PC. Nothing is sent online.",
      "No accounts, ads, tracking or analytics.",
      "Skoura only connects to Anki on this PC, and to websites you choose to open."
    ]
  },
  terms: {
    title: "Skoura terms of use",
    intro: "The terms for using Skoura Alpha v0.3.",
    summary: [
      "Skoura is a free early alpha: things can change, break or lose data, so keep a backup.",
      "Its study content is checked with care but can contain mistakes. It is not an official JLPT product.",
      "Other people's pictures, fonts, voices and books stay theirs and keep their own licences.",
      "Skoura comes with no warranty."
    ]
  },
  license: {
    title: "Skoura licence",
    intro: "MIT License",
    summary: [
      "Skoura’s own code is available under the MIT licence.",
      "The bundled third-party materials have their own licences and credits."
    ]
  },
  licenses: {
    title: "Third-party licences",
    intro: "Open a component to read its licence, credits and sources."
  },
  "certificate-terms": {
    title: "Skoura certificate terms",
    intro: "The terms for claiming a Skoura certificate.",
    summary: [
      "A Skoura certificate is not a qualification and not the JLPT.",
      "Type your own name: it can never be changed, and it is not checked.",
      "The exam must be your own work. A certificate gained by cheating can be revoked.",
      "You can ask for your certificate and its page to be deleted at any time."
    ]
  },
  "certificate-privacy": {
    title: "Privacy: the SJP-5 exam",
    intro: "What the SJP-5 exam sends to Skoura's server, and what is kept.",
    summary: [
      "Your answers are marked on the server and never kept; only whether each was right, for 30 days.",
      "Your name is stored only for a certificate with a public page (18 and over, if you agree).",
      "No email, account or password, and your IP address is never stored."
    ]
  }
};

let legalDialogRequest = 0;
let legalDialogText = "";

async function openLegalDocument(name) {
  const details = LEGAL_DOCUMENTS[name];
  if (!details) return;
  const request = ++legalDialogRequest;
  const summary = details.summary || [];
  // Once the certification exam is switched on, the privacy summary names
  // the one thing that is sent online. The dialog opens at once; the line
  // changes as soon as the main process answers.
  if (name === "privacy" && window.desktop?.certification?.local) {
    window.desktop.certification.local().then((reply) => {
      if (!reply?.enabled || request !== legalDialogRequest) return;
      elements.legalDialogSummaryList.querySelectorAll("li").forEach((item) => {
        item.textContent = item.textContent.replace(
          "Nothing is sent online.",
          "Nothing is sent online, except your answers and certificate when you take the SJP-5 exam."
        );
      });
    }).catch(() => {});
  }
  legalDialogText = "";
  elements.legalDialogTitle.textContent = details.title;
  elements.legalDialogIntro.textContent = details.intro;
  elements.legalDialogSummaryList.replaceChildren(...summary.map((line) => {
    const item = document.createElement("li");
    item.textContent = line;
    return item;
  }));
  elements.legalDialogSummary.hidden = !summary.length;
  elements.legalDialogActions.hidden = name === "privacy" || name === "terms";
  elements.legalDialogStatus.textContent = "";
  elements.copyLegalText.disabled = true;
  elements.legalDialogContent.replaceChildren(Object.assign(document.createElement("p"), { textContent: "Loading…" }));
  if (!elements.legalDialog.open) elements.legalDialog.showModal();
  elements.legalDialogContent.parentElement.scrollTop = 0;
  let contents = "";
  try {
    const result = await window.desktop?.legalDocument?.(name);
    if (result?.ok && typeof result.contents === "string") contents = result.contents;
  } catch {}
  if (request !== legalDialogRequest || !elements.legalDialog.open) return;
  if (!contents.trim()) {
    elements.legalDialogContent.replaceChildren(Object.assign(document.createElement("p"), { textContent: "This document is unavailable." }));
    return;
  }
  const nodes = name === "licenses" ? renderThirdPartyNotices(contents) : renderLegalMarkdown(contents);
  if (nodes[0]?.textContent.trim() === details.intro) nodes.shift();
  elements.legalDialogContent.replaceChildren(...nodes);
  legalDialogText = contents;
  elements.copyLegalText.disabled = false;
}

elements.copyLegalText.addEventListener("click", async () => {
  const request = legalDialogRequest;
  let copied = false;
  try {
    copied = Boolean((await window.desktop?.copyText?.(legalDialogText))?.ok);
  } catch {}
  if (request === legalDialogRequest && elements.legalDialog.open) {
    elements.legalDialogStatus.textContent = copied ? "Full text copied." : "The text could not be copied.";
  }
});
elements.openPrivacy.addEventListener("click", () => openLegalDocument("privacy"));
elements.openTerms.addEventListener("click", () => openLegalDocument("terms"));
elements.openAppLicense.addEventListener("click", () => openLegalDocument("license"));
elements.openLicenses.addEventListener("click", () => openLegalDocument("licenses"));
elements.openAnkiWebsite.addEventListener("click", async () => {
  const result = await window.desktop?.openExternal?.("https://apps.ankiweb.net/");
  if (!result?.ok) setBackupStatus(result?.error || "The Anki website could not be opened.", true);
});
elements.closeLegalDialog.addEventListener("click", () => elements.legalDialog.close());
elements.legalDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  elements.legalDialog.close();
});

// Docs opens Skoura's guide and FAQs on skoura.app; Website opens the home
// page. Both in the browser.
const SKOURA_DOCS_URL = "https://skoura.app/docs";
elements.openDocs.addEventListener("click", async () => {
  const result = await window.desktop?.openExternal?.(SKOURA_DOCS_URL);
  if (!result?.ok) setDiagnosticsStatus(result?.error || "The docs could not be opened. The address is " + SKOURA_DOCS_URL, true);
});

const SKOURA_WEBSITE_URL = "https://skoura.app/";
elements.openWebsite.addEventListener("click", async () => {
  const result = await window.desktop?.openExternal?.(SKOURA_WEBSITE_URL);
  if (!result?.ok) setDiagnosticsStatus(result?.error || "skoura.app could not be opened. The address is " + SKOURA_WEBSITE_URL, true);
});

// Email support and Say hello open the mail app at Skoura's own addresses
// (the main process only knows these two). If none opens, the address is shown.
async function openContactEmail(which, address) {
  let result = null;
  try {
    result = await window.desktop?.openContactEmail?.(which);
  } catch {
    result = null;
  }
  if (!result?.ok) setDiagnosticsStatus(result?.error || `No email app opened. The address is ${address}`, true);
}
elements.contactSupport.addEventListener("click", () => openContactEmail("support", "support@skoura.app"));
elements.contactHello.addEventListener("click", () => openContactEmail("hello", "hello@skoura.app"));

// Report a problem opens Skoura's GitHub issues in the browser, the same
// page as Welcome's "Report on GitHub".
elements.reportProblem.addEventListener("click", async () => {
  const result = await window.desktop?.openExternal?.(SKOURA_ISSUES_URL);
  if (!result?.ok) setDiagnosticsStatus(result?.error || "GitHub could not be opened. The address is " + SKOURA_ISSUES_URL, true);
});

// Copies the version line so it can go straight into a problem report.
elements.copyVersion.addEventListener("click", async () => {
  const text = [elements.applicationVersion.textContent, elements.applicationBuild.textContent].join(" · ");
  let copied = false;
  try {
    copied = Boolean((await window.desktop?.copyText?.(text))?.ok);
  } catch {
    copied = false;
  }
  elements.copyVersion.textContent = copied ? "Copied" : "Could not copy";
  setTimeout(() => { elements.copyVersion.textContent = "Copy version"; }, 1600);
});

// Copy details for a bug report. The main process gathers the details
// (bug-report.js) from the theme choice and level passed here; the dialog
// shows the text and Copy copies exactly what is shown.
function setBugReportStatus(message, isError = false) {
  elements.bugReportStatus.textContent = message || "";
  elements.bugReportStatus.hidden = !message;
  elements.bugReportStatus.classList.toggle("is-error", Boolean(isError));
}

elements.bugReportOpen.addEventListener("click", async () => {
  if (!window.desktop?.getBugReportDetails) {
    setDiagnosticsStatus("The details can be copied in the Skoura app.", true);
    return;
  }
  elements.bugReportOpen.disabled = true;
  try {
    const result = await window.desktop.getBugReportDetails({ theme: selectedTheme, level: selectedJlptLevel });
    if (!result?.ok || typeof result.text !== "string") {
      setDiagnosticsStatus(result?.error || "The details couldn't be gathered.", true);
      return;
    }
    elements.bugReportPreview.textContent = result.text;
    elements.bugReportCopy.disabled = false;
    setBugReportStatus("");
    elements.bugReportDialog.showModal();
    elements.bugReportCopy.focus();
  } catch {
    setDiagnosticsStatus("The details couldn't be gathered.", true);
  } finally {
    elements.bugReportOpen.disabled = false;
  }
});

elements.bugReportCopy.addEventListener("click", async () => {
  elements.bugReportCopy.disabled = true;
  let copied = false;
  try {
    copied = Boolean((await window.desktop?.copyText?.(elements.bugReportPreview.textContent))?.ok);
  } catch {
    copied = false;
  }
  setBugReportStatus(copied ? "Copied. Paste it into your report." : "The details couldn't be copied.", !copied);
  elements.bugReportCopy.disabled = false;
});

elements.bugReportCancel.addEventListener("click", () => elements.bugReportDialog.close());

// Check for updates. The main process asks GitHub (update-check.js); this
// page only shows the answer. The release page opens in the browser.
const UPDATE_COULD_NOT_CHECK = "Couldn't check. Try again later.";
let updateReleaseUrl = null;

function describeUpdate(result) {
  if (!result?.ok) return UPDATE_COULD_NOT_CHECK;
  return result.newer ? `${result.latest} is available` : `You have the latest version (${result.current})`;
}

function showUpdateResult(result) {
  elements.updateCheckStatus.textContent = describeUpdate(result);
  elements.updateCheckStatus.classList.toggle("is-error", !result?.ok);
  updateReleaseUrl = result?.ok && result.newer ? result.url : null;
  elements.updateOpenRelease.hidden = !updateReleaseUrl;
  requestAnimationFrame(updateSettingsScrollbar);
}

function updateWeeklyMessage(on) {
  return on
    ? "On. Skoura asks GitHub once a week and tells you when there's a new version."
    : "Off. Skoura only checks when you press Check for updates.";
}

async function refreshUpdateSettings() {
  if (!window.desktop?.getUpdateSettings) {
    elements.updateCheckNow.disabled = true;
    elements.updateCheckWeekly.disabled = true;
    elements.updateCheckStatus.textContent = "Updates can be checked in the Skoura app.";
    elements.updateWeeklyStatus.textContent = updateWeeklyMessage(false);
    return;
  }
  elements.updateCheckNow.disabled = false;
  elements.updateCheckWeekly.disabled = false;
  try {
    const state = await window.desktop.getUpdateSettings();
    elements.updateCheckWeekly.checked = state?.weekly === true;
    elements.updateWeeklyStatus.textContent = updateWeeklyMessage(elements.updateCheckWeekly.checked);
    // A weekly check that already ran shows its answer here.
    if (state?.last) showUpdateResult(state.last);
  } catch {
    elements.updateWeeklyStatus.textContent = updateWeeklyMessage(elements.updateCheckWeekly.checked);
  }
}

elements.updateCheckNow.addEventListener("click", async () => {
  if (!window.desktop?.checkForUpdates) return;
  elements.updateCheckNow.disabled = true;
  elements.updateOpenRelease.hidden = true;
  elements.updateCheckStatus.classList.remove("is-error");
  elements.updateCheckStatus.textContent = "Checking…";
  let result = null;
  try {
    result = await window.desktop.checkForUpdates();
  } catch {
    result = null;
  }
  showUpdateResult(result);
  elements.updateCheckNow.disabled = false;
});

elements.updateOpenRelease.addEventListener("click", async () => {
  if (!updateReleaseUrl) return;
  const result = await window.desktop?.openExternal?.(updateReleaseUrl);
  if (!result?.ok) {
    elements.updateCheckStatus.textContent = `The release page couldn't be opened. The address is ${updateReleaseUrl}`;
    elements.updateCheckStatus.classList.add("is-error");
  }
});

// The tray's Check for Updates…: the same check, answered in Skoura's own
// dialog. The answer shows in Settings too.
let trayCheckRunning = false;

async function runTrayUpdateCheck() {
  const dialog = elements.updateCheckDialog;
  if (trayCheckRunning || !window.desktop?.checkForUpdates) return;
  trayCheckRunning = true;
  elements.updateCheckDialogTitle.textContent = "Checking for updates…";
  elements.updateCheckDialogText.textContent = "Asking GitHub for the newest Skoura release. Nothing about you or your study is sent.";
  elements.updateCheckDialogText.classList.remove("is-error");
  elements.updateCheckDialogOpen.hidden = true;
  elements.updateCheckDialogClose.textContent = "OK";
  if (!dialog.open) dialog.showModal();
  let result = null;
  try {
    result = await window.desktop.checkForUpdates();
  } catch {
    result = null;
  }
  trayCheckRunning = false;
  showUpdateResult(result);
  if (!result?.ok) {
    elements.updateCheckDialogTitle.textContent = "Couldn't check for updates";
    elements.updateCheckDialogText.textContent = "Skoura couldn't reach GitHub. Try again later.";
  } else if (result.newer) {
    elements.updateCheckDialogTitle.textContent = `Skoura ${result.latest} is available`;
    elements.updateCheckDialogText.textContent = `You have ${result.current}. The release page has the download.`;
    elements.updateCheckDialogOpen.hidden = false;
    elements.updateCheckDialogClose.textContent = "Later";
  } else {
    elements.updateCheckDialogTitle.textContent = "You're up to date";
    elements.updateCheckDialogText.textContent = `You have the latest version of Skoura (${result.current}).`;
  }
}

window.desktop?.onTrayUpdateCheck?.(runTrayUpdateCheck);
elements.updateCheckDialogClose.addEventListener("click", () => elements.updateCheckDialog.close());
elements.updateCheckDialogOpen.addEventListener("click", async () => {
  if (!updateReleaseUrl) return;
  const result = await window.desktop?.openExternal?.(updateReleaseUrl);
  if (result?.ok) {
    elements.updateCheckDialog.close();
    return;
  }
  elements.updateCheckDialogText.textContent = `The release page couldn't be opened. The address is ${updateReleaseUrl}`;
  elements.updateCheckDialogText.classList.add("is-error");
});

elements.updateCheckWeekly.addEventListener("change", async () => {
  const requested = elements.updateCheckWeekly.checked;
  elements.updateCheckWeekly.disabled = true;
  try {
    const result = await window.desktop?.setUpdateWeekly?.(requested);
    elements.updateCheckWeekly.checked = result?.weekly === true;
    elements.updateWeeklyStatus.textContent = result?.ok
      ? updateWeeklyMessage(elements.updateCheckWeekly.checked)
      : (result?.error || "That setting couldn't be saved.");
  } catch {
    elements.updateCheckWeekly.checked = !requested;
    elements.updateWeeklyStatus.textContent = "That setting couldn't be saved.";
  } finally {
    elements.updateCheckWeekly.disabled = false;
  }
});

elements.settingsAnkiConnectCheck.addEventListener("click", async () => {
  elements.settingsAnkiConnectCheck.disabled = true;
  try {
    await refreshAnkiPathStatus();
  } finally {
    elements.settingsAnkiConnectCheck.disabled = false;
  }
});

elements.settingsAnkiConnectHelp.addEventListener("click", () => {
  const open = elements.settingsAnkiConnectSteps.hidden;
  elements.settingsAnkiConnectSteps.hidden = !open;
  elements.settingsAnkiConnectHelp.setAttribute("aria-expanded", String(open));
  requestAnimationFrame(updateSettingsScrollbar);
});

// Settings › Certificates. The certificate code comes with the Exam page
// (feature-loader.js), so Settings loads it when it opens, and the list
// waits for it if the learner is quicker.
async function certificationController() {
  if (!rendererControllers.has("certification")) await ensureExamFeature();
  return rendererControllers.get("certification") || null;
}

document.getElementById("viewSjpCertificates")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await (await certificationController())?.openSettingsList();
  } catch {
    // The summary keeps saying what it said; nothing else to show.
  } finally {
    button.disabled = false;
  }
});

function renderSettingsPage() {
  applyTheme(selectedTheme);
  setBackupStatus("");
  setDiagnosticsStatus("");
  void certificationController().then((controller) => controller?.prepareSettings()).catch(() => {});
}

registerRendererController("settings", {
  elements: ownRendererElements({
    prefixes: ["settings", "startup", "background", "backup", "notification", "startWithWindows", "keepRunningInTray", "exportBackup", "importBackup", "level", "update", "bugReport"],
    names: ["openSettings", "quitSkoura", "quitSkouraDetail", "openLocalDataFolder", "deleteAllLocalData", "copyDiagnostics", "openDocs", "openWebsite", "contactSupport", "contactHello", "reportProblem", "openPrivacy", "openTerms", "openAppLicense", "openLicenses", "openAnkiWebsite", "copyVersion"]
  }),
  render: renderSettingsPage,
  activate: refreshSettingsStatus,
  deactivate: saveSettings
});

// Shared persistence and date helpers used by feature controllers.
function loadJson(key, fallback) {
  // A record kept in memory with changes not yet written is written first,
  // so this reads what the learner last did.
  if (keptRecords.get(key)?.changed) writeKeptRecords();
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

// Mirrors local storage into files in the app's data folder. Debounced so a
// burst of saves costs one write, and sends only the records that changed:
// the main process writes only those. The first save of a run sends the
// records that differ from what the disk held at start-up; every record is
// sent (and replaces the set on disk) after a restore, after "Delete all
// data" fails, and after a save that failed, so the disk can never drift
// from local storage.
let persistTimer = null;
// Records changed since the last save went out.
const changedKeys = new Set();
// The next save sends every record.
let persistWhole = false;
// The first save of a run hasn't gone out yet.
let persistFirst = true;
// True while "Delete all data" runs. Nothing may then be written to local
// storage or the data file, or the deleted data could return on next launch.
let persistenceSuspended = false;
let persistFailures = 0;

// ---- Records kept in memory -----------------------------------------------------
// The records that grow with every study day (the Vocab deck, Today, Kanji,
// the daily snapshot) are read once and kept: rating a card changes the kept
// record and marks it changed, and its text is written to local storage once,
// when the save to disk goes out (400 ms after the last change), or at once
// when the page is hidden or closed, or something reads it with loadJson.
// Ten years of a record is millions of characters, so reading and writing it
// as text on every answer would slow each answer as the learner's history
// grows.
//
// A kept record, changed or not, is trusted only while local storage still
// holds the text it came from, so anything that writes the key another way
// (a backup restore, saveJson) is seen on the next read, and a change kept
// here is never written over it: what was written last stands.
const keptRecords = new Map();

function readRecord(key, normalise = (value) => value) {
  const kept = keptRecords.get(key);
  const text = localStorage.getItem(key);
  if (kept && kept.text === text) return kept.value;
  let value;
  try {
    value = normalise(text === null ? null : JSON.parse(text));
  } catch {
    value = normalise(null);
  }
  keptRecords.set(key, { value, text, changed: false });
  return value;
}

// Keeps `value` as the record's newest state, to be written with the next
// save. False while saving is paused for "Delete all data".
function writeRecord(key, value) {
  if (persistenceSuspended) return false;
  const kept = keptRecords.get(key);
  keptRecords.set(key, { value, text: kept ? kept.text : localStorage.getItem(key), changed: true });
  persistToDisk(key);
  if (STUDY_SNAPSHOT_SOURCE_KEYS.has(key)) scheduleStudySnapshot();
  return true;
}

// Writes every changed record's text to local storage. A record that can't
// be written (storage full) stays changed and is tried again with the next
// save; the learner is told, as for saveJson.
function writeKeptRecords() {
  if (persistenceSuspended) return;
  let failed = false;
  keptRecords.forEach((kept, key) => {
    if (!kept.changed) return;
    if (localStorage.getItem(key) !== kept.text) {
      keptRecords.delete(key);
      return;
    }
    const text = JSON.stringify(kept.value);
    try {
      localStorage.setItem(key, text);
    } catch {
      localSaveFailedKeys.add(key);
      failed = true;
      return;
    }
    kept.text = text;
    kept.changed = false;
    changedKeys.add(key);
    if (localSaveFailedKeys.delete(key)) failed = true;
  });
  if (failed) updateSaveFailureNotice();
}

// After a restore or "Delete all data" has replaced local storage: nothing
// kept from before may be written back, and the next save sends every record.
function forgetKeptRecords() {
  keptRecords.clear();
  persistWhole = true;
}

window.addEventListener("pagehide", () => writeKeptRecords());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") writeKeptRecords();
});
const PERSIST_DELAY_MS = 400;
const PERSIST_RETRY_MS = 5000;
const PERSIST_FAILURES_BEFORE_NOTICE = 2;

function persistedDataSnapshot() {
  writeKeptRecords();
  const data = {};
  PERSIST_KEYS.forEach((key) => {
    const raw = localStorage.getItem(key);
    if (raw !== null) data[key] = raw;
  });
  return data;
}

// What the next save sends: { changes: { key: text, or null when removed } },
// or { data } with every record.
function persistPayload() {
  writeKeptRecords();
  const hydration = window.desktop?.hydration;
  const knowsDisk = hydration?.available && Array.isArray(hydration.matching) && Array.isArray(hydration.onDisk);
  if (persistWhole || (persistFirst && !knowsDisk)) {
    persistWhole = false;
    persistFirst = false;
    changedKeys.clear();
    return { data: persistedDataSnapshot() };
  }
  const persisted = new Set(PERSIST_KEYS);
  const keys = new Set(changedKeys);
  changedKeys.clear();
  if (persistFirst) {
    persistFirst = false;
    const matching = new Set(hydration.matching);
    PERSIST_KEYS.forEach((key) => { if (!matching.has(key)) keys.add(key); });
    hydration.onDisk.forEach((key) => { if (!persisted.has(key)) keys.add(key); });
  }
  const changes = {};
  keys.forEach((key) => { changes[key] = persisted.has(key) ? localStorage.getItem(key) : null; });
  return { changes };
}

// Keys whose last save to local storage failed (full storage, or a value that
// can't be written). Each clears when that key saves again.
let localSaveFailedKeys = new Set();
// The learner chose Hide: the note stays away for the rest of this run.
let saveFailureNoticeDismissed = false;

// One calm note for both kinds of failure: a change that didn't reach local
// storage, and a data file that keeps failing to save. It never blocks study,
// shows once however many answers fail, and clears itself once saving works.
function updateSaveFailureNotice() {
  const failing = localSaveFailedKeys.size > 0 || persistFailures >= PERSIST_FAILURES_BEFORE_NOTICE;
  elements.saveFailureNotice.hidden = !failing || saveFailureNoticeDismissed;
}

function dismissSaveFailureNotice() {
  saveFailureNoticeDismissed = true;
  updateSaveFailureNotice();
}
elements.saveFailureNoticeHide.addEventListener("click", dismissSaveFailureNotice);

// A single failed save is often a virus scanner holding the file for a moment,
// so the learner only hears about it once the retry fails too.
function recordPersistResult(result) {
  if (result.skipped || persistenceSuspended) return;
  if (result.ok) {
    persistFailures = 0;
    updateSaveFailureNotice();
    return;
  }
  persistFailures += 1;
  // What didn't reach the disk goes with the next save: every record, so
  // nothing that changed meanwhile can be missed.
  persistWhole = true;
  updateSaveFailureNotice();
  if (persistTimer === null) schedulePersist(Math.min(60000, PERSIST_RETRY_MS * persistFailures));
}

async function writePersistedSnapshot() {
  if (!window.desktop?.persistStore) return { ok: true, skipped: true };
  if (persistenceSuspended) return { ok: false, error: "Saving is paused while local data is deleted." };
  let result;
  try {
    const payload = persistPayload();
    if (payload.changes && !Object.keys(payload.changes).length) return { ok: true, unchanged: true };
    const reply = await window.desktop.persistStore(payload);
    result = reply?.ok ? reply : { ok: false, error: reply?.error || "Local data could not be saved." };
  } catch (error) {
    result = { ok: false, error: error?.message || "Local data could not be saved." };
  }
  recordPersistResult(result);
  return result;
}

function schedulePersist(delayMs) {
  clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    // The normal save path is intentionally non-blocking: recordPersistResult
    // retries and reports failures. Callers that must know the file is
    // durable before continuing (backup restore) use flushPersistToDisk.
    void writePersistedSnapshot();
  }, delayMs);
}

// Saves soon: the records named, or every record when none is named.
function persistToDisk(...keys) {
  if (!window.desktop?.persistStore || persistenceSuspended) return;
  if (keys.length) keys.forEach((key) => changedKeys.add(key));
  else persistWhole = true;
  schedulePersist(PERSIST_DELAY_MS);
}

async function flushPersistToDisk() {
  if (persistTimer !== null) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  return writePersistedSnapshot();
}

// Called before "Delete all data" asks the main process to delete, so a save
// that is still waiting cannot recreate what is being removed.
function suspendPersistence() {
  persistenceSuspended = true;
  clearTimeout(persistTimer);
  persistTimer = null;
}

// Deletion failed and the learner's data stays, so save it again in case
// suspendPersistence cancelled a save that was waiting.
function resumePersistence() {
  persistenceSuspended = false;
  persistToDisk();
}

// Returns false when the change wasn't saved, and then the learner is told.
function saveJson(key, value) {
  if (persistenceSuspended) return false;
  // Written whole here, so a kept copy of the record is out of date.
  keptRecords.delete(key);
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    localSaveFailedKeys.add(key);
    updateSaveFailureNotice();
    return false;
  }
  if (localSaveFailedKeys.delete(key)) updateSaveFailureNotice();
  persistToDisk(key);
  if (STUDY_SNAPSHOT_SOURCE_KEYS.has(key)) scheduleStudySnapshot();
  return true;
}

// ---- The daily progress snapshot -----------------------------------------------
// Today's row is rewritten a few seconds after study data is saved, so a burst
// of answers costs one write. study-snapshot-recorder.js registers the writer.
// A backup restore holds writes until the app reloads, so figures from the
// data being replaced never land in the restored record.
const STUDY_SNAPSHOT_DELAY_MS = 4000;
let studySnapshotTimer = null;
let studySnapshotWriter = null;
let studySnapshotsHeld = false;

function registerStudySnapshotWriter(writer) {
  studySnapshotWriter = typeof writer === "function" ? writer : null;
}

function scheduleStudySnapshot(delayMs = STUDY_SNAPSHOT_DELAY_MS) {
  if (studySnapshotsHeld || !studySnapshotWriter) return;
  clearTimeout(studySnapshotTimer);
  studySnapshotTimer = window.setTimeout(flushStudySnapshot, delayMs);
}

function flushStudySnapshot() {
  clearTimeout(studySnapshotTimer);
  studySnapshotTimer = null;
  if (studySnapshotsHeld || persistenceSuspended || !studySnapshotWriter) return;
  try { studySnapshotWriter(); } catch { /* a snapshot never gets in the way of studying */ }
}

function holdStudySnapshots(held) {
  studySnapshotsHeld = Boolean(held);
  if (studySnapshotsHeld) {
    clearTimeout(studySnapshotTimer);
    studySnapshotTimer = null;
  }
}
function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function shiftDateKey(key, amount) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + amount);
  return localDateKey(date);
}

let calendarRovingDateKey = "";

function focusCalendarDate(dateKey) {
  const cells = [...elements.calendarGrid.querySelectorAll(".calendar-day")];
  const target = cells.find((cell) => cell.dataset.date === dateKey) || cells.find((cell) => !cell.classList.contains("outside-month")) || cells[0];
  cells.forEach((cell) => { cell.tabIndex = cell === target ? 0 : -1; });
  if (target) {
    calendarRovingDateKey = target.dataset.date;
    target.focus();
  }
}

function renderCalendar(focusAfterRender = false) {
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  const firstOfMonth = new Date(year, month, 1, 12);
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const firstVisible = new Date(year, month, 1 - mondayOffset, 12);
  const today = localDateKey();

  elements.calendarMonthLabel.textContent = firstOfMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });
  elements.calendarGrid.replaceChildren();
  elements.calendarGrid.setAttribute("aria-rowcount", "6");
  elements.calendarGrid.setAttribute("aria-colcount", "7");

  const focusKey = calendarRovingDateKey || selectedDashboardDate;

  for (let rowIndex = 0; rowIndex < 6; rowIndex += 1) {
    const row = document.createElement("div");
    row.className = "calendar-row";
    row.setAttribute("role", "row");
    for (let columnIndex = 0; columnIndex < 7; columnIndex += 1) {
      const index = rowIndex * 7 + columnIndex;
      const date = new Date(firstVisible);
      date.setDate(firstVisible.getDate() + index);
      const dateKey = localDateKey(date);
      const button = document.createElement("button");
      button.className = "calendar-day";
      button.type = "button";
      button.role = "gridcell";
      button.dataset.date = dateKey;
      button.tabIndex = dateKey === focusKey ? 0 : -1;
      button.autofocus = dateKey === selectedDashboardDate;
      button.textContent = date.getDate();
      button.setAttribute("aria-label", date.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      }));
      button.classList.toggle("outside-month", date.getMonth() !== month);
      button.classList.toggle("is-today", dateKey === today);
      button.classList.toggle("selected", dateKey === selectedDashboardDate);
      if (dateKey === today) button.setAttribute("aria-current", "date");
      button.setAttribute("aria-selected", String(dateKey === selectedDashboardDate));
      button.addEventListener("click", () => {
        selectedDashboardDate = dateKey;
        closeCalendar();
        renderDashboard();
      });
      row.append(button);
    }
    elements.calendarGrid.append(row);
  }

  if (!elements.calendarGrid.querySelector('.calendar-day[tabindex="0"]')) {
    const firstInMonth = elements.calendarGrid.querySelector(".calendar-day:not(.outside-month)");
    if (firstInMonth) firstInMonth.tabIndex = 0;
  }
  if (focusAfterRender) focusCalendarDate(calendarRovingDateKey);
}

function handleCalendarGridKeydown(event) {
  const cell = event.target.closest(".calendar-day");
  if (!cell) return;
  const current = dateFromKey(cell.dataset.date);
  const target = new Date(current);
  const mondayIndex = (current.getDay() + 6) % 7;
  if (event.key === "ArrowLeft") target.setDate(current.getDate() - 1);
  else if (event.key === "ArrowRight") target.setDate(current.getDate() + 1);
  else if (event.key === "ArrowUp") target.setDate(current.getDate() - 7);
  else if (event.key === "ArrowDown") target.setDate(current.getDate() + 7);
  else if (event.key === "Home") target.setDate(current.getDate() - mondayIndex);
  else if (event.key === "End") target.setDate(current.getDate() + 6 - mondayIndex);
  else if (["PageUp", "PageDown"].includes(event.key)) {
    const monthStep = event.key === "PageUp" ? -1 : 1;
    const targetMonth = current.getMonth() + monthStep;
    const lastDay = new Date(current.getFullYear(), targetMonth + 1, 0, 12).getDate();
    target.setFullYear(current.getFullYear(), targetMonth, Math.min(current.getDate(), lastDay));
  } else return;
  event.preventDefault();
  calendarRovingDateKey = localDateKey(target);
  if (target.getMonth() !== calendarViewDate.getMonth() || target.getFullYear() !== calendarViewDate.getFullYear()) {
    calendarViewDate = new Date(target.getFullYear(), target.getMonth(), 1, 12);
    renderCalendar(true);
  } else {
    focusCalendarDate(calendarRovingDateKey);
  }
}

function openCalendar() {
  calendarViewDate = dateFromKey(selectedDashboardDate);
  calendarRovingDateKey = selectedDashboardDate;
  renderCalendar();
  elements.todayButton.setAttribute("aria-expanded", "true");
  elements.calendarDialog.showModal();
  requestAnimationFrame(() => focusCalendarDate(selectedDashboardDate));
}

function closeCalendar() {
  if (elements.calendarDialog.open) elements.calendarDialog.close();
  elements.todayButton.setAttribute("aria-expanded", "false");
}

function saveAccountability() {
  writeRecord(ACCOUNTABILITY_KEY, accountability);
}

function saveActiveSessions(force = false) {
  const now = Date.now();
  if (!force && now - lastActiveSessionPersistAt < 5000) return;
  lastActiveSessionPersistAt = now;
  saveJson(ACTIVE_SESSIONS_KEY, {
    kana: activeKanaTask,
    vocab: activeVocabTask,
    kanji: activeKanjiTask,
    anki: activeAnkiSession
  });
}

function saveAnkiCaptureState() {
  saveJson(ANKI_CAPTURE_STATE_KEY, ankiCaptureState);
}

function foundationSourceSignature(sourceIds) {
  return [...new Set((Array.isArray(sourceIds) ? sourceIds : []).map(String))]
    .sort()
    .join("|");
}

function customSetSourceId(set) {
  return `custom:${set.id}`;
}

function normaliseFoundationCustomSets(value) {
  const usedIds = new Set();
  return (Array.isArray(value) ? value : [])
    .filter((set) => set && typeof set === "object")
    .slice(0, 100)
    .map((set) => {
      const rawId = String(set.id || "").replace(/[^a-z0-9-]/gi, "").slice(0, 80);
      const id = rawId || `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const name = String(set.name || "").trim().slice(0, 60);
      const wordIds = [...new Set((Array.isArray(set.wordIds) ? set.wordIds : [])
        .map(String)
        .filter((wordId) => vocabFoundations.wordById(wordId)))];
      if (!name || !wordIds.length || usedIds.has(id)) return null;
      usedIds.add(id);
      return {
        id,
        name,
        wordIds,
        createdAt: Math.max(0, Number(set.createdAt) || Date.now()),
        updatedAt: Math.max(0, Number(set.updatedAt) || Date.now())
      };
    })
    .filter(Boolean);
}

function normaliseFoundationData(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const customSets = normaliseFoundationCustomSets(source.customSets);
  const customSourceIds = new Set(customSets.map(customSetSourceId));
  const settings = vocabFoundations.normaliseSettings(source.settings);
  settings.selectedSources = settings.selectedSources.filter((sourceId) => (
    vocabFoundations.sourceById(sourceId) || customSourceIds.has(sourceId)
  ));
  if (!settings.selectedSources.length && !Array.isArray(source.settings?.selectedSources)) {
    settings.selectedSources = [...vocabFoundations.DEFAULT_SETTINGS.selectedSources];
  }
  const words = {};
  Object.entries(source.words || {}).forEach(([id, stats]) => {
    if (vocabFoundations.wordById(id)) words[id] = vocabFoundations.normaliseWordStats(stats);
  });
  const dailySets = {};
  Object.entries(source.dailySets || {}).slice(-120).forEach(([dateKey, saved]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    const buckets = {};
    if (Array.isArray(saved)) {
      const cleanIds = [...new Set(saved.filter((id) => vocabFoundations.wordById(id)))];
      const legacyKey = foundationSourceSignature(
        settings.selectedSources.length
          ? settings.selectedSources
          : vocabFoundations.DEFAULT_SETTINGS.selectedSources
      );
      if (cleanIds.length) buckets[legacyKey] = cleanIds;
    } else if (saved && typeof saved === "object") {
      Object.entries(saved).slice(0, 80).forEach(([signature, ids]) => {
        if (!signature || !Array.isArray(ids)) return;
        const cleanIds = [...new Set(ids.filter((id) => vocabFoundations.wordById(id)))];
        if (cleanIds.length) buckets[String(signature).slice(0, 1500)] = cleanIds;
      });
    }
    if (Object.keys(buckets).length) dailySets[dateKey] = buckets;
  });
  const sessions = (Array.isArray(source.sessions) ? source.sessions : [])
    .filter((saved) => saved && typeof saved === "object" && Number.isFinite(Number(saved.startedAt)))
    .sort((left, right) => Number(right.startedAt) - Number(left.startedAt))
    .slice(0, 100);
  let active = null;
  if (source.active && typeof source.active === "object") {
    const wordIds = [...new Set((Array.isArray(source.active.wordIds) ? source.active.wordIds : [])
      .filter((id) => vocabFoundations.wordById(id)))];
    if (wordIds.length) {
      const settings = vocabFoundations.normaliseSettings({
        newWords: source.active.newWords,
        direction: source.active.direction,
        autoAdvance: source.active.autoAdvance,
        instantCheck: source.active.instantCheck,
        font: source.active.font,
        selectedSources: source.active.selectedSources
      });
      settings.selectedSources = settings.selectedSources.filter((sourceId) => (
        vocabFoundations.sourceById(sourceId) || customSourceIds.has(sourceId)
      ));
      active = {
        id: String(source.active.id || `foundation-${Date.now()}`),
        startedAt: Number(source.active.startedAt) || Date.now(),
        dateKey: /^\d{4}-\d{2}-\d{2}$/.test(source.active.dateKey)
          ? source.active.dateKey
          : localDateKey(),
        wordIds,
        newWords: settings.newWords,
        direction: settings.direction,
        autoAdvance: settings.autoAdvance,
        instantCheck: settings.instantCheck,
        font: settings.font,
        selectedSources: settings.selectedSources,
        elapsedSeconds: Math.max(0, Number(source.active.elapsedSeconds) || 0),
        correct: Math.max(0, Number(source.active.correct) || 0),
        incorrect: Math.max(0, Number(source.active.incorrect) || 0),
        totalResponseMs: Math.max(0, Number(source.active.totalResponseMs) || 0),
        questionNumber: Math.max(0, Number(source.active.questionNumber) || 0),
        coverage: [...new Set((Array.isArray(source.active.coverage) ? source.active.coverage : [])
          .filter((id) => wordIds.includes(id)))],
        retryQueue: (Array.isArray(source.active.retryQueue) ? source.active.retryQueue : [])
          .filter((item) => item && wordIds.includes(item.id))
          .slice(0, 80)
          .map((item) => ({
            id: item.id,
            due: Math.max(0, Number(item.due) || 0)
          })),
        wordResults: source.active.wordResults && typeof source.active.wordResults === "object"
          ? source.active.wordResults
          : {},
        lastWordId: wordIds.includes(source.active.lastWordId) ? source.active.lastWordId : "",
        currentWordId: wordIds.includes(source.active.currentWordId) ? source.active.currentWordId : "",
        currentDirection: ["meaning", "reading", "flexible"].includes(source.active.currentDirection)
          ? source.active.currentDirection
          : "",
        currentCardWrong: Boolean(source.active.currentCardWrong),
        currentAnswered: Boolean(source.active.currentAnswered),
        lastAnswerCorrect: Boolean(source.active.lastAnswerCorrect),
        milestoneReached: Boolean(source.active.milestoneReached)
      };
    }
  }
  return {
    settings,
    words,
    dailySets,
    customSets,
    sessions,
    active
  };
}

// Word stats are saved to the shared word record; the rest to Vocab's own.
// If the shared record can't be saved, the stats stay in Vocab's record too,
// and the next start moves them across.
function saveVocabData() {
  vocabDataStore.prepareForSave();
  WordProgress.putVocabWords(wordProgress, vocabData.foundation.words);
  const shared = saveWordProgress();
  saveJson(VOCAB_PRACTICE_KEY, shared ? { ...vocabData, foundation: { ...vocabData.foundation, words: {} } } : vocabData);
}

// ---- The shared word record ---------------------------------------------------
// One progress record per word id (src/shared/word-progress.js): "knows the
// word" from Vocab and "can read its kanji" from Kanji. Vocab and Kanji keep
// their usual in-memory shapes (foundation.words, srs.items["word:<id>"]);
// these helpers fill them from the shared record on load and take the word
// progress back out on save.

function saveWordProgress() {
  return saveJson(WORD_PROGRESS_KEY, wordProgress);
}

function savedVocabQuizProgress() {
  return VocabQuiz.normaliseProgress(loadJson(VOCAB_QUIZZES_KEY, null));
}

// Moves word progress still kept in the Vocab and Kanji records into the
// shared record. A copy of the old progress is saved first, and the old
// copies are only removed once the shared record has been saved and read
// back holding all of it. Until then loading merges both, so nothing is lost
// if a step fails. Running it again changes nothing.
function moveLegacyWordProgress(now = Date.now()) {
  const savedVocab = loadJson(VOCAB_PRACTICE_KEY, null);
  const savedKanji = loadJson(KANJI_PRACTICE_KEY, null);
  const legacy = WordProgress.legacyParts(savedVocab, savedKanji);
  if (!WordProgress.hasLegacy(legacy)) return "nothing to move";
  const backup = { version: WordProgress.VERSION, savedAt: now, vocabWords: legacy.vocabWords, kanjiWords: legacy.kanjiWords };
  if (!saveJson(WORD_PROGRESS_BACKUP_KEY, backup)) return "backup failed";
  wordProgress = WordProgress.migrate(wordProgress, legacy, now);
  if (!saveWordProgress()) return "save failed";
  if (!WordProgress.holdsLegacy(WordProgress.normalise(loadJson(WORD_PROGRESS_KEY, null)), legacy)) return "check failed";
  const cleared = WordProgress.withoutLegacy(savedVocab, savedKanji);
  if (Object.keys(legacy.vocabWords).length) saveJson(VOCAB_PRACTICE_KEY, cleared.vocab);
  if (Object.keys(legacy.kanjiWords).length) saveJson(KANJI_PRACTICE_KEY, cleared.kanji);
  return "moved";
}

// The saved Vocab record with its word stats from the shared record.
function vocabRecordWithWordProgress(saved) {
  const record = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const foundation = record.foundation && typeof record.foundation === "object" && !Array.isArray(record.foundation)
    ? record.foundation
    : {};
  return { ...record, foundation: { ...foundation, words: WordProgress.vocabWordsWithRecord(foundation.words, wordProgress) } };
}

// Kanji's record as saved: its word items go to the shared record. If that
// can't be saved they stay in Kanji's record too, for the next start to move.
function kanjiRecordForSave(record) {
  const srs = WordProgress.takeKanjiWords(wordProgress, record.srs);
  return saveWordProgress() ? { ...record, srs } : record;
}

// Kanji's saved srs with its word items, for Today and Profile, which read it
// without opening the Kanji section.
function savedKanjiSrs(savedKanji = readRecord(KANJI_PRACTICE_KEY)) {
  return KanjiSrs.normaliseSrs(WordProgress.kanjiSrsWithWords(savedKanji?.srs, wordProgress));
}

// Saving problems share the Anki Stats notice. The error tone keeps a later
// automatic connection check from hiding the message.
function showAnkiPersistenceError(message) {
  elements.ankiStatsConnectionBody.textContent = message;
  elements.ankiStatsConnection.classList.remove("is-connected");
  if (elements.ankiStatsConnection.dataset) elements.ankiStatsConnection.dataset.tone = "error";
  if (elements.ankiStatsConnectionTitle) elements.ankiStatsConnectionTitle.textContent = "Your saved sessions need attention";
  elements.ankiStatsConnection.hidden = false;
}

function saveAnkiStats(session = null) {
  if (session && !session.title && !window.desktop?.upsertAnkiSession) {
    ankiStatsStore.nameLocalSession(session, localDateKey(new Date(session.startedAt)));
  }
  ankiStatsStore.prepareForSave();
  if (session && window.desktop?.upsertAnkiSession) {
    window.desktop.upsertAnkiSession(session, { nameNewSession: true }).then(async (result) => {
      if (!result?.ok) {
        showAnkiPersistenceError(result?.error || "Anki history could not be written to its database.");
        return;
      }
      ankiStatsVersion = ankiStatsStore.confirmSessionSaved(result);
      await refreshLifetimeAnkiPerformance();
    }).catch(() => showAnkiPersistenceError("Anki history could not be written to its database."));
    // Older history still waiting to move into the database stays until
    // hydrateAnkiHistory confirms the move.
    if (!migratedAnkiStats) {
      localStorage.removeItem(ANKI_STATS_KEY);
      persistToDisk(ANKI_STATS_KEY);
    }
  } else if (window.desktop?.saveAnkiHistory) {
    window.desktop.saveAnkiHistory(ankiStats).then((result) => {
      if (!result?.ok) showAnkiPersistenceError(result?.error || "Anki history could not be restored.");
    }).catch(() => showAnkiPersistenceError("Anki history could not be restored."));
  } else {
    ankiStatsVersion += 1;
    saveJson(ANKI_STATS_KEY, ankiStats);
  }
}

async function loadAnkiSessionDetail(id) {
  const summary = ankiStats.sessions.find((session) => session.id === id);
  if (!summary || Array.isArray(summary.cards) || summary.loadingCards || !window.desktop?.loadAnkiSession) return summary;
  ankiStatsStore.markDetailLoading(summary, true);
  try {
    const detail = await window.desktop.loadAnkiSession(id);
    ankiStatsStore.mergeSessionDetail(summary, detail);
  } finally {
    ankiStatsStore.markDetailLoading(summary, false);
  }
  return summary;
}

const ANKI_HISTORY_PAGE_SIZE = 200;
let ankiHistoryPageLoading = false;

async function loadMoreAnkiHistory() {
  if (
    !ankiHistoryHydrated
    || !ankiStats.hasMore
    || ankiHistoryPageLoading
    || !window.desktop?.loadAnkiHistory
  ) return 0;
  ankiHistoryPageLoading = true;
  try {
    const page = await window.desktop.loadAnkiHistory({
      limit: ANKI_HISTORY_PAGE_SIZE,
      offset: ankiStats.sessions.length
    });
    if (page?.error) return 0;
    const before = ankiStats.sessions.length;
    ankiStatsStore.appendHistoryPage(page);
    renderAnkiStatsIfLoaded();
    return ankiStats.sessions.length - before;
  } catch {
    // Keep known history and allow a retry after a transient failure.
    return 0;
  } finally {
    ankiHistoryPageLoading = false;
  }
}

async function hydrateAnkiHistory() {
  if (ankiHistoryHydrated) return;
  if (window.__SKOURA_PREVIEW_ANKI_STATS) {
    ankiHistoryHydrated = true;
    return;
  }
  if (!window.desktop?.loadAnkiHistory) {
    ankiHistoryHydrated = true;
    return;
  }
  let stored;
  try {
    stored = await window.desktop.loadAnkiHistory({ limit: ANKI_HISTORY_PAGE_SIZE, offset: 0 });
  } catch {
    ankiHistoryHydrated = true;
    return;
  }
  if (stored?.error) {
    showAnkiPersistenceError(stored.error);
    ankiHistoryHydrated = true;
    return;
  }

  if (!Number(stored?.total) && Array.isArray(migratedAnkiStats?.sessions) && migratedAnkiStats.sessions.length) {
    const legacy = {
      sessions: migratedAnkiStats.sessions.filter((saved) => (
        saved && typeof saved === "object" && Number.isFinite(Number(saved.startedAt))
      ))
    };
    let saved = null;
    try {
      saved = await window.desktop.saveAnkiHistory(legacy);
    } catch {}
    if (!saved?.ok) {
      // Local storage holds the only copy of this older history, so it stays
      // until a save is confirmed. The next launch tries the move again.
      showAnkiPersistenceError("Your earlier Anki history could not be moved into Skoura's database yet. It is still saved, and Skoura will try again next time it starts.");
      ankiHistoryHydrated = true;
      return;
    }
    stored = await window.desktop.loadAnkiHistory({ limit: ANKI_HISTORY_PAGE_SIZE, offset: 0 });
  }
  ankiStatsStore.replaceFromHistory(stored);
  ankiStatsVersion = ankiStats.dataVersion;

  migratedAnkiStats = null;
  localStorage.removeItem(ANKI_STATS_KEY);
  persistToDisk(ANKI_STATS_KEY);
  ankiHistoryHydrated = true;
  await refreshLifetimeAnkiPerformance();
}

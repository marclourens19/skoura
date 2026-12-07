// Shared, local-first renderer state. No feature event listeners belong in this file.

const savedSettings = loadJson(SETTINGS_KEY, null);
const starterKeys = [
  ...HIRAGANA.filter((kana) => kana.category === "basic").slice(0, 5),
  ...KATAKANA.filter((kana) => kana.category === "basic").slice(0, 5)
].map(kanaKey);

let settings = savedSettings && typeof savedSettings === "object"
  ? savedSettings
  : { selected: starterKeys, hasChosenSet: false };
const completionKey = taskEngine.completionKey;
const taskOccursOn = taskEngine.taskOccursOn;
const taskMeta = taskEngine.taskMeta;
const savedSelection = Array.isArray(settings.selected) ? settings.selected : starterKeys;
let selectedKeys = new Set(savedSelection.filter((key) => ALL_KANA.some((kana) => kanaKey(kana) === key)));
if (!selectedKeys.size) selectedKeys = new Set(starterKeys);

let selectedScript = ["hiragana", "katakana", "both"].includes(settings.script)
  ? settings.script
  : "hiragana";
let selectedDirection = settings.direction || "kana-romaji";
let selectedTheme = settings.theme || "system";
let selectedJlptLevel = settings.jlptLevel || "N5";
// The learner's sidebar choice: false shows the full sidebar, true folds it
// into the icon rail. theme-init.js applies it before first paint.
let sidebarCollapsed = settings.sidebarCollapsed === true;
// Grammar lessons drop furigana above kanji mastered in the Kanji section.
let hideMasteredFurigana = settings.hideMasteredFurigana === true;
// Who reads Japanese aloud: "female" (四国めたん) or "male" (玄野武宏).
let japaneseVoice = settings.japaneseVoice === "male" ? "male" : "female";
// Reading's soft page-turn sound: on unless the learner turns it off.
let pageTurnSound = settings.pageTurnSound !== false;
let currentKana = null;
let answered = false;
let session = { correct: 0, incorrect: 0, totalResponseMs: 0 };
// One compact row per finished kana session, newest first. This is the time
// series the profile's speed and accuracy curves are drawn from; the lifetime
// per-kana totals in `progress` cannot show a trend on their own.
let kanaHistory = loadJson(KANA_HISTORY_KEY, null);
if (!kanaHistory || typeof kanaHistory !== "object" || Array.isArray(kanaHistory)) kanaHistory = {};
kanaHistory.sessions = (Array.isArray(kanaHistory.sessions) ? kanaHistory.sessions : [])
  .filter((row) => row && typeof row === "object");
// The learner's own captured grammar points, newest first. Stored as an object
// wrapper so a backup can restore it (bare arrays are rejected on restore).
let grammarEntries = grammarLog.normaliseLog(loadJson(GRAMMAR_LOG_KEY, null));
let grammarPracticeData = grammarPracticeEngine.normaliseData(loadJson(GRAMMAR_PRACTICE_KEY, null));
let progress = loadJson(PROGRESS_KEY, {});
// Reading Practice was removed, so its saved data is dropped. The data file is
// rewritten from PERSIST_KEYS, which no longer include it.
const REMOVED_READING_PRACTICE_KEY = "japanese-reading-practice-v1";
function dropRemovedReadingPractice() {
  if (localStorage.getItem(REMOVED_READING_PRACTICE_KEY) === null) return false;
  localStorage.removeItem(REMOVED_READING_PRACTICE_KEY);
  persistToDisk();
  return true;
}
dropRemovedReadingPractice();
let accountability = loadJson(ACCOUNTABILITY_KEY, null);
if (!accountability || typeof accountability !== "object") accountability = {};
if (!Array.isArray(accountability.tasks)) accountability.tasks = [];
if (!accountability.completions || typeof accountability.completions !== "object") accountability.completions = {};
// Human-readable evidence for each completed task. Kept separately from the
// boolean completion map so old backups remain compatible and every existing
// completion check stays simple.
if (!accountability.completionDetails
  || typeof accountability.completionDetails !== "object"
  || Array.isArray(accountability.completionDetails)) {
  accountability.completionDetails = {};
}
if (!accountability.notified || typeof accountability.notified !== "object") accountability.notified = {};
// Quantitative logs (minutes/cards/pages/videos), keyed like completions by
// `taskId::dateKey`. Kept parallel to completions so anything reading a task as
// simply done/not-done keeps working; the log adds the amount on top.
if (!accountability.logs || typeof accountability.logs !== "object") accountability.logs = {};
// Per-day task dispositions beyond "done", keyed like completions by
// `taskId::dateKey`: { status: "skipped" | "rescheduled", movedTo?, at }. Lets an
// unchecked task read as a deliberate choice rather than a failure.
if (!accountability.taskDispositions || typeof accountability.taskDispositions !== "object") {
  accountability.taskDispositions = {};
}
const originalTasksJson = JSON.stringify(accountability.tasks);
// Saved reading tasks become general study tasks, and a routine one leaves the
// routine. Old backups pass through here after a restore too.
routinePresets.retireReadingTasks(accountability, localDateKey());
const seenTaskIds = new Set();
accountability.tasks = accountability.tasks
  .map((task, index) => taskEngine.normaliseTask(task, localDateKey(), index))
  .filter(Boolean)
  .map((task, index) => {
    if (!seenTaskIds.has(task.id)) {
      seenTaskIds.add(task.id);
      return task;
    }
    const unique = { ...task, id: `recovered-task-${Date.now()}-${index}` };
    seenTaskIds.add(unique.id);
    return unique;
  });
// Drops the retired 30-day challenge and Starter Routine fields, offers the
// routine setup once to anyone part way through the challenge, and normalises
// the saved daily routine choice. Old backups pass through here after a restore.
const upgradedAccountability = routinePresets.upgradeAccountability(accountability);
if (upgradedAccountability || JSON.stringify(accountability.tasks) !== originalTasksJson) {
  saveJson(ACCOUNTABILITY_KEY, accountability);
}
// After this startup normalisation, every change to `accountability` goes
// through this store (src/shared/accountability-store.js). Read it directly.
const accountabilityStore = window.AccountabilityStore.createAccountabilityStore(accountability, {
  isLogMet: logbook.isLogMet
});
let migratedAnkiStats = window.__SKOURA_PREVIEW_ANKI_STATS
  || loadJson(ANKI_STATS_KEY, null);
let ankiStats = migratedAnkiStats;
if (!ankiStats || typeof ankiStats !== "object") ankiStats = {};
if (!Array.isArray(ankiStats.sessions)) ankiStats.sessions = [];
ankiStats.sessions = ankiStats.sessions
  .filter((saved) => saved && typeof saved === "object" && Number.isFinite(Number(saved.startedAt)));
ankiStats.totalSessions = Math.max(ankiStats.sessions.length, Number(ankiStats.totalSessions) || 0);
ankiStats.dataVersion = Math.max(0, Number(ankiStats.dataVersion) || 0);
// After this startup normalisation, every change to `ankiStats` goes through
// this store (src/shared/anki-stats-store.js). Hydration replaces the record,
// so these two callbacks are the only code that reassigns the binding; read
// the binding directly.
const ankiStatsStore = window.AnkiStatsStore.createAnkiStatsStore({
  read: () => ankiStats,
  assign(record) { ankiStats = record; }
});
// Bumped by saveAnkiStats(), the single choke point every mutation of
// ankiStats.sessions already goes through. Lets the lifetime analysis below
// be cached correctly without analyzeAnkiPerformance itself needing to know
// anything about ankiStats — it stays a pure function of its argument, which
// is what lets tests/renderer-logic.js drive the real function directly.
let ankiStatsVersion = ankiStats.dataVersion;
let ankiHistoryHydrated = Boolean(window.__SKOURA_PREVIEW_ANKI_STATS) || !window.desktop?.loadAnkiHistory;
let vocabData = null;
// `vocabData` is built on the first Vocab load (feature-loader.js), and every
// change to it goes through this store (src/shared/vocab-data-store.js). These
// callbacks are the only code that reassigns the binding; read it directly.
// The Vocab engine loads with the feature, so its normaliser is looked up when
// the store needs it.
const vocabDataStore = window.VocabDataStore.createVocabDataStore({
  read: () => vocabData,
  assign(record) { vocabData = record; },
  normaliseSettings: (settings) => vocabEngine.normaliseSettings(settings),
  normaliseFoundation: normaliseFoundationData
});
let persistedActiveSessions = loadJson(ACTIVE_SESSIONS_KEY, {});
if (!persistedActiveSessions || typeof persistedActiveSessions !== "object") persistedActiveSessions = {};
let ankiCaptureState = loadJson(ANKI_CAPTURE_STATE_KEY, {});
if (!ankiCaptureState || typeof ankiCaptureState !== "object") ankiCaptureState = {};
if (!Number.isFinite(Number(ankiCaptureState.lastCheckedAt))) {
  ankiCaptureState.lastCheckedAt = Math.max(
    Date.now(),
    ...ankiStats.sessions.map((saved) => Number(saved.endedAt) || Number(saved.startedAt) || 0)
  );
}
accountability.tasks.forEach((task) => {
  // Upgrade the original seeded Kanji lesson, which predated the dedicated
  // Kanji section and was therefore stored as a generic task.
  if (task.planDefault && task.type === "general" && task.title === "Learn 5 New Kanji") {
    task.type = "kanji";
  }
  if (task.planDefault && task.type === "general" && task.title === "Learn Today's Grammar") {
    task.type = "grammar";
  }
  if (!["general", "kana", "vocab", "kanji", "grammar", "anki"].includes(task.type)) task.type = "general";
});

let selectedDashboardDate = localDateKey();
let calendarViewDate = dateFromKey(selectedDashboardDate);
let editingTaskId = null;
let activeKanaTask = persistedActiveSessions.kana && typeof persistedActiveSessions.kana === "object"
  ? persistedActiveSessions.kana
  : null;
let activeVocabTask = persistedActiveSessions.vocab && typeof persistedActiveSessions.vocab === "object"
  ? persistedActiveSessions.vocab
  : null;
let activeKanjiTask = persistedActiveSessions.kanji && typeof persistedActiveSessions.kanji === "object"
  ? persistedActiveSessions.kanji
  : null;
let activeAnkiSession = persistedActiveSessions.anki && typeof persistedActiveSessions.anki === "object"
  ? persistedActiveSessions.anki
  : null;
// Every change to the four running sessions above goes through this store
// (src/shared/active-session-store.js). These two callbacks are the only code
// that reassigns the bindings; read the bindings directly.
const activeSessionStore = window.ActiveSessionStore.createActiveSessionStore({
  read(kind) {
    if (kind === "kana") return activeKanaTask;
    if (kind === "vocab") return activeVocabTask;
    if (kind === "kanji") return activeKanjiTask;
    return activeAnkiSession;
  },
  assign(kind, session) {
    if (kind === "kana") activeKanaTask = session;
    else if (kind === "vocab") activeVocabTask = session;
    else if (kind === "kanji") activeKanjiTask = session;
    else activeAnkiSession = session;
  }
});
// Whether the learner uses Anki with Skoura (Settings › Connections, or
// "I use Anki" in Welcome). While it is off, Anki is hidden everywhere (Anki
// Stats, its Settings rows, Anki tasks on Today) and Skoura stops reading
// reviews from Anki; the saved history is kept. null means not decided yet:
// Anki shows as before until resolveAnkiInUse() (routine-controller.js)
// settles it from what is saved on this PC.
let ankiInUse = routinePresets.resolveUsesAnki({
  saved: settings.useAnki,
  routine: accountability.routine,
  tasks: accountability.tasks,
  sessionCount: ankiStats.sessions.length,
  captureSeen: Number.isFinite(Number(loadJson(ANKI_CAPTURE_STATE_KEY, null)?.lastCheckedAt)),
  activeSession: activeAnkiSession,
  todayKey: localDateKey()
});
function ankiEnabled() {
  return ankiInUse !== false;
}
// Kana mastered: both Kana Tests passed (shared/kana-test.js). A mastered
// learner doesn't see Kana (its sidebar item, kana tasks on Today, the Kana
// drill tile) unless they turn on Settings › "Show Kana", saved as showKana.
// Nothing is deleted, and Kana stays mastered either way.
let showKanaWhenMastered = settings.showKana === true;
function kanaMastered() {
  return window.KanaTest.known(window.KanaTest.normalise(loadJson(KANA_TEST_KEY, null)));
}
function kanaShown() {
  return showKanaWhenMastered || !kanaMastered();
}
// Whether Today shows a task type: Anki follows "Use Anki with Skoura", kana
// follows kanaShown().
function taskTypeShown(type) {
  if (type === "anki") return ankiEnabled();
  if (type === "kana") return kanaShown();
  return true;
}
let ankiSessionInterval = null;
let ankiCardPollInterval = null;
let ankiCardPollRunning = false;
let automaticAnkiPollInterval = null;
let automaticAnkiPollRunning = false;
let nextAutomaticAnkiPollAt = 0;
let pendingAnkiTask = null;
let taskCountdownInterval = null;
let vocabTaskCountdownInterval = null;
let kanjiTaskCountdownInterval = null;
let selectedAnkiStatsSessionId = null;
let ankiConnectionCheck = 0;
let elapsedSeconds = 0;
let timerInterval = null;
let promptStartedAt = 0;
let promptElapsedMs = 0;
let promptTimingActive = false;
let questionNumber = 0;
let retryQueue = [];
let audioPlaybackTimer = null;
let foundationPickerStartsTask = false;
let kanjiPickerStartsTask = false;
let systemSuspended = false;
let lastActivityState = { idleSeconds: 0, windowVisible: true, windowFocused: true };
let lastActiveSessionPersistAt = 0;

// One progress record per word, shared by Vocab and Kanji. Word progress
// still in the Vocab and Kanji records moves in before either is read.
let wordProgress = WordProgress.normalise(loadJson(WORD_PROGRESS_KEY, null));
moveLegacyWordProgress();
// What Vocab knows about a word and whether Kanji can read it, for either
// section to show the other's progress.
window.WordProgressView = Object.freeze({
  status: (id) => WordProgress.wordStatus(wordProgress, id),
  knowsWord: (id) => WordProgress.knowsWord(wordProgress, id),
  readsKanji: (id) => WordProgress.readsKanji(wordProgress, id),
  // A single kanji in the Kanji course: the level that teaches it (0 when
  // the course doesn't) and its stage there (0 until its lesson is taken).
  kanji: (character) => ({
    level: KanjiSrs.levelOf(String(character)),
    stage: Math.max(0, Number(loadJson(KANJI_PRACTICE_KEY, null)?.srs?.items?.[KanjiSrs.kanjiItemId(String(character))]?.stage) || 0)
  })
});

// Kanji the learner has mastered in the Kanji section: stage V or above in
// its spaced reviews. Grammar asks this when it draws furigana.
window.KanjiProgress = Object.freeze({
  masteredCharacters: () => KanjiSrs.masteredCharacters(loadJson(KANJI_PRACTICE_KEY, null)),
  isMastered: (character) => KanjiSrs.masteredCharacters(loadJson(KANJI_PRACTICE_KEY, null)).has(String(character)),
  hidesFurigana: () => hideMasteredFurigana
});

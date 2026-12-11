// Kanji controller: the saved Kanji record, the section's tabs and the kanji
// font. Each tab is drawn elsewhere: Home and Dictionary by
// kanji-home-controller.js, Practice by kanji-practice-controller.js.
const kanjiFoundation = window.KanjiFoundation;
const kanjiPresentation = window.VocabPresentation;
if (!kanjiFoundation || !kanjiPresentation) throw new Error("Kanji Foundation data did not load.");

const kanjiRoot = document.querySelector("#kanjiView");
const kanjiElement = (selector) => kanjiRoot.querySelector(selector) || document.querySelector(selector);
const kanjiElements = {
  homeTab: kanjiElement("#kanjiHomeTab"),
  homePage: kanjiElement("#kanjiHomePage"),
  practiceTab: kanjiElement("#kanjiPracticeTab"),
  practicePage: kanjiElement("#kanjiPracticePage"),
  libraryTab: kanjiElement("#kanjiLibraryTab"),
  libraryPage: kanjiElement("#kanjiLibraryPage"),
  headerBack: kanjiElement("#kanjiHeaderBack"),
  headerSettings: kanjiElement("#kanjiHeaderSettings"),
  settingsButton: kanjiElement("#kanjiSettingsButton"),
  settingsPanel: kanjiElement("#kanjiSettingsPanel"),
  font: kanjiElement("#kanjiFont"),
  vacation: kanjiElement("#kanjiVacation"),
  autoplayAudio: kanjiElement("#kanjiAutoplayAudio"),
  lessonBatch: kanjiElement("#kanjiLessonBatch"),
  dailyLessons: kanjiElement("#kanjiDailyLessons")
};

const KANJI_ASKS = ["meaning", "reading", "both"];
const KANJI_ROUND_LENGTHS = ["endless", "all", "10", "20", "50"];

// Practice settings: kanji or words, what to answer, the round length, Enter
// to continue, the level filter and the kanji and words chosen. Only learned
// items can be chosen; the Practice tab drops the rest when it draws.
function normaliseKanjiPractice(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    kind: source.kind === "word" ? "word" : "kanji",
    ask: KANJI_ASKS.includes(source.ask) ? source.ask : "meaning",
    roundLength: KANJI_ROUND_LENGTHS.includes(String(source.roundLength)) ? String(source.roundLength) : "endless",
    pressEnter: source.pressEnter === true,
    level: Number.isInteger(source.level) && source.level >= 0 && source.level <= KanjiSrs.LEVELS.length ? source.level : 0,
    selected: [...new Set((Array.isArray(source.selected) ? source.selected : []).map(String).filter((id) => kanjiFoundation.entryById(id)))],
    selectedWords: [...new Set((Array.isArray(source.selectedWords) ? source.selectedWords : []).map(String).filter((id) => /^word:[\w-]+$/.test(id)))]
  };
}

// Everything already saved is kept as it was; fields this version no longer
// uses (the old practice sets and session) stay in the record untouched.
function loadKanjiData() {
  const source = loadJson(KANJI_PRACTICE_KEY, null);
  const raw = source && typeof source === "object" && !Array.isArray(source) ? source : {};
  const progress = {};
  Object.entries(raw.progress || {}).forEach(([id, stats]) => {
    if (kanjiFoundation.entryById(id)) progress[id] = kanjiFoundation.normaliseStats(stats);
  });
  return {
    ...raw,
    version: kanjiFoundation.VERSION,
    settings: kanjiFoundation.normaliseSettings(raw.settings, []),
    progress,
    sessions: (Array.isArray(raw.sessions) ? raw.sessions : [])
      .filter((row) => row && typeof row === "object" && Number.isFinite(Number(row.startedAt)))
      .slice(0, 200),
    practice: normaliseKanjiPractice(raw.practice),
    // Levels, lessons and spaced reviews. Saved practice from before levels
    // existed gives each practised kanji a starting stage; the practice
    // record itself is kept exactly as it was. Word items live in the shared
    // word record and are put back in here.
    srs: KanjiSrs.normaliseSrs(WordProgress.kanjiSrsWithWords(
      raw.srs || KanjiSrs.migrateFromPractice(progress, kanjiFoundation.masteryState, Date.now()),
      wordProgress
    ))
  };
}

let kanjiData = loadKanjiData();
let kanjiMode = "home";

// Word items are saved to the shared word record; the rest to Kanji's own.
function saveKanjiData() {
  writeRecord(KANJI_PRACTICE_KEY, kanjiRecordForSave(kanjiData));
}

function setKanjiMode(mode) {
  kanjiMode = ["home", "practice", "library"].includes(mode) ? mode : "home";
  [
    ["home", kanjiElements.homeTab, kanjiElements.homePage],
    ["practice", kanjiElements.practiceTab, kanjiElements.practicePage],
    ["library", kanjiElements.libraryTab, kanjiElements.libraryPage]
  ].forEach(([name, tab, page]) => {
    const active = name === kanjiMode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    page.hidden = !active;
  });
  // Kanji Home shows its own Back to Home in the header on its inner pages.
  kanjiElements.headerBack.hidden = true;
  if (kanjiMode === "home") window.KanjiHome?.render();
  if (kanjiMode === "practice") window.KanjiPractice?.render();
  if (kanjiMode === "library") {
    window.KanjiHome?.renderDictionary();
    requestAnimationFrame(() => window.updateKanjiLibraryScrollbar?.());
  }
}

// The Japanese font, from the header's gear (one gear for Home, Practice and
// the Dictionary). It is set on the page root so dictionary entries follow it.
const KANJI_FONTS = ["rounded", "gothic", "ud", "mincho", "textbook"];
function applyKanjiFont(value) {
  const font = KANJI_FONTS.includes(value) ? value : "rounded";
  kanjiElements.font.value = font;
  document.documentElement.dataset.kanjiFont = font;
}
FocusPractice.bindPopover(kanjiElements.settingsButton, kanjiElements.settingsPanel);
kanjiElements.font.addEventListener("change", () => {
  kanjiData.settings = { ...kanjiData.settings, font: kanjiElements.font.value, fontChosen: true };
  applyKanjiFont(kanjiData.settings.font);
  saveKanjiData();
});
applyKanjiFont(kanjiData.settings.font);

// Saying a word aloud after a right reading in the quiz.
kanjiElements.autoplayAudio.checked = kanjiData.settings.autoplayAudio !== false;
kanjiElements.autoplayAudio.addEventListener("change", () => {
  kanjiData.settings = { ...kanjiData.settings, autoplayAudio: kanjiElements.autoplayAudio.checked };
  saveKanjiData();
});

// Vacation mode, as WaniKani's: every review timer stops while it's on, and
// picks up where it stopped when it's turned off.
kanjiElements.vacation.checked = Boolean(kanjiData.srs.vacationSince);
kanjiElements.vacation.addEventListener("change", () => {
  if (kanjiElements.vacation.checked) KanjiSrs.startVacation(kanjiData.srs, Date.now());
  else KanjiSrs.endVacation(kanjiData.srs, Date.now());
  saveKanjiData();
  setKanjiMode(kanjiMode);
});

// Lessons per batch and per day, from the gear. Home redraws with the new
// numbers; a lesson already open keeps its batch.
kanjiElements.lessonBatch.value = String(kanjiData.srs.lessonBatch);
kanjiElements.dailyLessons.value = String(kanjiData.srs.dailyLessons);
[["lessonBatch", kanjiElements.lessonBatch], ["dailyLessons", kanjiElements.dailyLessons]].forEach(([key, select]) => select.addEventListener("change", () => {
  kanjiData.srs = KanjiSrs.normaliseSrs({ ...kanjiData.srs, [key]: Number(select.value) });
  select.value = String(kanjiData.srs[key]);
  saveKanjiData();
  if (kanjiMode === "home") window.KanjiHome?.render();
}));

function activateKanji() {
  setKanjiMode(kanjiMode);
}

function deactivateKanji() {
  window.KanjiHome?.deactivate();
  window.KanjiPractice?.pause();
  saveKanjiData();
}

kanjiElements.homeTab.addEventListener("click", () => setKanjiMode("home"));
kanjiElements.practiceTab.addEventListener("click", () => setKanjiMode("practice"));
kanjiElements.libraryTab.addEventListener("click", () => setKanjiMode("library"));

// A daily Kanji task opens Practice; its timer starts with the round.
rendererControllers.set("kanji", {
  activate: activateKanji,
  deactivate: deactivateKanji,
  render: () => setKanjiMode(kanjiMode),
  setMode: setKanjiMode,
  openPicker: () => setKanjiMode("practice"),
  startTaskSelection() {
    setKanjiMode("practice");
  },
  resumeTask() {
    setKanjiMode("practice");
  },
  hasSession: () => Boolean(window.KanjiPractice?.hasRound()),
  pauseStopwatch: () => window.KanjiPractice?.pause()
});

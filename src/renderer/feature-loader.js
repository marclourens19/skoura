// Feature scripts are classic scripts because the existing renderer deliberately
// shares one lexical runtime. Loading them sequentially preserves that model
// while keeping vocabulary data and large Vocab/Anki controllers out of
// the Today and Kana startup path.
const featureScriptPromises = new Map();
let vocabRuntimeReady = false;

function loadFeatureScript(source, { inOrder = false } = {}) {
  if (featureScriptPromises.has(source)) return featureScriptPromises.get(source);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    // inOrder: fetched alongside the others, but run in the order added.
    if (inOrder) script.async = false;
    script.src = source;
    script.dataset.lazyFeature = source;
    script.addEventListener("load", resolve, { once: true });
    script.addEventListener("error", () => reject(new Error(`Could not load ${source}`)), { once: true });
    document.body.append(script);
  });
  featureScriptPromises.set(source, promise);
  return promise;
}

// The files are read side by side and still run one after another, in the
// order given, so each finds what the ones before it set up.
async function loadFeatureScripts(sources) {
  const waiting = sources.filter((source) => featureScriptPromises.has(source));
  await Promise.all(waiting.map((source) => featureScriptPromises.get(source)));
  await Promise.all(sources.map((source) => loadFeatureScript(source, { inOrder: true })));
}

function initialiseVocabRuntimeState() {
  if (vocabRuntimeReady) return;
  vocabEngine = window.VocabEngine;
  vocabFoundations = window.VocabFoundations;
  vocabPresentation = window.VocabPresentation;
  vocabLearning = window.VocabLearning;
  if (!vocabEngine || !vocabFoundations || !vocabPresentation || !vocabLearning) {
    throw new Error("Vocabulary feature data did not load.");
  }
  vocabDataStore.load(vocabRecordWithWordProgress(loadJson(VOCAB_PRACTICE_KEY, null)));
  vocabRuntimeReady = true;
  updateMilestoneEvidence((record) => seedMilestoneVocabBaseline(record, Date.now()));
  scheduleStudySnapshot();
}

async function ensureAnkiHistoryReady() {
  await hydrateAnkiHistory();
  await refreshLifetimeAnkiPerformance();
}

async function ensureAnkiStatsFeature() {
  await ensureAnkiHistoryReady();
  if (!rendererControllers.has("anki-stats")) {
    await loadFeatureScript("shared/anki-session-review.js");
    await loadFeatureScript("renderer/anki-stats-controller.js");
  }
  return rendererControllers.get("anki-stats");
}

async function ensureVocabFeature() {
  if (!vocabRuntimeReady) {
    await loadFeatureScripts([
      "shared/vocab-presentation.js",
      "shared/vocab-engine.js",
      "shared/n5-vocabulary-data.js",
      // Reference entries for kanji the Kanji course doesn't teach yet: a
      // unit's "Kanji you'll see" only makes a button of a kanji with an entry.
      "shared/kanji-extra-data.js",
      "shared/answer-matching.js",
      // The course: its words, units and lessons, how each word is spelled
      // by a unit, and what the Units home shows.
      "shared/kanji-foundation-data.js",
      "shared/vocab-supplement-data.js",
      "shared/vocab-course-data.js",
      "shared/vocab-course.js",
      "shared/vocab-foundations.js",
      "shared/vocab-learning.js",
      "shared/vocab-spelling.js",
      "shared/vocab-home.js",
      // Practice: its rounds, run as Kana's are.
      "shared/vocab-practice.js",
      // Lessons: their content and the player, which checks the Use drills
      // with Grammar's lesson engine.
      "shared/vocab-lessons-data.js",
      "shared/vocab-decks.js",
      // The Skoura N5 deck: its pictures, word groups and cards (one file
      // per group, as vocab-deck-cards.js lists them, then the index).
      "shared/deck-pictures-data.js",
      "shared/vocab-deck-groups.js",
      "shared/vocab-deck-cards/u01.js",
      "shared/vocab-deck-cards/u02.js",
      "shared/vocab-deck-cards/u03.js",
      "shared/vocab-deck-cards/u04a.js",
      "shared/vocab-deck-cards/u04b.js",
      "shared/vocab-deck-cards/u05.js",
      "shared/vocab-deck-cards/u06.js",
      "shared/vocab-deck-cards/u07.js",
      "shared/vocab-deck-cards/u08a.js",
      "shared/vocab-deck-cards/u08b.js",
      "shared/vocab-deck-cards/u09a.js",
      "shared/vocab-deck-cards/u09b.js",
      "shared/vocab-deck-cards/u10.js",
      "shared/vocab-deck-cards/u11.js",
      "shared/vocab-deck-cards/u12.js",
      "shared/vocab-deck-cards/u13.js",
      "shared/vocab-deck-cards/u14.js",
      "shared/vocab-deck-cards/u15.js",
      "shared/vocab-deck-cards/u16a.js",
      "shared/vocab-deck-cards/u16b.js",
      "shared/vocab-deck-cards.js",
      // Its scheduler (FSRS) loads at start-up, for Profile (index.html).
      "shared/grammar-lessons-engine.js",
      "shared/vocab-lesson-player.js",
      "shared/vocab-quiz.js",
      // Scene lessons: Lesson 1 so far.
      // One file per unit, then the index that joins them
      // (vocab-scene-lessons-data.js lists the same files).
      "shared/vocab-scene-lessons/unit-01.js",
      "shared/vocab-scene-lessons-data.js",
      "shared/vocab-scene-lesson.js",
      "shared/vocab-milestone-progress.js"
      // Japanese speech (renderer/japanese-voice.js) and its pre-made clips
      // (shared/vocab-audio.js, shared/speech-audio.js) load at startup, for
      // Kana, Kanji and Grammar too.
    ]);
    initialiseVocabRuntimeState();
  }
  if (!rendererControllers.has("vocab-shell")) {
    await loadFeatureScript("renderer/vocab-shell-controller.js");
  }
  await ensureAnkiHistoryReady();
  if (!rendererControllers.has("vocab-home")) {
    await loadFeatureScript("renderer/vocab-home-controller.js");
  }
  if (!rendererControllers.has("vocab-practice")) {
    await loadFeatureScript("renderer/vocab-practice-controller.js");
  }
  return rendererControllers.get("vocab-shell");
}

// The lists of speech's pre-made clips (Vocab's, then everything else's:
// scripts/build-vocab-audio.js and build-speech-audio.js). Speech looks a
// line up in them as it is asked to say it, so they load before any section
// that speaks is shown (showView): a listen button always plays its clip on
// the first tap. Today and the rest of start-up never need them.
const SPEECH_CLIP_SCRIPTS = [
  "shared/vocab-audio-data.js",
  "shared/vocab-audio.js",
  "shared/speech-audio-data.js",
  "shared/speech-audio.js"
];
const SPEAKING_VIEWS = ["kana", "vocab", "kanji", "grammar", "exam", "settings"];
const speechClipsReady = () => Boolean(window.SpeechAudio);
function ensureSpeechClips() {
  return speechClipsReady() ? Promise.resolve() : loadFeatureScripts(SPEECH_CLIP_SCRIPTS);
}

async function ensureKanjiFeature() {
  if (!window.VocabPresentation) await loadFeatureScript("shared/vocab-presentation.js");
  if (!window.N5VocabularyData) await loadFeatureScript("shared/n5-vocabulary-data.js");
  if (!window.AnswerMatching) await loadFeatureScript("shared/answer-matching.js");
  if (!window.KanjiFoundation) await loadFeatureScript("shared/kanji-foundation-data.js");
  if (!window.KanjiWordNotes) await loadFeatureScript("shared/kanji-word-notes-data.js");
  if (!window.KanjiExtra) await loadFeatureScript("shared/kanji-extra-data.js");
  // Stroke order, for Kanji's pages only.
  if (!window.KanjiStrokes) await loadFeatureScript("shared/kanji-strokes-data.js");
  if (!rendererControllers.has("kanji")) {
    await loadFeatureScript("renderer/kanji-controller.js");
  }
  if (!window.KanjiHome) await loadFeatureScript("renderer/kanji-home-controller.js");
  if (!window.KanjiPractice) await loadFeatureScript("renderer/kanji-practice-controller.js");
  return rendererControllers.get("kanji");
}

// Profile, Today's Grammar task and the lessons share the course's summary
// (units, lessons in order, unit tests, fixed papers), without the lessons.
async function ensureGrammarMilestoneFeature() {
  await loadFeatureScripts([
    "shared/grammar-lessons-engine.js",
    "shared/grammar-lessons-summary.js",
    "shared/grammar-exam-engine.js",
    "shared/grammar-milestone-progress.js"
  ]);
}

// Furigana in the lesson screens reuses the Vocab presentation helper.
async function ensureGrammarLessonsFeature() {
  if (!window.VocabPresentation) await loadFeatureScript("shared/vocab-presentation.js");
  await ensureGrammarMilestoneFeature();
  await loadFeatureScripts([
    // The lessons themselves, checked when they were built.
    "shared/grammar-lessons-checked.js",
    "shared/grammar-exam-data.js",
    "shared/kanji-grammar-links.js",
    "shared/grammar-speech.js",
    "renderer/grammar-exam-controller.js",
    "renderer/grammar-lessons-controller.js"
  ]);
  return window.GrammarLessonsController;
}

// The Exam page: the N5 practice test, its papers and the page itself. The
// furigana markup parser comes from Grammar's lesson engine.
async function ensureExamFeature() {
  if (!rendererControllers.has("exam")) {
    // The certification exam's course check needs the Skoura N5 deck.
    await ensureVocabFeature();
    await loadFeatureScripts([
      "shared/grammar-lessons-engine.js",
      "shared/n5-exam-engine.js",
      // もんだい３ shows the Skoura N5 deck's pictures.
      "shared/deck-pictures-data.js",
      "shared/n5-exam-data.js",
      // The listening clips made ahead (scripts/build-exam-audio.js).
      "shared/n5-exam-audio-data.js",
      "renderer/exam-controller.js",
      // The certification exam and the certificate.
      "shared/certification-eligibility.js",
      "shared/certificate-keys.js",
      "shared/qr-code.js",
      "shared/certificate.js",
      "renderer/certification-controller.js"
    ]);
  }
  return rendererControllers.get("exam");
}
// Notes: the editor (third-party, bundled in src/vendor) and Skoura's Notes
// scripts. They run in the Notes window too, so they never read Skoura's
// shared state: the host below is their only way back into Skoura. Links
// into Skoura (what can be linked, and opening one) are skoura-refs.js.
let notesHost = null;

// Grammar's old log (My log, before 0.3.0) moves into the notes once: each
// entry becomes a page in a "Grammar log" page (src/shared/notes-grammar-log.js).
// It runs at start-up, so it also runs after a restore brings back a log the
// notes don't have yet; Notes opens only once it is done. The old log is
// only read, never changed or deleted. If any part can't be saved, the
// pages already written are taken away again and it tries next start.
let grammarLogMove = null;

function moveGrammarLogIntoNotes() {
  if (!grammarLogMove) grammarLogMove = runGrammarLogMove().catch(() => false);
  return grammarLogMove;
}

async function runGrammarLogMove() {
  const store = window.desktop?.notes;
  if (!store || localStorage.getItem(GRAMMAR_LOG_KEY) === null) return true;
  await loadFeatureScripts(["shared/notes-model.js", "shared/notes-grammar-log.js"]);
  const entries = NotesGrammarLog.readLog(loadJson(GRAMMAR_LOG_KEY, null), grammarLog.normaliseEntry);
  if (!entries.length) return true;
  const loaded = await store.loadNotebook();
  // Notes saved by a newer Skoura stay as they are.
  if (!loaded?.ok || loaded.readOnly) return false;
  const notebook = NotesModel.normaliseNotebook(loaded.notebook, { withoutDocs: true }).notebook;
  const pending = NotesGrammarLog.pending(notebook, entries).length > 0;
  const moved = NotesGrammarLog.move(notebook, entries, {
    lessonFor: pending ? await grammarLogLessonFinder() : () => null,
    sourceLabel: (id) => grammarLog.sourceLabel(id),
    now: Date.now()
  });
  if (moved.notebook === notebook) return true;
  const written = [];
  try {
    for (const id of moved.added) {
      const saved = await store.savePage({ ...NotesModel.pageDetails(moved.notebook.pages[id]), doc: moved.docs[id] });
      if (!saved?.ok) throw new Error(saved?.error || "A page was not saved.");
      written.push(id);
    }
  } catch {
    await Promise.all(written.map((id) => store.deletePage(id).catch(() => null)));
    return false;
  }
  const saved = await store.saveNotebook(moved.notebook).catch(() => null);
  if (saved?.ok) return true;
  // Refused outright: the pages go again. (A save that broke on the way may
  // have landed, so its pages stay; each remembers its entry, so the next
  // start never copies one twice.)
  if (saved) await Promise.all(written.map((id) => store.deletePage(id).catch(() => null)));
  return false;
}

// The Skoura lesson that teaches a logged pattern, as a Skoura link, for an
// entry learned in a Skoura lesson.
async function grammarLogLessonFinder() {
  try {
    await loadFeatureScript("renderer/skoura-refs.js");
    // The catalogue first: it loads SkouraLinks too.
    const entries = await skouraLinkCatalogue();
    const find = SkouraLinks.finder(entries);
    const engine = window.GrammarLessonsEngine;
    const data = window.GrammarLessonsData;
    const unitIds = new Set(data.UNITS.map((unit) => unit.id));
    const lessons = engine.loadLessons(data.LESSONS, { warn: () => {}, knownUnit: (id) => unitIds.has(id), checked: data.CHECKED === true });
    return (entry) => {
      const point = grammarPointForPattern(entry.pattern);
      const lesson = point ? engine.lessonsForPoint(lessons, point.id)[0] : null;
      const found = lesson ? find({ type: "grammar-lesson", id: lesson.id }) : null;
      return found ? { type: "grammar-lesson", id: lesson.id, label: found.label } : null;
    };
  } catch {
    return () => null;
  }
}

async function ensureNotesFeature() {
  await moveGrammarLogIntoNotes();
  await loadFeatureScripts([
    "shared/notes-model.js",
    "shared/notes-grammar-log.js",
    "shared/notes-fill.js",
    "shared/picture-size.js",
    "shared/notes-search.js",
    "shared/skoura-links.js",
    "vendor/notes-editor.js",
    "vendor/notes-icons.js",
    "renderer/notes-host.js",
    "renderer/notes-editor.js",
    "renderer/notes-ui.js",
    "renderer/notes-tree.js",
    "renderer/notes-move.js",
    "renderer/notes-find.js",
    "renderer/notes-block-menu.js",
    "renderer/notes-journal.js",
    "renderer/notes-plan.js",
    "renderer/notes-area.js",
    "renderer/notes-controller.js"
  ]);
  if (!notesHost) {
    await loadFeatureScript("renderer/skoura-refs.js");
    notesHost = window.NotesHost.create({
      store: window.desktop.notes,
      openSkouraLink: (ref) => openSkouraRef(ref),
      linkCatalogue: () => skouraLinkCatalogue(),
      todayStudy: () => ({ date: localDateKey() }),
      // A running test turns the screen guard on (screen-guard.js), which
      // marks the page; Notes stays closed while it is on.
      lock: {
        isOn: () => Boolean(window.ScreenGuard?.active),
        onChange(listener) {
          let was = Boolean(window.ScreenGuard?.active);
          const watch = new MutationObserver(() => {
            const now = Boolean(window.ScreenGuard?.active);
            if (now !== was) listener((was = now));
          });
          watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
          return () => watch.disconnect();
        }
      }
    });
  }
  return notesHost;
}

async function ensureFeatureForView(view) {
  if (view === "notes") return ensureNotesFeature();
  if (view === "exam") return ensureExamFeature();
  if (view === "anki-stats") return ensureAnkiStatsFeature();
  if (view === "vocab") return ensureVocabFeature();
  if (view === "profile") {
    await ensureGrammarMilestoneFeature();
    await ensureVocabFeature();
    return Promise.all([ensureKanjiFeature(), readingShelf.prepareProgress()]);
  }
  if (view === "kanji") return ensureKanjiFeature();
  return null;
}

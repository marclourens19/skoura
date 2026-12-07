// Feature scripts are classic scripts because the existing renderer deliberately
// shares one lexical runtime. Loading them sequentially preserves that model
// while keeping vocabulary data and large Vocab/Anki controllers out of
// the Today and Kana startup path.
const featureScriptPromises = new Map();
let vocabRuntimeReady = false;

function loadFeatureScript(source) {
  if (featureScriptPromises.has(source)) return featureScriptPromises.get(source);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = source;
    script.dataset.lazyFeature = source;
    script.addEventListener("load", resolve, { once: true });
    script.addEventListener("error", () => reject(new Error(`Could not load ${source}`)), { once: true });
    document.body.append(script);
  });
  featureScriptPromises.set(source, promise);
  return promise;
}

async function loadFeatureScripts(sources) {
  for (const source of sources) await loadFeatureScript(source);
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
  if (!rendererControllers.has("vocab-drill")) {
    await loadFeatureScript("renderer/vocab-drill-controller.js");
  }
  await ensureAnkiHistoryReady();
  if (!rendererControllers.has("anki-repair")) {
    await loadFeatureScript("renderer/anki-repair-controller.js");
  }
  if (!rendererControllers.has("vocab-home")) {
    await loadFeatureScript("renderer/vocab-home-controller.js");
  }
  if (!rendererControllers.has("vocab-practice")) {
    await loadFeatureScript("renderer/vocab-practice-controller.js");
  }
  return rendererControllers.get("vocab-drill");
}

async function ensureKanjiFeature() {
  if (!window.VocabPresentation) await loadFeatureScript("shared/vocab-presentation.js");
  if (!window.N5VocabularyData) await loadFeatureScript("shared/n5-vocabulary-data.js");
  if (!window.AnswerMatching) await loadFeatureScript("shared/answer-matching.js");
  if (!window.KanjiFoundation) await loadFeatureScript("shared/kanji-foundation-data.js");
  if (!window.KanjiWordNotes) await loadFeatureScript("shared/kanji-word-notes-data.js");
  if (!window.KanjiExtra) await loadFeatureScript("shared/kanji-extra-data.js");
  if (!rendererControllers.has("kanji")) {
    await loadFeatureScript("renderer/kanji-controller.js");
  }
  if (!window.KanjiHome) await loadFeatureScript("renderer/kanji-home-controller.js");
  if (!window.KanjiPractice) await loadFeatureScript("renderer/kanji-practice-controller.js");
  return rendererControllers.get("kanji");
}

// Profile and the grammar lessons use the same course and paper manifests.
async function ensureGrammarMilestoneFeature() {
  await loadFeatureScripts([
    "shared/grammar-lessons-engine.js",
    "shared/grammar-lessons-data.js",
    "shared/grammar-exam-engine.js",
    "shared/grammar-exam-data.js",
    "shared/grammar-milestone-progress.js"
  ]);
}

// Furigana in the lesson screens reuses the Vocab presentation helper.
async function ensureGrammarLessonsFeature() {
  if (!window.VocabPresentation) await loadFeatureScript("shared/vocab-presentation.js");
  await ensureGrammarMilestoneFeature();
  await loadFeatureScripts([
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
async function ensureFeatureForView(view) {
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

// Writes today's row of the daily progress snapshot (src/shared/study-snapshot.js):
// where every section stands, per JLPT level, so Profile can later show how
// those figures changed over days, weeks and months. It also brings the weekly
// roll-up of practice sessions up to date (src/shared/study-rollup.js).
// persistence.js runs the
// writer a few seconds after study data is saved, at start-up, and when the
// window closes.
//
// Vocab and Anki load lazily. A section whose data has not loaded is left out
// of the write and keeps whatever today's row already holds for it; it is
// measured the next time its data is loaded and something is saved.

function studySnapshotKana() {
  const summary = kanaMastery.summarise(ALL_KANA, progress, kanaKey);
  const stats = ALL_KANA.map((kana) => progress[kanaKey(kana)]).filter(Boolean);
  return StudySnapshot.kanaFigures(summary, stats);
}

// Vocab is the Skoura N5 deck. Its scheduler (vocab-srs.js) loads at
// start-up; the card list loads with Vocab, so until then Vocab is left out
// of the write and keeps today's last figures.
function savedVocabDeck() {
  return window.VocabSrs ? readRecord(VOCAB_SRS_KEY, VocabSrs.normalise) : null;
}

// The deck's answers as one session per day (vocab-srs.js daySessions).
// The deck's milestone facts and dates (vocab-srs.js milestoneFacts), once
// its cards have loaded.
//
// Both read every answer ever given, so each is worked out once per state of
// the deck: the kept record (readRecord) only changes by a rating, which adds
// an answer to its log, or by being read again after another write.
let vocabDeckWorked = { store: null, answers: -1 };
function vocabDeckWork(store) {
  if (vocabDeckWorked.store !== store || vocabDeckWorked.answers !== store.log.length) {
    vocabDeckWorked = { store, answers: store.log.length };
  }
  return vocabDeckWorked;
}

function vocabDeckMilestoneFacts() {
  const cards = window.VocabDeckCards?.CARDS;
  const store = savedVocabDeck();
  if (!store || !cards?.length) return null;
  const worked = vocabDeckWork(store);
  worked.facts ??= VocabSrs.milestoneFacts(store, cards.map((card) => card.wordId));
  return worked.facts;
}

function vocabDeckSessions() {
  const store = savedVocabDeck();
  if (!store) return [];
  const level = JlptLevel.sectionLevel("vocab");
  const worked = vocabDeckWork(store);
  if (worked.sessionsLevel !== level) {
    worked.sessions = VocabSrs.daySessions(store, level);
    worked.sessionsLevel = level;
  }
  return worked.sessions;
}

function studySnapshotVocab() {
  const cards = window.VocabDeckCards?.CARDS;
  if (!window.VocabSrs || !cards?.length) return null;
  return {
    ...VocabSrs.figures(savedVocabDeck(), cards.map((card) => card.wordId)),
    ...StudySnapshot.quizFigures(loadJson(VOCAB_QUIZZES_KEY, null))
  };
}

function studySnapshotKanji() {
  const srs = savedKanjiSrs();
  const ids = KanjiSrs.LEVELS.flat().map(KanjiSrs.kanjiItemId);
  const stages = Object.fromEntries(ids.map((id) => [id, srs.items[id]?.stage || 0]));
  return StudySnapshot.kanjiFigures(stages, ids, { knownStage: KanjiSrs.KNOWN_STAGE, levelReached: srs.levelReached });
}

function studySnapshotGrammar() {
  const counts = grammarPracticeEngine.masteryCounts(grammarPracticeData.progress);
  return { total: window.N5GrammarData.POINTS.length, ...counts };
}

// Anki's analysis loads from the main process; until it has, there is nothing
// to measure.
function studySnapshotAnki() {
  if (ankiPerformanceCache.version < 0) return null;
  const lifetime = lifetimeAnkiPerformance();
  return {
    totalSessions: Math.max(ankiStats.sessions.length, Number(ankiStats.totalSessions) || 0),
    reviewedCards: lifetime.trackedCards.length,
    firstPassRate: lifetime.firstPassRate ?? 0,
    weakCards: lifetime.rankedCards.filter((card) => card.classification !== "recovered").length,
    recovered: lifetime.rankedCards.filter((card) => card.verifiedRecovered).length
  };
}

function studySnapshotToday(dateKey) {
  const tasks = accountability.tasks.filter((task) => taskOccursOn(task, dateKey));
  const done = tasks.filter((task) => taskIsDone(task, dateKey));
  return {
    planned: tasks.length,
    done: done.length,
    plannedMinutes: tasks.reduce((total, task) => total + taskEngine.estimatedTaskMinutes(task), 0),
    minutes: done.reduce((total, task) => (
      total + (Number(accountability.completionDetails[completionKey(task.id, dateKey)]?.minutes) || 0)
    ), 0)
  };
}

// Each section is measured on its own, so one that fails to read never stops
// the others being saved.
function measureStudySnapshot(dateKey) {
  const attempt = (measure) => {
    try { return measure() || null; } catch { return null; }
  };
  const levelled = {
    kana: attempt(studySnapshotKana),
    vocab: attempt(studySnapshotVocab),
    kanji: attempt(studySnapshotKanji),
    grammar: attempt(studySnapshotGrammar)
  };
  const levels = {};
  Object.entries(levelled).forEach(([section, figures]) => {
    if (!figures) return;
    const level = JlptLevel.sectionLevel(section);
    levels[level] = { ...(levels[level] || {}), [section]: figures };
  });
  const account = {};
  const anki = attempt(studySnapshotAnki);
  const today = attempt(() => studySnapshotToday(dateKey));
  if (anki) account.anki = anki;
  if (today) account.today = today;
  return { levels, account };
}

function writeStudySnapshot() {
  const dateKey = localDateKey();
  const next = StudySnapshot.record(readRecord(STUDY_SNAPSHOT_KEY, StudySnapshot.normalise), {
    dateKey,
    now: Date.now(),
    measured: measureStudySnapshot(dateKey)
  });
  writeRecord(STUDY_SNAPSHOT_KEY, next);
}

// The weekly roll-up (study-rollup.js) is worked out again from every
// section's saved sessions. The saved records are read, not the in-memory
// ones, so Vocab and Kanji count even before their sections have opened.
// Every save of a session list reaches here before its next save can trim
// it, so each session is counted while it is still held.
function studyRollupSessions() {
  const vocab = loadJson(VOCAB_PRACTICE_KEY, null);
  const kanji = readRecord(KANJI_PRACTICE_KEY);
  return {
    kana: kanaHistory.sessions,
    // Vocab Practice rounds, and the deck's study as one session a day.
    vocab: [...(Array.isArray(vocab?.foundation?.sessions) ? vocab.foundation.sessions : []), ...vocabDeckSessions()],
    kanji: Array.isArray(kanji?.sessions) ? kanji.sessions : [],
    grammar: grammarPracticeData.sessions
  };
}

function writeStudyRollup() {
  let next = loadJson(STUDY_ROLLUP_KEY, null);
  Object.entries(studyRollupSessions()).forEach(([section, sessions]) => {
    next = StudyRollup.rebuild(next, { section, sessions });
  });
  saveJson(STUDY_ROLLUP_KEY, next);
}

function saveN5JourneySessions(sessionsBySection) {
  if (studySnapshotsHeld || persistenceSuspended) return false;
  const { record, changed } = N5Journey.record(loadJson(N5_JOURNEY_KEY, null), sessionsBySection);
  return changed && saveJson(N5_JOURNEY_KEY, record);
}

function recordN5StudySession(section, endedAt, answers) {
  const level = JlptLevel.sectionLevel(section);
  if (studySnapshotsHeld || persistenceSuspended || level !== "N5"
    || !Number.isFinite(endedAt) || endedAt <= 0 || answers <= 0) return;
  const session = {
    level,
    completedOn: localDateKey(new Date(endedAt)),
    answers
  };
  const { record, changed } = N5Journey.recordCompletion(loadJson(N5_JOURNEY_KEY, null), section, session);
  if (changed && saveJson(N5_JOURNEY_KEY, record)) scheduleStudySnapshot();
}

// Recover recent completed rounds from the source histories. Older lesson
// quizzes were only stored on completion. The Kanji course log can prove
// completed lesson batches, while its per-item review counts cannot.
function writeN5Journey() {
  const sessions = studyRollupSessions();
  // Old foundation rounds were saved only by the explicit End button.
  sessions.vocab = sessions.vocab.map((session) =>
    typeof session?.id === "string" && session.id.startsWith("foundation-") ? { ...session, completed: true } : session);
  sessions.grammar = sessions.grammar.map((session) => (
    session?.mode === "lesson" && session.cancelled === false && (session.lessonId || session.unitId)
      ? { ...session, completed: true } : session
  ));
  const srs = savedKanjiSrs();
  const level = JlptLevel.sectionLevel("kanji");
  for (const [dateKey, day] of Object.entries(srs.log)) {
    if (day.lessons > 0) sessions.kanji.push({ level, completedOn: dateKey, answers: day.lessons });
  }
  saveN5JourneySessions(sessions);
}

// ---- When milestones were earned (milestone-ledger.js) -------------------------

// The dates the app already keeps, for dating milestones earned before the
// record existed. Only worked out the first time a group is checked.
function milestoneEstimateInputs(facts) {
  const savedKanji = readRecord(KANJI_PRACTICE_KEY);
  const srs = savedKanjiSrs(savedKanji);
  const kanjiIds = KanjiSrs.LEVELS.flat().map(KanjiSrs.kanjiItemId);
  const vocabSessions = loadJson(VOCAB_PRACTICE_KEY, null)?.foundation?.sessions || [];
  const sessionLists = [kanaHistory.sessions, vocabSessions, vocabDeckSessions(), savedKanji?.sessions || [], grammarPracticeData.sessions, ankiStats.sessions];
  const evidence = window.ProfileInsights.collectEvidence({
    practices: [
      ...sessionLists.map((sessions, index) => ({ name: `practice-${index}`, sessions })),
      { name: "kanji-days", sessions: KanjiSrs.studyDays(srs) }
    ],
    completions: accountability.completions,
    completionDetails: accountability.completionDetails
  });
  const ended = (session) => Number(session?.endedAt) || Number(session?.at) || Number(session?.startedAt) || 0;
  return {
    studyDates: evidence.map((row) => row.dateKey),
    sessionTimes: sessionLists.flat().map(ended),
    kanjiKnownAt: kanjiIds.map((id) => srs.items[id]?.knownAt || 0),
    kanjiTotal: kanjiIds.length,
    kanjiReviewCompletedAt: srs.firstReviewCompletedAt,
    grammar: facts.grammar,
    journey: facts.journey,
    vocabDeck: facts.vocab,
    ankiDates: ankiStats.sessions.map((session) => localDateKey(new Date(Number(session.startedAt) || 0)))
  };
}

function writeMilestonesEarned() {
  const saved = loadJson(MILESTONES_EARNED_KEY, null);
  const facts = gatherAchievementFacts();
  const availableRules = achievements.evaluateAchievements(facts).filter((item) => item.target > 0);
  const { record, added } = MilestoneLedger.record(saved, availableRules, {
    now: Date.now(),
    available: achievementGroupsReady(),
    estimate: () => MilestoneLedger.estimates(milestoneEstimateInputs(facts))
  });
  if (JSON.stringify(record) !== JSON.stringify(saved)) {
    saveJson(MILESTONES_EARNED_KEY, record);
  }
  // A milestone earned while studying gets a short note. One found already
  // met in saved history (dated afterwards) is not announced.
  const fresh = added.filter((id) => record.earned[id]?.basis === "recorded")
    .map((id) => availableRules.find((item) => item.id === id)?.title).filter(Boolean);
  if (fresh.length && typeof showMilestoneEarned === "function") showMilestoneEarned(fresh);
}

// Each part is written on its own, so one that fails never stops the others.
function writeStudyHistory() {
  [writeStudySnapshot, writeStudyRollup, writeN5Journey, writeMilestoneEvidence, writeMilestonesEarned].forEach((write) => {
    try { write(); } catch { /* the other records are still written */ }
  });
}

registerStudySnapshotWriter(writeStudyHistory);
// The first row of the day is written soon after start-up, so a day with no
// study still records where things stood.
scheduleStudySnapshot();
window.addEventListener("pagehide", flushStudySnapshot);

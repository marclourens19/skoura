function updateMilestoneEvidence(update) {
  if (persistenceSuspended || studySnapshotsHeld) return false;
  const record = MilestoneEvidence.normalise(loadJson(MILESTONE_EVIDENCE_KEY, null));
  return update(record) && saveJson(MILESTONE_EVIDENCE_KEY, record);
}

function observeRecoveryClassification(record, section, id, stats, at, estimated) {
  if (section === "kana") {
    const state = kanaMastery.classify(stats).id;
    return MilestoneEvidence.observeRecovery(record, section, id, {
      flagged: state === "focus", recovered: state === "mastered", at, estimated
    });
  }
  return MilestoneEvidence.observeRecovery(record, section, id, {
    flagged: grammarPracticeEngine.isWeak(stats), recovered: grammarPracticeEngine.masteryState(stats) === "secure", at, estimated
  });
}

function recordMilestoneClassification(section, id, stats) {
  if (section === "kana" && !["focus", "mastered"].includes(kanaMastery.classify(stats).id)) return;
  if (section === "grammar" && (!n5Grammar.pointById(id)
    || (!grammarPracticeEngine.isWeak(stats) && grammarPracticeEngine.masteryState(stats) !== "secure"))) return;
  updateMilestoneEvidence((record) => observeRecoveryClassification(record, section, id, stats, Date.now(), false));
}

function recordMilestoneVocabAnswer(id, at, correct, firstPass, previous, next) {
  if (!vocabFoundations.wordById(id)) return;
  updateMilestoneEvidence((record) => MilestoneEvidence.observeWord(record, {
    id, at, correct, firstPass,
    previousPracticeAt: previous?.lastSeenAt,
    beforeStrong: vocabFoundations.isStrong(previous),
    afterStrong: vocabFoundations.isStrong(next)
  }));
}

function seedMilestoneVocabBaseline(record, at) {
  if (!vocabRuntimeReady) return false;
  const ids = Object.entries(vocabData.foundation.words)
    .filter(([id, stats]) => vocabFoundations.wordById(id) && vocabFoundations.isStrong(stats))
    .map(([id]) => id);
  return MilestoneEvidence.seedStrongWords(record, ids, at);
}

// Reconcile an interrupted save against the saved progress, never old answer
// logs. A recovered classification found this way gives a date bound only.
function writeMilestoneEvidence() {
  updateMilestoneEvidence((record) => {
    const at = Date.now();
    let changed = seedMilestoneVocabBaseline(record, at);
    const kana = loadJson(PROGRESS_KEY, {});
    for (const entry of ALL_KANA) {
      const id = kanaKey(entry);
      if (kana[id] && observeRecoveryClassification(record, "kana", id, kana[id], at, true)) changed = true;
    }
    const grammar = loadJson(GRAMMAR_PRACTICE_KEY, null)?.progress || {};
    for (const { id } of n5Grammar.POINTS) {
      if (grammar[id] && observeRecoveryClassification(record, "grammar", id, grammar[id], at, true)) changed = true;
    }
    return changed;
  });
}

function savedMilestoneRecovery() {
  const pending = window.KanjiHome?.pendingReviewEvidence();
  return MilestoneEvidence.measure(loadJson(MILESTONE_EVIDENCE_KEY, null), {
    kanji: KanjiSrs.lapseEvidence(savedKanjiSrs(), pending),
    activity: N5Journey.normalise(loadJson(N5_JOURNEY_KEY, null)).activity
  });
}

// Profile controller: the milestone facts and the page's lifecycle. The stat
// cards are drawn in profile-progress.js.

// ---- Milestones: real, permanent capability markers ------------------------
// Profile presents released milestones and preserves previously earned awards
// in its history (milestone-ledger.js, via study-snapshot-recorder.js).

// The milestone groups whose data has loaded. Vocab, Kanji, Reading and
// Anki's analysis load lazily; until they have, their milestones cannot be
// judged (milestone-ledger.js only checks groups named here).
function achievementGroupsReady() {
  const groups = ["consistency", "kana", "grammar", "journey"];
  // Vocab is the Skoura N5 deck: its scheduler loads at start-up, its cards with Vocab.
  if (window.VocabSrs && window.VocabDeckCards?.CARDS?.length) groups.push("vocab");
  if (window.KanjiFoundation?.ENTRIES) groups.push("kanji");
  if (readingShelf.progressSummary()) groups.push("reading");
  if (ankiPerformanceCache.version >= 0 && ankiEnabled()) groups.push("anki");
  return groups;
}

// Gathers every real fact the milestone catalog scores against. Nothing here is
// a synthetic score: each number is a direct count of a genuine capability.
// A group whose data has not loaded scores zero against a zero target, so none
// of its milestones count as earned.
//
// Opening Profile asks twice in a row (to save milestones earned, then to
// draw them); withAchievementFacts gathers them once for both.
let achievementFactsNow = null;
function gatherAchievementFacts() {
  return achievementFactsNow || measureAchievementFacts();
}

function withAchievementFacts(work) {
  if (achievementFactsNow) return work();
  achievementFactsNow = measureAchievementFacts();
  try {
    return work();
  } finally {
    achievementFactsNow = null;
  }
}

function measureAchievementFacts() {
  const ready = new Set(achievementGroupsReady());
  const savedKanji = readRecord(KANJI_PRACTICE_KEY);
  const kanjiSrs = savedKanjiSrs(savedKanji);
  const kanjiCourse = ready.has("kanji") ? KanjiSrs.courseFor(window.KanjiFoundation.ENTRIES) : null;


  const lifetime = lifetimeAnkiPerformance();
  const weakCards = lifetime.rankedCards.filter((card) => card.classification !== "recovered").length;
  const verifiedRecovered = lifetime.rankedCards.filter((card) => card.verifiedRecovered).length;
  const ankiDays = [...new Set(ankiStats.sessions
    .map((session) => localDateKey(new Date(Number(session.startedAt) || 0))))];
  const practices = [
    { name: "Kana Practice", sessions: kanaHistory.sessions },
    // Read from the saved record until Vocab has loaded, so study days count it.
    { name: "Vocabulary Practice", sessions: vocabRuntimeReady && vocabData?.foundation
      ? vocabData.foundation.sessions
      : loadJson(VOCAB_PRACTICE_KEY, null)?.foundation?.sessions || [] },
    { name: "Vocab Deck", sessions: vocabDeckSessions() },
    { name: "Kanji Practice", sessions: savedKanji?.sessions || [] },
    { name: "Grammar Lessons", sessions: grammarPracticeData.sessions },
    { name: "Anki Review", sessions: ankiStats.sessions },
    { name: "Kanji Lessons and Reviews", sessions: KanjiSrs.studyDays(kanjiSrs) }
  ];
  const consistencyEvidence = profileInsights.collectEvidence({
    practices,
    completions: accountability.completions,
    completionDetails: accountability.completionDetails
  });
  // Skoura's own practices: Kana, Vocab Practice, the Vocab deck, Kanji Practice and Grammar.
  const localSessionCount = practices.slice(0, 5)
    .reduce((total, practice) => total + practice.sessions.length, 0);
  const totalSessions = localSessionCount + Math.max(
    ankiStats.sessions.length,
    Number(ankiStats.totalSessions) || 0
  );
  const consistency = profileInsights.consistencySummary(consistencyEvidence, localDateKey(), totalSessions);
  const grammarMastery = grammarPracticeEngine.masteryCounts(grammarPracticeData.progress);

  return {
    consistency: {
      studyDays: consistency.studyDays,
      streakDays: consistency.streakDays,
      totalSessions: consistency.totalSessions
    },
    kanaProgress: progress,
    reading: readingShelf.progressSummary(),
    journey: N5Journey.measure(loadJson(N5_JOURNEY_KEY, null), localDateKey()),
    recovery: savedMilestoneRecovery(),
    vocab: vocabDeckMilestoneFacts(),
    kanji: kanjiCourse ? KanjiSrs.milestoneProgress(kanjiCourse, kanjiSrs) : null,
    grammar: {
      secure: grammarMastery.secure,
      total: n5Grammar.POINTS.length,
      ...window.GrammarMilestoneProgress?.measure({
        lessonProgress: loadJson(GRAMMAR_LESSONS_KEY, null),
        examProgress: loadJson(GRAMMAR_EXAMS_KEY, null)
      })
    },
    anki: {
      hasData: ready.has("anki") && ankiStats.sessions.length > 0,
      weakCards,
      verifiedRecovered,
      streakDays: achievements.currentStreak(ankiDays, localDateKey())
    }
  };
}

// Profile is one page of stat cards (profile-progress.js), redrawn each
// time it opens.
// The calendar's days: a click picks one, the arrow keys move between them.
elements.profileStats.addEventListener("click", (event) => {
  const day = event.target.closest("#profileHeatmap [data-profile-date]");
  if (day) selectProfileDate(day.dataset.profileDate);
});
elements.profileStats.addEventListener("keydown", handleProfileHeatmapKeydown);
// A resized window or new text size redraws the calendar with as many
// weeks as now fit.
window.addEventListener("resize", () => {
  if (!elements.profileView.hidden && profileHeatmapNeedsRedraw()) redrawProfileCard("profileCalendarCard");
});

registerRendererController("profile", {
  elements: ownRendererElements({ prefixes: ["profile"] }),
  render: () => renderProfileStats(),
  activate: () => renderProfileStats(),
  deactivate: () => {}
});

function selectProfileTab(mode) {
  if (!["overview", "statistics"].includes(mode)) return;
  profileMilestonesOpen = false;
  profileViewMode = mode;
  renderProfileStats();
  elements.profileScroll.scrollTop = 0;
}

elements.profileView.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-profile-tab]");
  if (tab) selectProfileTab(tab.dataset.profileTab);
});

elements.profileMilestonesBack.addEventListener("click", closeProfileMilestones);

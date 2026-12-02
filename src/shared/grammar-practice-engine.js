// Grammar mastery: the evidence each N5 point gathers from lesson answers,
// and the states and weak points built from it (Profile, milestones, the
// review card). The old practice-challenge bank (n5-grammar-practice-data.js)
// was retired on 28 Nov 2026; saved data keeps its shape, settings included.
(function exposeGrammarPracticeEngine(root, factory) {
  const grammar = typeof module === "object" && module.exports
    ? require("./n5-grammar-data.js")
    : root.N5GrammarData;
  const api = factory(grammar);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GrammarPracticeEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGrammarPracticeEngine(grammar) {
  "use strict";

  if (!grammar?.POINTS?.length) {
    throw new Error("Grammar practice dependencies did not load.");
  }

  const MODES = Object.freeze([
    { id: "mixed", label: "Mixed", description: "A balanced round across every question style." },
    { id: "form", label: "Grammar choice", description: "Interpret and select the right grammar form." },
    { id: "particle", label: "Particles", description: "Choose particles from real sentence context." },
    { id: "order", label: "Build sentences", description: "Construct Japanese from movable phrase blocks." },
    { id: "dialogue", label: "Dialogues", description: "Choose the response that fits what was actually said." },
    { id: "passage", label: "Reading flow", description: "Decide what makes a short passage coherent." }
  ]);
  const VALID_MODES = new Set(MODES.map((mode) => mode.id));
  const VALID_SIZES = new Set([5, 10, 15, 20, 0]);
  const DEFAULT_SETTINGS = Object.freeze({
    mode: "mixed",
    setSize: 10,
    selectedCategories: Object.freeze(["foundations", "particles", "verbs", "description"]),
    autoAdvance: true,
    repairOnly: false,
    hasChosenSet: false
  });

  const CATEGORY_IDS = new Set(grammar.CATEGORIES.map((category) => category.id));

  function normaliseSettings(value) {
    const source = value && typeof value === "object" ? value : {};
    const selected = Array.isArray(source.selectedCategories)
      ? [...new Set(source.selectedCategories.map(String).filter((id) => CATEGORY_IDS.has(id)))]
      : [...DEFAULT_SETTINGS.selectedCategories];
    return {
      mode: VALID_MODES.has(source.mode) ? source.mode : DEFAULT_SETTINGS.mode,
      setSize: VALID_SIZES.has(Number(source.setSize)) ? Number(source.setSize) : DEFAULT_SETTINGS.setSize,
      selectedCategories: selected.length ? selected : [...DEFAULT_SETTINGS.selectedCategories],
      autoAdvance: source.autoAdvance !== false,
      repairOnly: Boolean(source.repairOnly),
      hasChosenSet: Boolean(source.hasChosenSet)
    };
  }

  // Evidence is kept per question style. "lesson" holds answers given in
  // the short grammar lessons, which feed the same point-level mastery.
  const EVIDENCE_MODES = Object.freeze(["form", "particle", "order", "dialogue", "passage", "recognition", "lesson"]);

  function emptyModeStats() {
    return { shown: 0, correct: 0, incorrect: 0, firstPassCorrect: 0, totalResponseMs: 0 };
  }

  function normaliseStats(value) {
    const source = value && typeof value === "object" ? value : {};
    const modes = {};
    EVIDENCE_MODES.forEach((mode) => {
      const row = source.modes?.[mode] || {};
      modes[mode] = {
        shown: Math.max(0, Number(row.shown) || 0),
        correct: Math.max(0, Number(row.correct) || 0),
        incorrect: Math.max(0, Number(row.incorrect) || 0),
        firstPassCorrect: Math.max(0, Number(row.firstPassCorrect) || 0),
        totalResponseMs: Math.max(0, Number(row.totalResponseMs) || 0)
      };
    });
    return {
      shown: Math.max(0, Number(source.shown) || 0),
      correct: Math.max(0, Number(source.correct) || 0),
      incorrect: Math.max(0, Number(source.incorrect) || 0),
      firstPassCorrect: Math.max(0, Number(source.firstPassCorrect) || 0),
      totalResponseMs: Math.max(0, Number(source.totalResponseMs) || 0),
      firstSeenAt: Math.max(0, Number(source.firstSeenAt) || 0),
      lastSeenAt: Math.max(0, Number(source.lastSeenAt) || 0),
      lastMissedAt: Math.max(0, Number(source.lastMissedAt) || 0),
      lastCorrectAt: Math.max(0, Number(source.lastCorrectAt) || 0),
      // A mistake made in a grammar lesson stays due for repair until the
      // point is answered correctly again, in a lesson or in practice.
      lessonRepairDue: Boolean(source.lessonRepairDue),
      // The run (a quiz, test, practice or exam) the repair began in: a right
      // answer later in that same run doesn't clear it.
      repairRun: String(source.repairRun || ""),
      correctDays: [...new Set((Array.isArray(source.correctDays) ? source.correctDays : [])
        .map(String).filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)))].slice(-60),
      confusions: source.confusions && typeof source.confusions === "object" && !Array.isArray(source.confusions)
        ? Object.fromEntries(Object.entries(source.confusions)
          .filter(([id]) => grammar.pointById(id))
          .map(([id, count]) => [id, Math.max(0, Number(count) || 0)]))
        : {},
      modes
    };
  }

  function normaliseData(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const progress = {};
    Object.entries(source.progress || {}).forEach(([pointId, stats]) => {
      if (grammar.pointById(pointId)) progress[pointId] = normaliseStats(stats);
    });
    const sessions = (Array.isArray(source.sessions) ? source.sessions : [])
      .filter((session) => session && typeof session === "object" && Number.isFinite(Number(session.startedAt)))
      .sort((left, right) => Number(right.startedAt) - Number(left.startedAt))
      .slice(0, 200);
    return { settings: normaliseSettings(source.settings), progress, sessions, active: source.active || null };
  }

  function masteryState(value) {
    const stats = normaliseStats(value);
    const attempts = stats.correct + stats.incorrect;
    if (!attempts) return "new";
    const firstPassAccuracy = stats.shown ? stats.firstPassCorrect / stats.shown : 0;
    const accuracy = attempts ? stats.correct / attempts : 0;
    if (stats.correctDays.length >= 2 && stats.shown >= 6 && stats.firstPassCorrect >= 5 && firstPassAccuracy >= 0.8 && accuracy >= 0.8) return "secure";
    if (stats.shown >= 3 && firstPassAccuracy >= 0.6) return "developing";
    return "learning";
  }

  function weaknessScore(value) {
    const stats = normaliseStats(value);
    if (!stats.shown) return 0;
    const firstPassError = 1 - stats.firstPassCorrect / stats.shown;
    const accuracy = stats.correct + stats.incorrect
      ? stats.correct / (stats.correct + stats.incorrect)
      : 0;
    const averageMs = stats.shown ? stats.totalResponseMs / stats.shown : 0;
    return firstPassError * 70 + (1 - accuracy) * 30 + Math.min(20, averageMs / 500);
  }

  // A point is weak while a lesson mistake is unrepaired, or while its latest
  // first-try answer was a miss and its record is shaky. One right first try
  // clears it, as the review card promises.
  function isWeak(value) {
    const stats = normaliseStats(value);
    if (stats.lessonRepairDue) return true;
    const latestWasMiss = stats.lastMissedAt > stats.lastCorrectAt;
    return latestWasMiss && stats.shown >= 2 && (stats.firstPassCorrect / stats.shown < 0.75 || stats.incorrect >= 2);
  }

  function recordAnswer(statsValue, mode, { correct, firstPass, responseMs, dateKey, confusedPointId = "", runId = "" }) {
    const stats = normaliseStats(statsValue);
    const modeId = stats.modes[mode] ? mode : "form";
    const modeStats = stats.modes[modeId] || emptyModeStats();
    const now = Date.now();
    stats.shown += firstPass ? 1 : 0;
    stats.correct += correct ? 1 : 0;
    stats.incorrect += correct ? 0 : 1;
    stats.firstPassCorrect += correct && firstPass ? 1 : 0;
    stats.totalResponseMs += firstPass ? Math.max(0, Number(responseMs) || 0) : 0;
    stats.firstSeenAt ||= now;
    stats.lastSeenAt = now;
    if (!correct) stats.lastMissedAt = now;
    if (correct && firstPass) stats.lastCorrectAt = now;
    // Only a right first answer, in another run than the miss, repairs it.
    if (correct && firstPass && (!runId || stats.repairRun !== String(runId))) {
      stats.lessonRepairDue = false;
      stats.repairRun = "";
    } else if (!correct && modeId === "lesson") {
      stats.lessonRepairDue = true;
      stats.repairRun = String(runId || "");
    }
    modeStats.shown += firstPass ? 1 : 0;
    modeStats.correct += correct ? 1 : 0;
    modeStats.incorrect += correct ? 0 : 1;
    modeStats.firstPassCorrect += correct && firstPass ? 1 : 0;
    modeStats.totalResponseMs += firstPass ? Math.max(0, Number(responseMs) || 0) : 0;
    if (correct && firstPass && /^\d{4}-\d{2}-\d{2}$/.test(String(dateKey)) && !stats.correctDays.includes(dateKey)) {
      stats.correctDays.push(dateKey);
      stats.correctDays = stats.correctDays.slice(-60);
    }
    if (!correct && grammar.pointById(confusedPointId)) {
      stats.confusions[confusedPointId] = (stats.confusions[confusedPointId] || 0) + 1;
    }
    return stats;
  }

  function masteryCounts(progress = {}) {
    const result = { new: 0, learning: 0, developing: 0, secure: 0 };
    grammar.POINTS.forEach((point) => { result[masteryState(progress[point.id])] += 1; });
    return result;
  }

  return Object.freeze({
    MODES,
    DEFAULT_SETTINGS,
    normaliseSettings,
    normaliseStats,
    normaliseData,
    recordAnswer,
    masteryState,
    masteryCounts,
    weaknessScore,
    isWeak
  });
});

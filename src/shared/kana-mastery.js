(function kanaMasteryModule(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.KanaMastery = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function buildKanaMastery() {
  "use strict";

  const STATES = Object.freeze({
    unseen: Object.freeze({ id: "unseen", label: "Not practiced", priority: 3 }),
    building: Object.freeze({ id: "building", label: "Building evidence", priority: 2 }),
    developing: Object.freeze({ id: "developing", label: "Developing", priority: 1 }),
    focus: Object.freeze({ id: "focus", label: "Needs focus", priority: 0 }),
    mastered: Object.freeze({ id: "mastered", label: "Mastered", priority: 4 })
  });

  // Mastery takes consistent effort, not a lucky streak: enough answers, a
  // high hit rate overall and recently, quick recall, and correct answers on
  // several different days spread over at least a week.
  const MASTERY = Object.freeze({
    attempts: 20,
    accuracy: 0.9,
    recentSize: 10,
    recentCorrect: 9,
    days: 4,
    spanDays: 7,
    averageMs: 2000
  });
  const KEPT_DAYS = 12;

  const isDateKey = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const dayNumber = (dateKey) => {
    const [year, month, day] = dateKey.split("-").map(Number);
    return Math.round(Date.UTC(year, month - 1, day) / 86400000);
  };

  // The last answers, newest last, as "1" (right) and "0" (wrong).
  function recentResults(stats) {
    return typeof stats?.recent === "string" ? stats.recent.replace(/[^01]/g, "").slice(-MASTERY.recentSize) : "";
  }

  // The different days with a correct answer, oldest first.
  function correctDays(stats) {
    const days = Array.isArray(stats?.correctDays) ? stats.correctDays.filter(isDateKey) : [];
    return [...new Set(days)].sort();
  }

  // Records one answer. Returns a new stats object; older saved stats without
  // recent or correctDays simply start collecting them.
  function recordResult(stats, isCorrect, dateKey, responseMs = 0) {
    const previous = stats && typeof stats === "object" ? stats : {};
    const next = {
      ...previous,
      attempts: (Number(previous.attempts) || 0) + 1,
      correct: (Number(previous.correct) || 0) + (isCorrect ? 1 : 0),
      totalResponseMs: (Number(previous.totalResponseMs) || 0) + Math.max(0, Number(responseMs) || 0),
      recent: (recentResults(previous) + (isCorrect ? "1" : "0")).slice(-MASTERY.recentSize)
    };
    const days = correctDays(previous);
    if (isCorrect && isDateKey(dateKey) && !days.includes(dateKey)) days.push(dateKey);
    next.correctDays = days.sort().slice(-KEPT_DAYS);
    return next;
  }

  function metrics(stats) {
    const attempts = Math.max(0, Number(stats?.attempts) || 0);
    const correct = Math.min(attempts, Math.max(0, Number(stats?.correct) || 0));
    const totalResponseMs = Math.max(0, Number(stats?.totalResponseMs) || 0);
    const confusionCount = Object.values(stats?.confusions || {})
      .reduce((total, count) => total + Math.max(0, Number(count) || 0), 0);
    const recent = recentResults(stats);
    const days = correctDays(stats);
    return Object.freeze({
      attempts,
      correct,
      recentCorrect: [...recent].filter((result) => result === "1").length,
      recentCount: recent.length,
      practiceDays: days.length,
      spanDays: days.length > 1 ? dayNumber(days.at(-1)) - dayNumber(days[0]) : 0,
      misses: attempts - correct,
      accuracy: attempts ? correct / attempts : null,
      averageMs: attempts ? totalResponseMs / attempts : null,
      confusionCount
    });
  }

  function classify(stats) {
    const evidence = metrics(stats);
    if (!evidence.attempts) return STATES.unseen;
    if (evidence.attempts < 5) return STATES.building;
    if (meetsMastery(evidence)) return STATES.mastered;
    if (evidence.accuracy < 0.8 || evidence.averageMs > 4000 || evidence.confusionCount >= 2) {
      return STATES.focus;
    }
    return STATES.developing;
  }

  function meetsMastery(evidence) {
    return evidence.attempts >= MASTERY.attempts
      && evidence.accuracy >= MASTERY.accuracy
      && evidence.recentCount >= MASTERY.recentSize
      && evidence.recentCorrect >= MASTERY.recentCorrect
      && evidence.practiceDays >= MASTERY.days
      && evidence.spanDays >= MASTERY.spanDays
      && evidence.averageMs < MASTERY.averageMs;
  }

  function isMastered(stats) {
    return classify(stats).id === "mastered";
  }

  function summarise(kanaList, progress, keyForKana) {
    const counts = Object.fromEntries(Object.keys(STATES).map((id) => [id, 0]));
    kanaList.forEach((kana) => {
      counts[classify(progress?.[keyForKana(kana)]).id] += 1;
    });
    return Object.freeze({ total: kanaList.length, ...counts });
  }

  function focusScore(stats) {
    const evidence = metrics(stats);
    if (!evidence.attempts) return 0;
    const errorPressure = (1 - evidence.accuracy) * 100;
    const speedPressure = Math.min(evidence.averageMs / 1000, 12) * 5;
    return errorPressure + speedPressure + (evidence.confusionCount * 10);
  }

  function focusedKana(kanaList, progress, keyForKana, limit = 15) {
    const safeLimit = Math.max(1, Math.floor(Number(limit) || 15));
    return kanaList
      .map((kana, index) => {
        const stats = progress?.[keyForKana(kana)];
        const state = classify(stats);
        const evidence = metrics(stats);
        return { kana, index, state, evidence, score: focusScore(stats) };
      })
      .sort((left, right) => {
        if (left.state.priority !== right.state.priority) {
          return left.state.priority - right.state.priority;
        }
        if (right.score !== left.score) return right.score - left.score;
        if (left.state.id === "building" && left.evidence.attempts !== right.evidence.attempts) {
          return left.evidence.attempts - right.evidence.attempts;
        }
        return left.index - right.index;
      })
      .slice(0, safeLimit)
      .map(({ kana }) => kana);
  }

  return Object.freeze({ STATES, MASTERY, metrics, classify, isMastered, recordResult, summarise, focusScore, focusedKana });
});

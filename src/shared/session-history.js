(function initSessionHistory(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SessionHistory = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Per-session history for the drill practices (kana, vocab foundations).
  // Lifetime totals alone can only ever show a single running average, so the
  // app is structurally unable to say "you are faster than last week" without a
  // time series. One compact row per finished session unlocks the speed and
  // accuracy curves the profile draws.

  function toCount(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
  }

  function dateKeyFromMs(ms) {
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return null;
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  // Reads a raw session (a kana record we wrote, or an existing vocab
  // foundation session) into one common shape. `answers` counts scored
  // attempts; accuracy and average response time are derived from it so both
  // practices summarise through the same code.
  function normaliseSession(raw) {
    if (!raw || typeof raw !== "object") return null;
    const correct = toCount(raw.correct);
    const incorrect = toCount(raw.incorrect);
    const answers = Number.isFinite(Number(raw.answers)) && Number(raw.answers) > 0
      ? Math.floor(Number(raw.answers))
      : correct + incorrect;
    if (answers <= 0) return null;
    const totalResponseMs = Math.max(0, Number(raw.totalResponseMs) || 0);
    const at = Number(raw.at) || Number(raw.endedAt) || Number(raw.startedAt) || 0;
    return {
      at,
      date: dateKeyFromMs(at),
      answers,
      correct: Math.min(correct, answers),
      accuracy: correct > 0 ? Math.min(1, correct / answers) : 0,
      avgMs: Math.round(totalResponseMs / answers),
      script: typeof raw.script === "string" ? raw.script : null
    };
  }

  // Builds a storable record from a just-finished kana session. Kept minimal:
  // it is one row appended per session, so it must stay small.
  // `at` is when it ended; startedAt and elapsedSeconds (the time the round
  // was on screen and not paused) let Profile count Kana in study time.
  function makeKanaSessionRecord(session, meta = {}, now = Date.now()) {
    const correct = toCount(session?.correct);
    const incorrect = toCount(session?.incorrect);
    const endedAt = Number.isFinite(Number(now)) ? Number(now) : Date.now();
    const startedAt = Number(meta.startedAt) > 0 && Number(meta.startedAt) <= endedAt ? Number(meta.startedAt) : endedAt;
    return {
      at: endedAt,
      startedAt,
      elapsedSeconds: toCount(meta.elapsedSeconds),
      answers: correct + incorrect,
      correct,
      incorrect,
      totalResponseMs: Math.max(0, Number(session?.totalResponseMs) || 0),
      script: typeof meta.script === "string" ? meta.script : null,
      // The JLPT level of the content (jlpt-level.js); Kana is always N5.
      level: typeof meta.level === "string" ? meta.level : "N5"
    };
  }

  // Prepends a record and caps the list so history can never grow without
  // bound. Newest first, matching the app's other session stores.
  function appendSession(list, record, cap = 300) {
    const next = [record, ...(Array.isArray(list) ? list : [])];
    return next.slice(0, Math.max(1, cap));
  }

  // Aggregates a session list into the numbers and curves the profile shows.
  // `series` is chronological (oldest to newest) and capped, ready to chart;
  // everything else is a lifetime total or best. Empty-safe.
  function summariseSessions(list, seriesLimit = 30) {
    const clean = (Array.isArray(list) ? list : [])
      .map(normaliseSession)
      .filter(Boolean)
      .sort((left, right) => left.at - right.at);

    if (!clean.length) {
      return {
        sessions: 0,
        answers: 0,
        correct: 0,
        accuracy: 0,
        avgMs: 0,
        best: { accuracy: 0, avgMs: 0 },
        series: []
      };
    }

    const answers = clean.reduce((total, session) => total + session.answers, 0);
    const correct = clean.reduce((total, session) => total + session.correct, 0);
    const totalMs = clean.reduce((total, session) => total + session.avgMs * session.answers, 0);
    const withSpeed = clean.filter((session) => session.avgMs > 0);
    const bestAccuracy = clean.reduce((best, session) => Math.max(best, session.accuracy), 0);
    const bestAvgMs = withSpeed.length
      ? withSpeed.reduce((best, session) => Math.min(best, session.avgMs), Infinity)
      : 0;

    return {
      sessions: clean.length,
      answers,
      correct,
      accuracy: answers > 0 ? correct / answers : 0,
      avgMs: answers > 0 ? Math.round(totalMs / answers) : 0,
      best: { accuracy: bestAccuracy, avgMs: bestAvgMs },
      series: clean.slice(-seriesLimit)
    };
  }

  return {
    normaliseSession,
    makeKanaSessionRecord,
    appendSession,
    summariseSessions
  };
});

(function initStudyRollup(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const levels = isNode ? require("./jlpt-level.js") : root.JlptLevel;
  const api = factory(levels);
  if (isNode) module.exports = api;
  if (root) root.StudyRollup = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (levels) => {
  "use strict";

  // The weekly roll-up: per ISO week, JLPT level and section, the totals of
  // the practice sessions finished that week. Each section keeps only its
  // latest sessions (Vocab 100, Grammar and Kanji Practice 200, Kana 300), so
  // without this record a heavy learner's older weeks would vanish from
  // Profile's Ledger and reports.
  //
  // Saved under skoura-weekly-rollup-v1:
  //   { version: 1, weeks: { "2026-W47": { N5: { kana: { sessions, answers,
  //       correct, totalResponseMs, seconds, medianMs, days } } } } }
  //
  // `rebuild` works a section's weeks out again from the sessions it still
  // holds. Session lists only ever lose their oldest sessions, so a week that
  // now counts fewer sessions than the saved one has lost some to the cap:
  // the saved week is kept. Otherwise the fresh figures replace it. Rebuilding
  // the same list twice changes nothing.
  //
  // Anki is not rolled up: its full history stays in its own database.
  //
  // Pure: the renderer passes in the session lists.

  if (!levels?.normaliseLevel) throw new Error("JLPT levels did not load.");

  const VERSION = 1;
  const SECTIONS = Object.freeze(["kana", "vocab", "kanji", "grammar"]);
  const FIELDS = Object.freeze(["sessions", "answers", "correct", "totalResponseMs", "seconds", "medianMs", "days"]);
  // About ten years of weeks.
  const MAX_WEEKS = 530;
  // A session longer than this is a timer left running, not study.
  const MAX_SESSION_SECONDS = 3 * 60 * 60;
  const WEEK_KEY = /^(\d{4})-W(\d{2})$/;

  const isPlainObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const count = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
  };

  function localDateKey(ms) {
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return null;
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function validDateKey(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const [year, month, day] = String(value).split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  // Each date's week, worked out once: Profile asks for the same few
  // thousand dates again and again (once per session of a long history).
  const weekOfDate = new Map();

  // The ISO week a date falls in: weeks start on Monday, and week 1 is the
  // one holding the year's first Thursday. "2026-W47".
  function isoWeek(dateKey) {
    if (typeof dateKey === "string" && weekOfDate.has(dateKey)) return weekOfDate.get(dateKey);
    if (!validDateKey(dateKey)) return null;
    if (weekOfDate.size >= 20000) weekOfDate.clear();
    weekOfDate.set(dateKey, weekFor(dateKey));
    return weekOfDate.get(dateKey);
  }

  function weekFor(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const weekday = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - weekday);
    const weekYear = date.getUTCFullYear();
    const firstDay = new Date(Date.UTC(weekYear, 0, 1));
    const week = Math.ceil(((date - firstDay) / 86400000 + 1) / 7);
    return `${weekYear}-W${String(week).padStart(2, "0")}`;
  }

  function isWeekKey(value) {
    const match = WEEK_KEY.exec(String(value || ""));
    return Boolean(match) && Number(match[2]) >= 1 && Number(match[2]) <= 53;
  }

  // A saved session from any section, read into one shape. Null for a session
  // with no answers or no date, or one that was cancelled.
  function readSession(raw) {
    if (!isPlainObject(raw) || raw.cancelled === true) return null;
    const correct = count(raw.correct);
    const answers = count(raw.answers) || correct + count(raw.incorrect);
    if (!answers) return null;
    const stampMs = Number(raw.endedAt) || Number(raw.at) || Number(raw.startedAt) || 0;
    const dateKey = validDateKey(raw.dateKey) ? raw.dateKey
      : validDateKey(raw.date) ? raw.date
        : stampMs > 0 ? localDateKey(stampMs) : null;
    if (!dateKey) return null;
    const timed = Number(raw.durationSeconds) || Number(raw.elapsedSeconds) || (Number(raw.stopwatchMs) || 0) / 1000;
    return {
      level: levels.levelOfRecord(raw),
      dateKey,
      answers,
      correct: Math.min(correct, answers),
      totalResponseMs: count(raw.totalResponseMs),
      seconds: Math.min(MAX_SESSION_SECONDS, count(timed))
    };
  }

  function median(values) {
    if (!values.length) return 0;
    const sorted = [...values].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
  }

  // A section's sessions summed into { week: { level: figures } }.
  function weeksFromSessions(sessions) {
    const groups = new Map();
    (Array.isArray(sessions) ? sessions : []).forEach((raw) => {
      const session = readSession(raw);
      if (!session) return;
      const key = `${isoWeek(session.dateKey)}|${session.level}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(session);
    });
    const result = {};
    groups.forEach((rows, key) => {
      const [week, level] = key.split("|");
      const timedAverages = rows.filter((row) => row.totalResponseMs > 0).map((row) => Math.round(row.totalResponseMs / row.answers));
      result[week] = result[week] || {};
      result[week][level] = {
        sessions: rows.length,
        answers: rows.reduce((total, row) => total + row.answers, 0),
        correct: rows.reduce((total, row) => total + row.correct, 0),
        totalResponseMs: rows.reduce((total, row) => total + row.totalResponseMs, 0),
        seconds: rows.reduce((total, row) => total + row.seconds, 0),
        medianMs: median(timedAverages),
        days: new Set(rows.map((row) => row.dateKey)).size
      };
    });
    return result;
  }

  function normaliseFigures(value) {
    if (!isPlainObject(value)) return null;
    const figures = {};
    FIELDS.forEach((field) => { figures[field] = count(value[field]); });
    return figures.sessions ? figures : null;
  }

  function emptyRecord() {
    return { version: VERSION, weeks: {} };
  }

  function trim(weeks) {
    const keys = Object.keys(weeks).sort();
    keys.slice(0, Math.max(0, keys.length - MAX_WEEKS)).forEach((key) => { delete weeks[key]; });
    return weeks;
  }

  function normalise(value) {
    const record = emptyRecord();
    const source = isPlainObject(value) && isPlainObject(value.weeks) ? value.weeks : {};
    Object.keys(source).sort().forEach((week) => {
      if (!isWeekKey(week) || !isPlainObject(source[week])) return;
      const byLevel = {};
      Object.entries(source[week]).forEach(([level, row]) => {
        if (!levels.isLevel(level) || !isPlainObject(row)) return;
        const sections = {};
        SECTIONS.forEach((section) => {
          if (!levels.sectionAllowsLevel(section, level)) return;
          const figures = normaliseFigures(row[section]);
          if (figures) sections[section] = figures;
        });
        if (Object.keys(sections).length) byLevel[level] = sections;
      });
      if (Object.keys(byLevel).length) record.weeks[week] = byLevel;
    });
    trim(record.weeks);
    return record;
  }

  // Works a section's weeks out again from the sessions it holds now. Returns
  // a new record; the one passed in is not changed.
  function rebuild(recordValue, { section, sessions } = {}) {
    const next = normalise(recordValue);
    if (!SECTIONS.includes(section)) return next;
    Object.entries(weeksFromSessions(sessions)).forEach(([week, byLevel]) => {
      Object.entries(byLevel).forEach(([level, figures]) => {
        if (!levels.sectionAllowsLevel(section, level)) return;
        const saved = next.weeks[week]?.[level]?.[section];
        if (saved && saved.sessions > figures.sessions) return;
        next.weeks[week] = next.weeks[week] || {};
        next.weeks[week][level] = { ...(next.weeks[week][level] || {}), [section]: figures };
      });
    });
    trim(next.weeks);
    return next;
  }

  return Object.freeze({
    VERSION,
    SECTIONS,
    MAX_WEEKS,
    MAX_SESSION_SECONDS,
    isoWeek,
    isWeekKey,
    readSession,
    weeksFromSessions,
    emptyRecord,
    normalise,
    rebuild
  });
});

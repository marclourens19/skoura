(function initProfileInsights(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.ProfileInsights = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  const DAY_MS = 86400000;

  // Each date checked once: Profile checks the same few thousand dates
  // again and again (once per session of a long history).
  const checkedDates = new Map();
  function validDateKey(value) {
    if (typeof value === "string" && checkedDates.has(value)) return checkedDates.get(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const [year, month, day] = String(value).split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    if (checkedDates.size >= 20000) checkedDates.clear();
    checkedDates.set(String(value), valid);
    return valid;
  }

  function dateFromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function keyFromDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function shiftDateKey(key, days) {
    const date = dateFromKey(key);
    date.setDate(date.getDate() + days);
    return keyFromDate(date);
  }

  function sessionDateKey(session) {
    if (validDateKey(session?.dateKey)) return session.dateKey;
    const timestamp = Number(session?.at) || Number(session?.endedAt) || Number(session?.startedAt);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return null;
    return keyFromDate(new Date(timestamp));
  }

  function sessionEvidence(session, practice, index = 0) {
    const dateKey = sessionDateKey(session);
    if (!dateKey) return null;
    const correct = Math.max(0, Number(session?.correct) || 0);
    const incorrect = Math.max(0, Number(session?.incorrect) || 0);
    const answers = Math.max(0, Number(session?.answers) || correct + incorrect);
    const startedAt = Math.max(0, Number(session?.startedAt) || Number(session?.at) || 0);
    const endedAt = Math.max(startedAt, Number(session?.endedAt) || startedAt);
    return {
      id: String(session?.id || `${practice}-${startedAt || dateKey}-${index}`),
      kind: "session",
      practice,
      dateKey,
      startedAt,
      endedAt,
      answers,
      correct: Math.min(correct, answers),
      scored: Object.prototype.hasOwnProperty.call(session || {}, "correct")
        || Object.prototype.hasOwnProperty.call(session || {}, "incorrect"),
      totalResponseMs: Math.max(0, Number(session?.totalResponseMs) || 0),
      // Kana sessions record no duration, Grammar keeps its stopwatch in ms.
      durationSeconds: Math.max(0, Number(session?.durationSeconds)
        || Number(session?.elapsedSeconds)
        || (Number(session?.stopwatchMs) || 0) / 1000
        || 0)
    };
  }

  function taskEvidence(key, detail) {
    const separator = String(key).lastIndexOf("::");
    const dateKey = separator >= 0 ? String(key).slice(separator + 2) : "";
    if (!validDateKey(dateKey)) return null;
    return {
      id: String(key),
      kind: "task",
      practice: "Task completed",
      dateKey,
      startedAt: Math.max(0, Number(detail?.completedAt) || 0),
      method: detail?.method === "automatic" ? "automatic" : "manual",
      evidence: String(detail?.evidence || "Completed from Today.")
    };
  }

  function collectEvidence({ practices = [], completions = {}, completionDetails = {} } = {}) {
    const sessions = practices.flatMap(({ name, sessions: rows }) => (
      (Array.isArray(rows) ? rows : []).map((session, index) => sessionEvidence(session, name, index)).filter(Boolean)
    ));
    const tasks = Object.entries(completions || {})
      .filter(([, complete]) => complete === true)
      .map(([key]) => taskEvidence(key, completionDetails?.[key]))
      .filter(Boolean);
    return [...sessions, ...tasks].sort((left, right) => (
      right.dateKey.localeCompare(left.dateKey) || right.startedAt - left.startedAt
    ));
  }

  function consistencySummary(evidence, todayKey, totalSessions = null) {
    const today = validDateKey(todayKey) ? todayKey : keyFromDate(new Date());
    const rows = Array.isArray(evidence) ? evidence : [];
    const dates = new Set(rows.map((row) => row.dateKey).filter(validDateKey));
    let streakDays = 0;
    let cursor = dates.has(today) ? today : shiftDateKey(today, -1);
    for (; dates.has(cursor); cursor = shiftDateKey(cursor, -1)) streakDays += 1;
    const recentDates = (days) => Array.from({ length: days }, (_, index) => shiftDateKey(today, index - days + 1));
    const last7Keys = recentDates(7);
    const last28Keys = recentDates(28);
    return {
      totalSessions: totalSessions === null
        ? rows.filter((row) => row.kind === "session").length
        : Math.max(0, Number(totalSessions) || 0),
      studyDays: dates.size,
      streakDays,
      last7Days: last7Keys.filter((key) => dates.has(key)).length,
      last28Days: last28Keys.filter((key) => dates.has(key)).length,
      last28Keys,
      evidenceByDate: Object.fromEntries(last28Keys.map((key) => [key, rows.filter((row) => row.dateKey === key)]))
    };
  }

  function aggregateSessions(rows) {
    const sessions = rows.filter((row) => row && Number(row.answers) > 0);
    const answers = sessions.reduce((total, row) => total + Number(row.answers), 0);
    const correct = sessions.reduce((total, row) => total + Number(row.correct), 0);
    const responseAnswers = sessions.filter((row) => Number(row.totalResponseMs) > 0)
      .reduce((total, row) => total + Number(row.answers), 0);
    const totalResponseMs = sessions.reduce((total, row) => total + Math.max(0, Number(row.totalResponseMs) || 0), 0);
    return {
      sessions: sessions.length,
      answers,
      accuracy: answers ? correct / answers : null,
      avgMs: responseAnswers ? totalResponseMs / responseAnswers : null
    };
  }

  function recentComparison(rawSessions, windowSize = 5) {
    const clean = (Array.isArray(rawSessions) ? rawSessions : [])
      .map((session, index) => sessionEvidence(session, "Practice", index))
      .filter((session) => session && session.answers > 0)
      .sort((left, right) => left.startedAt - right.startedAt);
    const size = Math.max(1, Math.floor(Number(windowSize) || 5));
    const recentRows = clean.slice(-size);
    const previousRows = clean.slice(-size * 2, -size);
    const recent = aggregateSessions(recentRows);
    const previous = aggregateSessions(previousRows);
    return {
      recent,
      previous,
      accuracyDelta: recent.accuracy !== null && previous.accuracy !== null
        ? recent.accuracy - previous.accuracy
        : null,
      speedDeltaMs: recent.avgMs !== null && previous.avgMs !== null
        ? recent.avgMs - previous.avgMs
        : null,
      recentRows: recentRows.reverse(),
      hasComparison: previous.sessions > 0
    };
  }

  function uniqueDateKeys(keys) {
    return [...new Set((Array.isArray(keys) ? keys : []).filter(validDateKey))].sort();
  }

  // The longest run of consecutive study days ever recorded.
  function longestStreak(dateKeys) {
    let best = 0;
    let run = 0;
    let previous = null;
    uniqueDateKeys(dateKeys).forEach((key) => {
      run = previous && shiftDateKey(previous, 1) === key ? run + 1 : 1;
      best = Math.max(best, run);
      previous = key;
    });
    return best;
  }

  // Distinct study days in the calendar month that contains todayKey.
  function monthSummary(dateKeys, todayKey) {
    const today = validDateKey(todayKey) ? todayKey : keyFromDate(new Date());
    const prefix = today.slice(0, 7);
    return {
      studyDays: uniqueDateKeys(dateKeys).filter((key) => key.startsWith(prefix) && key <= today).length,
      daysSoFar: Number(today.slice(8, 10))
    };
  }

  // Total time the practice sessions themselves recorded. Sessions that keep no
  // duration (Kana) add nothing rather than an estimate.
  function recordedStudySeconds(evidence) {
    return (Array.isArray(evidence) ? evidence : [])
      .filter((row) => row.kind === "session")
      .reduce((total, row) => total + Math.max(0, Number(row.durationSeconds) || 0), 0);
  }

  // Study records per day bucketed for a heatmap: 1, 2, 3 to 4, then 5 or more.
  function activityLevel(count) {
    if (count <= 0) return 0;
    if (count === 1) return 1;
    if (count === 2) return 2;
    return count <= 4 ? 3 : 4;
  }

  // A Monday-first grid of whole weeks ending with the week containing today:
  // one column per week, one cell per day. Days after today are marked future.
  function activityCalendar(evidence, todayKey, weeks = 26) {
    const today = validDateKey(todayKey) ? todayKey : keyFromDate(new Date());
    const weekCount = Math.max(1, Math.floor(Number(weeks) || 26));
    const counts = new Map();
    (Array.isArray(evidence) ? evidence : []).forEach((row) => {
      if (validDateKey(row?.dateKey)) counts.set(row.dateKey, (counts.get(row.dateKey) || 0) + 1);
    });
    const mondayOffset = (dateFromKey(today).getDay() + 6) % 7;
    const start = shiftDateKey(today, -mondayOffset - (weekCount - 1) * 7);
    const columns = Array.from({ length: weekCount }, (_, week) => (
      Array.from({ length: 7 }, (_, day) => {
        const dateKey = shiftDateKey(start, week * 7 + day);
        const future = dateKey > today;
        const count = future ? 0 : counts.get(dateKey) || 0;
        return { dateKey, count, level: activityLevel(count), future };
      })
    ));
    // A month is labelled above the first week whose Monday falls in it. The
    // first column's label is dropped when the next one would crowd it.
    const monthStarts = [];
    columns.forEach((column, index) => {
      const month = column[0].dateKey.slice(0, 7);
      if (index === 0 || month !== columns[index - 1][0].dateKey.slice(0, 7)) {
        monthStarts.push({ column: index, year: Number(month.slice(0, 4)), month: Number(month.slice(5, 7)) });
      }
    });
    if (monthStarts.length > 1 && monthStarts[1].column < 3) monthStarts.shift();
    const days = columns.flat().filter((cell) => !cell.future);
    return {
      columns,
      monthStarts,
      startKey: start,
      endKey: today,
      activeDays: days.filter((cell) => cell.count > 0).length,
      totalDays: days.length
    };
  }

  // Per-session accuracy, oldest first, for a skill's trend line.
  function accuracySeries(rawSessions, limit = 12) {
    const size = Math.max(1, Math.floor(Number(limit) || 12));
    return (Array.isArray(rawSessions) ? rawSessions : [])
      .map((session, index) => sessionEvidence(session, "Practice", index))
      .filter((session) => session && session.answers > 0 && session.scored)
      .sort((left, right) => (left.startedAt - right.startedAt) || left.dateKey.localeCompare(right.dateKey))
      .slice(-size)
      .map((session) => ({
        dateKey: session.dateKey,
        startedAt: session.startedAt,
        answers: session.answers,
        accuracy: session.correct / session.answers,
        avgMs: session.totalResponseMs > 0 ? session.totalResponseMs / session.answers : null
      }));
  }

  // The vertical range for a trend line of 0..1 values: always up to 100%, and
  // down to the nearest 10% at least five points below the lowest value, so a
  // real change is visible without exaggerating a small wobble.
  function trendDomain(values) {
    const clean = (Array.isArray(values) ? values : []).map(Number).filter(Number.isFinite);
    if (!clean.length) return [0, 1];
    const lowest = Math.min(...clean);
    return [Math.max(0, Math.floor((lowest - 0.05) * 10 + 1e-9) / 10), 1];
  }

  return Object.freeze({
    validDateKey,
    shiftDateKey,
    sessionDateKey,
    sessionEvidence,
    collectEvidence,
    consistencySummary,
    recentComparison,
    longestStreak,
    monthSummary,
    recordedStudySeconds,
    activityLevel,
    activityCalendar,
    accuracySeries,
    trendDomain
  });
});

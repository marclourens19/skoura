(function initAnkiTimeline(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AnkiTimeline = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // Deepens the Anki analysis from a shallow "last eight sessions" sparkline
  // into two longitudinal views over the indexed review history:
  //   1. an evidence timeline: one honest bucket per study day, counting the
  //      first answer to each card that day, so same-day retries never inflate it;
  //   2. rolling comparisons: a recent calendar window against the one before it,
  //      so the learner can see whether they are actually improving, not just
  //      guess from a jagged line.

  const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

  function isDateKey(value) {
    return typeof value === "string" && DATE_KEY.test(value);
  }

  function rate(part, whole) {
    return whole > 0 ? Math.round((part / whole) * 100) : null;
  }

  // Steps a yyyy-mm-dd key by whole days in UTC, so arithmetic never drifts
  // across a daylight-saving boundary or the local timezone.
  function shiftDateKey(dateKey, days) {
    const ms = Date.parse(`${dateKey}T00:00:00Z`) + days * 86400000;
    return new Date(ms).toISOString().slice(0, 10);
  }

  // Groups per-card daily evidence into one bucket per day, oldest first. Each
  // input entry is the first encounter of one card on one day:
  //   { date, passed, troubled, miss, hard, slow }
  function buildEvidenceTimeline(entries) {
    const byDate = new Map();
    (Array.isArray(entries) ? entries : []).forEach((entry) => {
      const date = entry && entry.date;
      if (!isDateKey(date)) return;
      if (!byDate.has(date)) {
        byDate.set(date, { date, reviewed: 0, passed: 0, troubled: 0, misses: 0, hard: 0, slow: 0 });
      }
      const bucket = byDate.get(date);
      bucket.reviewed += 1;
      if (entry.passed) bucket.passed += 1;
      if (entry.troubled) bucket.troubled += 1;
      if (entry.miss) bucket.misses += 1;
      if (entry.hard) bucket.hard += 1;
      if (entry.slow) bucket.slow += 1;
    });
    return [...byDate.values()]
      .sort((left, right) => left.date.localeCompare(right.date))
      .map((bucket) => ({ ...bucket, firstPassRate: rate(bucket.passed, bucket.reviewed) }));
  }

  function summariseWindow(days, startKey, endKey) {
    const inWindow = days.filter((day) => day.date >= startKey && day.date <= endKey);
    const totals = inWindow.reduce((sum, day) => ({
      reviewed: sum.reviewed + day.reviewed,
      passed: sum.passed + day.passed,
      troubled: sum.troubled + day.troubled
    }), { reviewed: 0, passed: 0, troubled: 0 });
    return {
      startDate: startKey,
      endDate: endKey,
      activeDays: inWindow.length,
      reviewed: totals.reviewed,
      passed: totals.passed,
      troubled: totals.troubled,
      firstPassRate: rate(totals.passed, totals.reviewed),
      troubleRate: rate(totals.troubled, totals.reviewed)
    };
  }

  function deltaOf(current, previous) {
    return Number.isFinite(current) && Number.isFinite(previous) ? current - previous : null;
  }

  // Compares the most recent `windowDays` calendar days (ending at referenceDate,
  // or the timeline's last day) against the equally long window immediately
  // before it. `hasComparison` is false until the previous window has any
  // reviews, so the UI never shows a delta against nothing.
  function rollingComparison(timeline, windowDays, referenceDate) {
    const days = Array.isArray(timeline) ? timeline.filter((day) => isDateKey(day.date)) : [];
    const size = Math.max(1, Math.floor(Number(windowDays) || 0));
    const anchor = isDateKey(referenceDate)
      ? referenceDate
      : (days.length ? days[days.length - 1].date : null);
    if (!anchor) {
      return { windowDays: size, hasComparison: false, hasData: false, current: null, previous: null, deltas: null };
    }
    const current = summariseWindow(days, shiftDateKey(anchor, -(size - 1)), anchor);
    const previous = summariseWindow(days, shiftDateKey(anchor, -(2 * size - 1)), shiftDateKey(anchor, -size));
    return {
      windowDays: size,
      hasData: current.reviewed > 0,
      hasComparison: previous.reviewed > 0 && current.reviewed > 0,
      current,
      previous,
      deltas: {
        firstPassRate: deltaOf(current.firstPassRate, previous.firstPassRate),
        troubleRate: deltaOf(current.troubleRate, previous.troubleRate),
        reviewed: current.reviewed - previous.reviewed
      }
    };
  }

  return { buildEvidenceTimeline, rollingComparison, shiftDateKey };
});

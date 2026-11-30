(function initProfileCalendar(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const deps = isNode
    ? { insights: require("./profile-insights.js"), levels: require("./jlpt-level.js") }
    : { insights: root.ProfileInsights, levels: root.JlptLevel };
  const api = factory(deps);
  if (isNode) module.exports = api;
  if (root) root.ProfileCalendar = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (deps) => {
  "use strict";

  // Profile's study calendar: a year of days coloured by minutes, answers or
  // accuracy, for every section or one, at every level or one; a chosen
  // day's week as a strip of seven days; and its month against the month
  // before. Every figure comes from the saved sessions and Today's ticked
  // tasks; a day with nothing recorded is empty, never estimated.
  //
  // Pure: the renderer passes in the sessions and completions.

  const { insights, levels } = deps || {};
  if (!insights?.sessionEvidence || !levels?.normaliseLevel) throw new Error("Calendar dependencies did not load.");

  const SECTIONS = Object.freeze(["kana", "vocab", "kanji", "grammar", "anki", "today"]);
  const ACCOUNT_SECTIONS = Object.freeze(["anki", "today"]);
  const METRICS = Object.freeze(["minutes", "answers", "accuracy"]);
  // A timer left running is not study.
  const MAX_SESSION_MINUTES = 180;
  // The colour steps for each measure, lowest first; 0 is an empty day.
  const STEPS = Object.freeze({
    minutes: Object.freeze([15, 30, 60]),
    answers: Object.freeze([25, 75, 150]),
    accuracy: Object.freeze([0.6, 0.75, 0.9])
  });

  const count = (value) => Math.max(0, Number(value) || 0);

  function emptyDay() {
    return { minutes: 0, answers: 0, correct: 0, records: 0, sections: [] };
  }

  // Each day's totals for the chosen section ("all" or one) and level (null
  // for every level). A level leaves out Anki and Today, which belong to no
  // level.
  //   practices: [{ section, sessions }] (Kanji's review days count as sessions)
  //   tasks: [{ dateKey, minutes }] for each ticked Today task
  function dayTotals({ practices = [], tasks = [], section = "all", level = null } = {}) {
    const days = new Map();
    const day = (dateKey) => {
      if (!days.has(dateKey)) days.set(dateKey, emptyDay());
      return days.get(dateKey);
    };
    const wanted = (name) => (section === "all" || section === name) && (!level || !ACCOUNT_SECTIONS.includes(name));
    (Array.isArray(practices) ? practices : []).forEach((practice) => {
      if (!SECTIONS.includes(practice?.section) || !wanted(practice.section)) return;
      (Array.isArray(practice.sessions) ? practice.sessions : []).forEach((session, index) => {
        if (level && levels.levelOfRecord(session) !== level) return;
        const row = insights.sessionEvidence(session, practice.section, index);
        if (!row) return;
        const target = day(row.dateKey);
        target.records += 1;
        target.answers += row.answers;
        target.correct += row.correct;
        target.minutes += Math.min(MAX_SESSION_MINUTES, row.durationSeconds / 60);
        if (!target.sections.includes(practice.section)) target.sections.push(practice.section);
      });
    });
    if (wanted("today")) {
      (Array.isArray(tasks) ? tasks : []).forEach((task) => {
        if (!insights.validDateKey(task?.dateKey)) return;
        const target = day(task.dateKey);
        target.records += 1;
        target.minutes += Math.min(MAX_SESSION_MINUTES, count(task.minutes));
        if (!target.sections.includes("today")) target.sections.push("today");
      });
    }
    days.forEach((value) => { value.minutes = Math.round(value.minutes); });
    return days;
  }

  // A day's figure for a measure: minutes, answers, or accuracy (null when the
  // day had no answers).
  function valueOf(figures, metric) {
    if (!figures) return metric === "accuracy" ? null : 0;
    if (metric === "accuracy") return figures.answers ? figures.correct / figures.answers : null;
    return metric === "answers" ? figures.answers : figures.minutes;
  }

  // The colour step 0 to 4. A day with records but no minutes or answers is
  // still a study day, shown at the first step.
  function stepOf(figures, metric) {
    if (!figures || !figures.records) return 0;
    const value = valueOf(figures, metric);
    if (value === null || value === 0) return metric === "accuracy" ? 0 : 1;
    const steps = STEPS[metric];
    return value < steps[0] ? 1 : value < steps[1] ? 2 : value < steps[2] ? 3 : 4;
  }

  // A Monday-first grid of whole weeks ending with the week holding today,
  // as ProfileInsights.activityCalendar draws it, with each day's figures.
  function calendar(days, todayKey, { weeks = 52, metric = "minutes" } = {}) {
    const grid = insights.activityCalendar([], todayKey, weeks);
    grid.columns.forEach((column) => column.forEach((cell) => {
      const figures = cell.future ? null : days.get(cell.dateKey) || null;
      cell.figures = figures || emptyDay();
      cell.value = valueOf(figures, metric);
      cell.level = cell.future ? 0 : stepOf(figures, metric);
      cell.count = figures?.records || 0;
    }));
    const shown = grid.columns.flat().filter((cell) => !cell.future);
    grid.activeDays = shown.filter((cell) => cell.count > 0).length;
    grid.metric = metric;
    return grid;
  }

  function mondayOf(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    const offset = (new Date(year, month - 1, day, 12).getDay() + 6) % 7;
    return insights.shiftDateKey(dateKey, -offset);
  }

  function sum(days, keys) {
    const total = { minutes: 0, answers: 0, correct: 0, records: 0, studyDays: 0 };
    keys.forEach((key) => {
      const figures = days.get(key);
      if (!figures) return;
      total.minutes += figures.minutes;
      total.answers += figures.answers;
      total.correct += figures.correct;
      total.records += figures.records;
      if (figures.records) total.studyDays += 1;
    });
    total.accuracy = total.answers ? total.correct / total.answers : null;
    return total;
  }

  // The Monday-to-Sunday week holding `dateKey`: each day, the week's total
  // and the week before's. Days after today are marked future.
  function weekStrip(days, dateKey, todayKey) {
    const monday = mondayOf(dateKey);
    const keys = Array.from({ length: 7 }, (_, index) => insights.shiftDateKey(monday, index));
    const previousKeys = keys.map((key) => insights.shiftDateKey(key, -7));
    return {
      start: monday,
      days: keys.map((key) => ({ dateKey: key, future: key > todayKey, ...(days.get(key) || emptyDay()) })),
      total: sum(days, keys.filter((key) => key <= todayKey)),
      previous: sum(days, previousKeys)
    };
  }

  // The month holding `dateKey`, and the month before over the same days: for
  // this month, its first days up to today against the same days of last
  // month; for a past month, the whole month against the whole month before.
  function monthSummary(days, dateKey, todayKey) {
    const [year, month] = dateKey.split("-").map(Number);
    const daysIn = (y, m) => new Date(y, m, 0).getDate();
    const key = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const current = dateKey.slice(0, 7) === todayKey.slice(0, 7);
    const lastDay = current ? Number(todayKey.slice(8, 10)) : daysIn(year, month);
    const before = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
    const previousLast = current ? Math.min(lastDay, daysIn(before.year, before.month)) : daysIn(before.year, before.month);
    const range = (y, m, last) => Array.from({ length: last }, (_, index) => key(y, m, index + 1));
    return {
      month: dateKey.slice(0, 7),
      previousMonth: key(before.year, before.month, 1).slice(0, 7),
      partial: current,
      daysCounted: lastDay,
      total: sum(days, range(year, month, lastDay)),
      previous: sum(days, range(before.year, before.month, previousLast))
    };
  }

  return Object.freeze({
    SECTIONS,
    ACCOUNT_SECTIONS,
    METRICS,
    STEPS,
    dayTotals,
    valueOf,
    stepOf,
    calendar,
    weekStrip,
    monthSummary
  });
});

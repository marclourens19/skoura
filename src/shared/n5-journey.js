(function exposeN5Journey(root, factory) {
  const common = typeof module === "object" && module.exports;
  const api = factory(common ? require("./study-rollup") : root.StudyRollup);
  if (common) module.exports = api;
  else root.N5Journey = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (rollup) => {
  "use strict";

  const SECTIONS = Object.freeze(["kana", "vocab", "kanji", "grammar"]);
  const ALL_SECTIONS = (1 << SECTIONS.length) - 1;
  const VERSION = 1;
  const RETURN_GAP_MS = 14 * 86400000;
  const bitFor = (section) => 1 << SECTIONS.indexOf(section);

  // One bit per section per local date. This record has no session cap and
  // does not need answer logs or a session identifier to deduplicate saves.
  function normalise(value) {
    const days = {};
    if (value?.version === VERSION && value.days && typeof value.days === "object" && !Array.isArray(value.days)) {
      for (const [date, mask] of Object.entries(value.days)) {
        if (rollup.isoWeek(date) && Number.isInteger(mask) && mask > 0 && mask <= ALL_SECTIONS) days[date] = mask;
      }
    }
    // The return baseline only uses sessions witnessed under this rule.
    // Historic dates may be incomplete and cannot prove an absence.
    const lastDate = typeof value?.activity?.lastDate === "string" && Object.hasOwn(days, value.activity.lastDate) ? value.activity.lastDate : "";
    const returnFrom = typeof value?.activity?.returnFrom === "string" && Object.hasOwn(days, value.activity.returnFrom) ? value.activity.returnFrom : "";
    const returnedOn = typeof value?.activity?.returnedOn === "string" && Object.hasOwn(days, value.activity.returnedOn)
      && value.activity.returnedOn <= lastDate && Date.parse(value.activity.returnedOn) - Date.parse(returnFrom) >= RETURN_GAP_MS
      ? value.activity.returnedOn : "";
    return { version: VERSION, days, activity: { lastDate, returnFrom: returnedOn ? returnFrom : "", returnedOn } };
  }

  function completedDay(session) {
    if (session?.level !== "N5" || session.cancelled === true || session.interrupted === true) return null;
    if (session.completedOn !== undefined) {
      if (!rollup.isoWeek(session.completedOn)) return null;
      return rollup.readSession({ ...session, dateKey: session.completedOn })?.dateKey || null;
    }
    return session.completed === true ? rollup.readSession(session)?.dateKey || null : null;
  }

  function record(value, sessionsBySection = {}) {
    const next = normalise(value);
    let changed = false;
    for (const section of SECTIONS) {
      const sessions = sessionsBySection?.[section];
      if (!Array.isArray(sessions)) continue;
      for (const session of sessions) {
        const date = completedDay(session);
        if (!date) continue;
        const previous = next.days[date] || 0;
        const mask = previous | bitFor(section);
        if (mask === previous) continue;
        next.days[date] = mask;
        changed = true;
      }
    }
    return { record: next, changed };
  }

  function recordCompletion(value, section, session) {
    const next = record(value, { [section]: [session] });
    const date = SECTIONS.includes(section) ? completedDay(session) : null;
    const activity = next.record.activity;
    if (!date || date <= activity.lastDate) return next;
    if (activity.lastDate && !activity.returnedOn && Date.parse(date) - Date.parse(activity.lastDate) >= RETURN_GAP_MS) {
      activity.returnFrom = activity.lastDate;
      activity.returnedOn = date;
    }
    activity.lastDate = date;
    next.changed = true;
    return next;
  }

  function measure(value, today) {
    const { days } = normalise(value);
    const dates = Object.keys(days).filter((date) => date <= today).sort();
    const firstDates = {};
    const weeks = new Map();
    let balancedOn = "";
    for (const date of dates) {
      const mask = days[date];
      for (const section of SECTIONS) {
        if (mask & bitFor(section)) firstDates[section] ||= date;
      }
      const week = rollup.isoWeek(date);
      const figures = weeks.get(week) || { dates: 0, mask: 0 };
      figures.dates += 1;
      figures.mask |= mask;
      weeks.set(week, figures);
      if (figures.dates >= 3 && figures.mask === ALL_SECTIONS) balancedOn ||= date;
    }
    return { dates, firstDates, balancedOn };
  }

  return Object.freeze({ SECTIONS, normalise, record, recordCompletion, measure });
});

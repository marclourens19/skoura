(function initStudySnapshot(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const levels = isNode ? require("./jlpt-level.js") : root.JlptLevel;
  const api = factory(levels);
  if (isNode) module.exports = api;
  if (root) root.StudySnapshot = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (levels) => {
  "use strict";

  // The daily progress snapshot: one row per local date holding where each
  // section stood that day, per JLPT level. Mastery in every section is worked
  // out from running totals, so without this record "how many words were
  // strong on 1 October" could never be answered later. Profile's growth views
  // (the Ledger, then vs now, the reports) read it.
  //
  // Saved under skoura-daily-snapshot-v1:
  //   { version: 1, days: { "<yyyy-mm-dd>": {
  //       levels: { N5: { kana: {...}, vocab: {...}, kanji: {...}, grammar: {...} } },
  //       account: { anki: {...}, today: {...} } } } }
  // Each section carries `at`, the time it was last measured. Today's row is
  // rewritten as the day goes on, so it ends the day as that day's last state.
  //
  // A section whose data was not loaded when the row was written (Vocab and
  // Anki load lazily) is simply left out, and keeps any value already in the
  // row. Days with no row are not filled in: `rowOn` reads each section's
  // latest value on or before a date instead, so nothing is invented.
  //
  // Pure: the renderer gathers the figures and passes in the date and time.

  if (!levels?.normaliseLevel) throw new Error("JLPT levels did not load.");

  const VERSION = 1;
  // About ten years of rows; at roughly half a kilobyte a day this stays small.
  const MAX_DAYS = 3660;
  const STAGES = 10;
  const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

  // The figures each section keeps. Every one is a whole count, except avgMs
  // and firstPassRate (rounded) and kanji's stage histogram (index = stage,
  // 0 = not started).
  const LEVEL_FIELDS = Object.freeze({
    kana: Object.freeze(["total", "mastered", "developing", "learning", "seen", "avgMs"]),
    // Vocab is the Skoura N5 deck: met = studied, strong = Mature or Known,
    // and the five deck stages. Rows from before the deck keep their counts
    // from the old lessons, with the stages at 0.
    vocab: Object.freeze(["total", "met", "strong", "lessonsPassed", "unitsPassed", "new", "learning", "young", "mature", "known"]),
    kanji: Object.freeze(["total", "known", "learning", "notStarted", "levelReached"]),
    grammar: Object.freeze(["total", "new", "learning", "developing", "secure"])
  });
  const ACCOUNT_FIELDS = Object.freeze({
    anki: Object.freeze(["totalSessions", "reviewedCards", "firstPassRate", "weakCards", "recovered"]),
    // plannedMinutes: the day's tasks' estimated minutes; minutes: the time
    // timers measured on the tasks completed that day.
    today: Object.freeze(["planned", "done", "plannedMinutes", "minutes"])
  });

  const isPlainObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const count = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
  };

  function isDateKey(value) {
    if (!DATE_KEY.test(String(value || ""))) return false;
    const [year, month, day] = String(value).split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  // One section's figures in their saved shape, or null when there is nothing
  // to keep. Unknown fields are dropped.
  function normaliseSection(fields, value, { stages = false } = {}) {
    if (!isPlainObject(value)) return null;
    const section = { at: count(value.at) };
    fields.forEach((field) => { section[field] = count(value[field]); });
    if (stages) {
      const source = Array.isArray(value.stages) ? value.stages : [];
      section.stages = Array.from({ length: STAGES }, (_, stage) => count(source[stage]));
    }
    return section;
  }

  function normaliseLevelRow(value) {
    const row = {};
    if (!isPlainObject(value)) return row;
    Object.entries(LEVEL_FIELDS).forEach(([section, fields]) => {
      const clean = normaliseSection(fields, value[section], { stages: section === "kanji" });
      if (clean) row[section] = clean;
    });
    return row;
  }

  function normaliseAccount(value) {
    const account = {};
    if (!isPlainObject(value)) return account;
    Object.entries(ACCOUNT_FIELDS).forEach(([section, fields]) => {
      const clean = normaliseSection(fields, value[section]);
      if (clean) account[section] = clean;
    });
    return account;
  }

  // Kana is N5 only, so a kana row saved under a later level is dropped. Other
  // sections keep rows at any level, so a row written by a later version that
  // teaches N4 survives being opened here.
  function normaliseLevels(value) {
    const result = {};
    if (!isPlainObject(value)) return result;
    Object.entries(value).forEach(([level, row]) => {
      if (!levels.isLevel(level)) return;
      const clean = normaliseLevelRow(row);
      Object.keys(clean).forEach((section) => {
        if (!levels.sectionAllowsLevel(section, level)) delete clean[section];
      });
      if (Object.keys(clean).length) result[level] = clean;
    });
    return result;
  }

  function normaliseDay(value) {
    if (!isPlainObject(value)) return null;
    const day = { levels: normaliseLevels(value.levels), account: normaliseAccount(value.account) };
    return Object.keys(day.levels).length || Object.keys(day.account).length ? day : null;
  }

  function emptyRecord() {
    return { version: VERSION, days: {} };
  }

  function trim(days) {
    const keys = Object.keys(days).sort();
    keys.slice(0, Math.max(0, keys.length - MAX_DAYS)).forEach((key) => { delete days[key]; });
    return days;
  }

  // Records this file made (normalise, record) are already in their saved
  // shape, so normalising one again only copies its list of days. Profile
  // reads ten years of rows several times a visit.
  const clean = new WeakSet();

  function normalise(value) {
    if (clean.has(value)) {
      const copy = { version: VERSION, days: { ...value.days } };
      clean.add(copy);
      return copy;
    }
    const record = emptyRecord();
    const source = isPlainObject(value) && isPlainObject(value.days) ? value.days : {};
    Object.keys(source).sort().forEach((dateKey) => {
      if (!isDateKey(dateKey)) return;
      const day = normaliseDay(source[dateKey]);
      if (day) record.days[dateKey] = day;
    });
    trim(record.days);
    clean.add(record);
    return record;
  }

  // Writes the figures measured now into the row for `dateKey`. `measured` is
  //   { levels: { N5: { kana, vocab, kanji, grammar } }, account: { anki, today } }
  // with any section left out that could not be measured. Sections that are
  // given replace that section in the row; the rest of the row is kept.
  // Returns a new record; the one passed in is not changed.
  function record(recordValue, { dateKey, now = Date.now(), measured = {} } = {}) {
    const next = normalise(recordValue);
    if (!isDateKey(dateKey)) return next;
    const at = count(now);
    const stamp = (section) => (isPlainObject(section) ? { ...section, at } : section);
    const freshLevels = normaliseLevels(Object.fromEntries(Object.entries(isPlainObject(measured.levels) ? measured.levels : {})
      .map(([level, row]) => [level, Object.fromEntries(Object.entries(isPlainObject(row) ? row : {})
        .map(([section, value]) => [section, stamp(value)]))])));
    const freshAccount = normaliseAccount(Object.fromEntries(Object.entries(isPlainObject(measured.account) ? measured.account : {})
      .map(([section, value]) => [section, stamp(value)])));
    if (!Object.keys(freshLevels).length && !Object.keys(freshAccount).length) return next;

    // A copy of the day, so the record passed in stays as it was.
    const saved = next.days[dateKey];
    const day = saved ? { levels: { ...saved.levels }, account: { ...saved.account } } : { levels: {}, account: {} };
    Object.entries(freshLevels).forEach(([level, row]) => {
      day.levels[level] = { ...(day.levels[level] || {}), ...row };
    });
    day.account = { ...day.account, ...freshAccount };
    next.days[dateKey] = day;
    trim(next.days);
    return next;
  }

  // The dates with a row, oldest first.
  function dates(recordValue) {
    return Object.keys(normalise(recordValue).days).sort();
  }

  // Where things stood on `dateKey`: each section's latest saved figures on or
  // before that date, with `from` naming the date each was saved on. Null
  // when nothing was saved by then.
  function rowOn(recordValue, dateKey) {
    if (!isDateKey(dateKey)) return null;
    const days = normalise(recordValue).days;
    const keys = Object.keys(days).sort().filter((key) => key <= dateKey);
    if (!keys.length) return null;
    const result = { date: dateKey, levels: {}, account: {} };
    keys.forEach((key) => {
      const day = days[key];
      Object.entries(day.levels).forEach(([level, row]) => {
        result.levels[level] = result.levels[level] || {};
        Object.entries(row).forEach(([section, value]) => { result.levels[level][section] = { ...value, from: key }; });
      });
      Object.entries(day.account).forEach(([section, value]) => { result.account[section] = { ...value, from: key }; });
    });
    return result;
  }

  // Every saved date's row, oldest first: [{ dateKey, row }] with each row
  // exactly as rowOn(record, dateKey) gives it. One pass, carrying each
  // section's latest figures forward, so ten years of rows take as long as
  // reading the record once (rowOn for each day took the square of that).
  function rows(recordValue) {
    const days = normalise(recordValue).days;
    const latestLevels = {};
    const latestAccount = {};
    return Object.keys(days).sort().map((key) => {
      const day = days[key];
      Object.entries(day.levels).forEach(([level, row]) => {
        latestLevels[level] = { ...(latestLevels[level] || {}) };
        Object.entries(row).forEach(([section, value]) => { latestLevels[level][section] = { ...value, from: key }; });
      });
      Object.entries(day.account).forEach(([section, value]) => { latestAccount[section] = { ...value, from: key }; });
      const levelsNow = {};
      Object.entries(latestLevels).forEach(([level, row]) => { levelsNow[level] = { ...row }; });
      return { dateKey: key, row: { date: key, levels: levelsNow, account: { ...latestAccount } } };
    });
  }

  // ---- Building a section's figures ---------------------------------------------
  // Small helpers so the renderer and the tests turn the same inputs into the
  // same figures.

  // Kana: a KanaMastery.summarise result plus the per-kana stats it came from.
  function kanaFigures(summary, statsList = []) {
    const attempts = statsList.reduce((total, stats) => total + count(stats?.attempts), 0);
    const totalMs = statsList.reduce((total, stats) => total + count(stats?.totalResponseMs), 0);
    return {
      total: count(summary?.total),
      mastered: count(summary?.mastered),
      developing: count(summary?.developing),
      learning: count(summary?.focus) + count(summary?.building),
      seen: count(summary?.total) - count(summary?.unseen),
      avgMs: attempts ? Math.round(totalMs / attempts) : 0
    };
  }

  // Kanji: the SRS items' stages for the level's kanji ids.
  function kanjiFigures(stagesById, kanjiIds, { knownStage = 5, levelReached = 0 } = {}) {
    const stages = Array(STAGES).fill(0);
    (kanjiIds || []).forEach((id) => {
      const stage = Math.min(STAGES - 1, count(stagesById?.[id]));
      stages[stage] += 1;
    });
    const known = stages.slice(knownStage).reduce((total, value) => total + value, 0);
    return {
      total: (kanjiIds || []).length,
      known,
      learning: (kanjiIds || []).length - known - stages[0],
      notStarted: stages[0],
      levelReached: count(levelReached),
      stages
    };
  }

  // Vocab quizzes: how many lesson quizzes and unit tests are passed
  // (a VocabQuiz progress record).
  function quizFigures(progress) {
    const passed = (group) => Object.values(isPlainObject(group) ? group : {})
      .filter((item) => count(item?.passedAt) > 0).length;
    return { lessonsPassed: passed(progress?.lessons), unitsPassed: passed(progress?.units) };
  }

  return Object.freeze({
    VERSION,
    MAX_DAYS,
    LEVEL_FIELDS,
    ACCOUNT_FIELDS,
    isDateKey,
    emptyRecord,
    normalise,
    record,
    dates,
    rowOn,
    rows,
    kanaFigures,
    kanjiFigures,
    quizFigures
  });
});

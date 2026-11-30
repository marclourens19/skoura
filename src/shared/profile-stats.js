(function initProfileStats(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const deps = isNode
    ? { insights: require("./profile-insights.js"), levels: require("./jlpt-level.js") }
    : { insights: root.ProfileInsights, levels: root.JlptLevel };
  const api = factory(deps);
  if (isNode) module.exports = api;
  if (root) root.ProfileStats = api;
})(typeof globalThis !== "undefined" ? globalThis : this, (deps) => {
  "use strict";

  // The figures behind Profile's stat cards, laid out as Anki's Statistics
  // screen lays out its own: today, reviews due ahead, answers per day, item
  // counts, Kanji stages, answer speed, retention, the hour of day, right and
  // wrong per section, and items learned per day. Every figure is for one
  // JLPT level and comes from saved records; nothing is estimated.
  //
  // Pure: the renderer passes in sessions, review due times, the daily
  // snapshot's rows and the answer log's times.

  const { insights, levels } = deps || {};
  if (!insights?.sessionEvidence || !levels?.levelOfRecord) throw new Error("Profile stats dependencies did not load.");

  const SECTIONS = Object.freeze(["kana", "vocab", "kanji", "grammar"]);
  const RANGES = Object.freeze({ month: 30, quarter: 91, year: 365 });
  const STATES = Object.freeze(["notStarted", "learning", "developing", "known"]);
  // A timer left running is not study (the calendar uses the same cap).
  const MAX_SESSION_SECONDS = 180 * 60;
  const DAY_MS = 86400000;
  const SPEED_BUCKETS = Object.freeze([1000, 2000, 3000, 5000, 8000, 13000]);

  const count = (value) => Math.max(0, Number(value) || 0);
  const rate = (right, total) => (total ? right / total : null);
  const emptySections = (make) => Object.fromEntries(SECTIONS.map((section) => [section, make()]));

  // Each saved session at `level` as one row. Kanji's lesson and review days
  // count as Kanji rows; they carry a date but no time of day.
  //   practices: [{ section, sessions }]
  function studyRows({ practices = [], level } = {}) {
    const rows = [];
    (Array.isArray(practices) ? practices : []).forEach((practice) => {
      if (!SECTIONS.includes(practice?.section)) return;
      if (level && !levels.sectionAllowsLevel(practice.section, level)) return;
      (Array.isArray(practice.sessions) ? practice.sessions : []).forEach((session, index) => {
        if (level && levels.levelOfRecord(session) !== level) return;
        const row = insights.sessionEvidence(session, practice.section, index);
        if (!row) return;
        rows.push({
          section: practice.section,
          dateKey: row.dateKey,
          at: Number(session?.at) || Number(session?.startedAt) || 0,
          answers: row.answers,
          correct: row.correct,
          seconds: Math.min(MAX_SESSION_SECONDS, row.durationSeconds)
        });
      });
    });
    return rows;
  }

  function inRange(rows, todayKey, days) {
    const first = insights.shiftDateKey(todayKey, -(days - 1));
    return rows.filter((row) => row.dateKey >= first && row.dateKey <= todayKey);
  }

  // Today: answers, right answers and time, in all and per section.
  function today(rows, todayKey) {
    const result = { answers: 0, correct: 0, seconds: 0, sessions: 0, sections: emptySections(() => ({ answers: 0, correct: 0, seconds: 0 })) };
    rows.filter((row) => row.dateKey === todayKey).forEach((row) => {
      result.answers += row.answers;
      result.correct += row.correct;
      result.seconds += row.seconds;
      result.sessions += 1;
      const section = result.sections[row.section];
      section.answers += row.answers;
      section.correct += row.correct;
      section.seconds += row.seconds;
    });
    result.accuracy = rate(result.correct, result.answers);
    return result;
  }

  // Answers (or minutes) per day over the last `days` days, per section, with
  // Anki's figures under the chart.
  function daily(rows, todayKey, days, measure = "answers") {
    const keys = Array.from({ length: days }, (_, index) => insights.shiftDateKey(todayKey, index - days + 1));
    const position = new Map(keys.map((key, index) => [key, index]));
    const series = emptySections(() => Array(days).fill(0));
    rows.forEach((row) => {
      const index = position.get(row.dateKey);
      if (index === undefined) return;
      series[row.section][index] += measure === "minutes" ? row.seconds / 60 : row.answers;
    });
    if (measure === "minutes") SECTIONS.forEach((section) => { series[section] = series[section].map((value) => Math.round(value)); });
    const totals = keys.map((_, index) => SECTIONS.reduce((total, section) => total + series[section][index], 0));
    const studied = new Set(inRange(rows, todayKey, days).map((row) => row.dateKey));
    const total = totals.reduce((sum, value) => sum + value, 0);
    return {
      keys,
      series,
      totals,
      daysStudied: studied.size,
      total,
      averagePeriod: total / days,
      averageStudied: studied.size ? total / studied.size : 0
    };
  }

  // Share right for today, yesterday, the last week, month and year, per
  // section and in all, as Anki's Retention table. replace gives a section's
  // own rows ({ dateKey, answers, correct }) in place of its sessions: the
  // Vocab deck counts its reviews only, as its Memory card does.
  function retention(rows, todayKey, { replace = {} } = {}) {
    const replaced = Object.keys(replace).filter((section) => SECTIONS.includes(section) && Array.isArray(replace[section]));
    rows = [
      ...(Array.isArray(rows) ? rows : []).filter((row) => !replaced.includes(row.section)),
      ...replaced.flatMap((section) => replace[section].map((row) => ({ section, dateKey: row.dateKey, answers: count(row.answers), correct: count(row.correct) })))
    ];
    const periods = [
      { id: "today", label: "Today", from: todayKey, to: todayKey },
      { id: "yesterday", label: "Yesterday", from: insights.shiftDateKey(todayKey, -1), to: insights.shiftDateKey(todayKey, -1) },
      { id: "week", label: "Last week", from: insights.shiftDateKey(todayKey, -6), to: todayKey },
      { id: "month", label: "Last month", from: insights.shiftDateKey(todayKey, -29), to: todayKey },
      { id: "year", label: "Last year", from: insights.shiftDateKey(todayKey, -364), to: todayKey }
    ];
    return periods.map((period) => {
      const held = rows.filter((row) => row.dateKey >= period.from && row.dateKey <= period.to);
      const sections = emptySections(() => ({ answers: 0, correct: 0 }));
      held.forEach((row) => {
        sections[row.section].answers += row.answers;
        sections[row.section].correct += row.correct;
      });
      const answers = held.reduce((total, row) => total + row.answers, 0);
      const correct = held.reduce((total, row) => total + row.correct, 0);
      return {
        id: period.id,
        label: period.label,
        rates: Object.fromEntries(SECTIONS.map((section) => [section, rate(sections[section].correct, sections[section].answers)])),
        total: rate(correct, answers),
        answers
      };
    });
  }

  // Answers and right answers by the hour each session started, over the
  // last `days` days. Rows without a time of day are left out.
  function hourly(rows, todayKey, days) {
    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, answers: 0, correct: 0 }));
    inRange(rows, todayKey, days).forEach((row) => {
      if (!row.at || !row.answers) return;
      const hour = hours[new Date(row.at).getHours()];
      hour.answers += row.answers;
      hour.correct += row.correct;
    });
    hours.forEach((hour) => { hour.accuracy = rate(hour.correct, hour.answers); });
    return hours;
  }

  // Right and wrong answers per section over the last `days` days.
  function rightWrong(rows, todayKey, days) {
    const sections = emptySections(() => ({ answers: 0, correct: 0 }));
    inRange(rows, todayKey, days).forEach((row) => {
      sections[row.section].answers += row.answers;
      sections[row.section].correct += row.correct;
    });
    Object.values(sections).forEach((section) => {
      section.wrong = section.answers - section.correct;
      section.accuracy = rate(section.correct, section.answers);
    });
    return sections;
  }

  // Reviews due on each of the next `days` days (day 0 is the rest of today)
  // and the backlog already due, as Anki's Future Due. Each due item is
  // { kind, dueAt } in milliseconds.
  function futureDue(dues, now, days) {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const kinds = [...new Set((Array.isArray(dues) ? dues : []).map((due) => due.kind))];
    const buckets = Array.from({ length: days }, (_, offset) => ({ offset, total: 0, kinds: Object.fromEntries(kinds.map((kind) => [kind, 0])) }));
    let backlog = 0;
    (Array.isArray(dues) ? dues : []).forEach((due) => {
      const at = Number(due?.dueAt) || 0;
      if (!at) return;
      if (at <= now) { backlog += 1; return; }
      const offset = Math.floor((new Date(at).setHours(0, 0, 0, 0) - start.getTime()) / DAY_MS + 0.5);
      if (offset < 0 || offset >= days) return;
      buckets[offset].total += 1;
      buckets[offset].kinds[due.kind] += 1;
    });
    const ahead = buckets.reduce((total, bucket) => total + bucket.total, 0);
    return {
      kinds,
      backlog,
      days: buckets,
      total: ahead,
      dueTomorrow: buckets[1]?.total || 0,
      average: ahead / days
    };
  }

  // Each section's items at the level, by state, from the snapshot's figures:
  // not started, learning, developing and known (mastered kana, strong words,
  // Known kanji, secure grammar).
  function itemStates(levelRow) {
    const row = levelRow || {};
    const kana = row.kana;
    const vocab = row.vocab;
    const kanji = row.kanji;
    const grammar = row.grammar;
    const sections = {};
    if (kana) {
      sections.kana = {
        notStarted: count(kana.total) - count(kana.seen),
        learning: count(kana.learning),
        developing: count(kana.developing),
        known: count(kana.mastered)
      };
    }
    if (vocab) {
      // The Skoura N5 deck: New, Learning, Young (developing) and Mature or
      // Known. A row from before the deck has no stages, only studied and
      // strong words from the old lessons.
      const staged = ["new", "learning", "young", "mature", "known"].reduce((total, stage) => total + count(vocab[stage]), 0);
      sections.vocab = staged && staged === count(vocab.total)
        ? { notStarted: count(vocab.new), learning: count(vocab.learning), developing: count(vocab.young), known: count(vocab.mature) + count(vocab.known) }
        : {
          notStarted: count(vocab.total) - count(vocab.met),
          learning: Math.max(0, count(vocab.met) - count(vocab.strong)),
          developing: 0,
          known: count(vocab.strong)
        };
    }
    if (kanji) {
      const stages = Array.isArray(kanji.stages) ? kanji.stages.map(count) : [];
      const sum = (from, to) => stages.slice(from, to).reduce((total, value) => total + value, 0);
      sections.kanji = stages.length
        ? { notStarted: count(stages[0]), learning: sum(1, 3), developing: sum(3, 5), known: count(kanji.known) }
        : { notStarted: count(kanji.notStarted), learning: count(kanji.learning), developing: 0, known: count(kanji.known) };
    }
    if (grammar) {
      sections.grammar = {
        notStarted: count(grammar.new),
        learning: count(grammar.learning),
        developing: count(grammar.developing),
        known: count(grammar.secure)
      };
    }
    const all = Object.fromEntries(STATES.map((state) => [state, Object.values(sections).reduce((total, section) => total + section[state], 0)]));
    return { sections, all, total: STATES.reduce((total, state) => total + all[state], 0) };
  }

  // How many seconds answers took over the last `days` days, in buckets
  // (under 1 s, 1 to 2 s, ...), and the median. Times are { at, ms }.
  function speed(times, now, days) {
    const from = now - days * DAY_MS;
    const held = (Array.isArray(times) ? times : [])
      .filter((row) => Number(row?.at) >= from && Number(row?.at) <= now + 60000 && Number(row?.ms) > 0)
      .map((row) => Number(row.ms))
      .sort((left, right) => left - right);
    const buckets = [...SPEED_BUCKETS, Infinity].map((upTo, index) => ({
      from: index ? SPEED_BUCKETS[index - 1] : 0,
      upTo,
      count: 0
    }));
    held.forEach((ms) => { buckets.find((bucket) => ms < bucket.upTo).count += 1; });
    const middle = held.length ? (held.length % 2 ? held[(held.length - 1) / 2] : (held[held.length / 2 - 1] + held[held.length / 2]) / 2) : null;
    return { buckets, answers: held.length, medianMs: middle };
  }

  // The known items of each day (mastered kana, strong words, Known kanji,
  // secure grammar) from the daily snapshot, and how many were added each of
  // the last `days` days. A day with no snapshot adds none; the first saved
  // day only sets where counting starts.
  //   snapshots: [{ dateKey, row }] with row as StudySnapshot.rowOn gives it
  const KNOWN_FIELD = Object.freeze({ kana: "mastered", vocab: "strong", kanji: "known", grammar: "secure" });
  function learned(snapshots, level, todayKey, days) {
    const keys = Array.from({ length: days }, (_, index) => insights.shiftDateKey(todayKey, index - days + 1));
    const series = emptySections(() => Array(days).fill(0));
    const ordered = (Array.isArray(snapshots) ? snapshots : []).filter((entry) => entry?.dateKey && entry.row)
      .sort((left, right) => (left.dateKey < right.dateKey ? -1 : 1));
    const position = new Map(keys.map((key, index) => [key, index]));
    let previous = null;
    ordered.forEach((entry) => {
      const figures = entry.row.levels?.[level] || {};
      const now = Object.fromEntries(SECTIONS.map((section) => [section, figures[section] ? count(figures[section][KNOWN_FIELD[section]]) : null]));
      const index = position.get(entry.dateKey);
      if (previous && index !== undefined) {
        SECTIONS.forEach((section) => {
          if (now[section] === null || previous[section] === null) return;
          series[section][index] += Math.max(0, now[section] - previous[section]);
        });
      }
      previous = Object.fromEntries(SECTIONS.map((section) => [section, now[section] ?? previous?.[section] ?? null]));
    });
    const totals = keys.map((_, index) => SECTIONS.reduce((total, section) => total + series[section][index], 0));
    const total = totals.reduce((sum, value) => sum + value, 0);
    return { keys, series, totals, total, average: total / days };
  }

  // The run of study days up to today (or up to yesterday, while today is
  // still open), and the longest run on record.
  function streak(rows, todayKey) {
    const days = new Set((Array.isArray(rows) ? rows : []).map((row) => row.dateKey).filter(Boolean));
    let current = 0;
    let key = days.has(todayKey) ? todayKey : insights.shiftDateKey(todayKey, -1);
    while (days.has(key)) {
      current += 1;
      key = insights.shiftDateKey(key, -1);
    }
    let best = 0;
    let run = 0;
    let previous = "";
    [...days].sort().forEach((day) => {
      run = previous && insights.shiftDateKey(previous, 1) === day ? run + 1 : 1;
      best = Math.max(best, run);
      previous = day;
    });
    return { current, best, studiedToday: days.has(todayKey) };
  }

  return Object.freeze({
    SECTIONS,
    RANGES,
    STATES,
    SPEED_BUCKETS,
    studyRows,
    today,
    daily,
    retention,
    hourly,
    rightWrong,
    futureDue,
    itemStates,
    speed,
    learned,
    streak
  });
});

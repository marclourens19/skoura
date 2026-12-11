(function initNotesFill(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.NotesFill = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  "use strict";

  // "Fill from my progress": the tasks a study plan could hold, from where
  // the learner stands in Skoura (notes-study-progress.js reads it). Nothing
  // here adds a task or changes a record: the plan shows the list with ticks
  // and adds only what the learner chooses.
  //
  //   suggest(progress, { today, examDate, rows }) ->
  //     { dated, why, items: [{ key, section, task, left, due, ref }] }
  //
  // Grammar gives one task per unit not finished (its lessons, then its
  // test); Kana one; Kanji and Vocab up to MAX_STEPS even steps to all of
  // them (none smaller than 20 kanji or 200 words); Reading the next few
  // fives of books (the shelf holds more than the exam needs); the Exam one
  // full practice exam. A task the plan already has (the same ref) is left
  // out.
  //
  // With an exam date still to come, the tasks are spread over the days up
  // to it: each section's steps evenly, kana early, the practice exam a
  // little before the exam (a quarter of the time, at most two weeks). With
  // no exam date, or one that has passed, they have no due dates.

  const STEPS = Object.freeze({ kanji: 20, vocab: 200, reading: 5 });
  const ROUND = Object.freeze({ kanji: 5, vocab: 50 });
  const MAX_STEPS = 4;
  const BOOK_STEPS = 3;
  const EXAM_GAP = 14;
  const ORDER = Object.freeze(["kana", "grammar", "kanji", "vocab", "reading", "exam"]);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DATE = /^\d{4}-\d{2}-\d{2}$/;

  const isDate = (value) => typeof value === "string" && DATE.test(value)
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  const utc = (date) => Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);
  const addDays = (date, days) => new Date(utc(date) + days * 86400000).toISOString().slice(0, 10);
  const whole = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);
  const number = (value) => value.toLocaleString("en");
  const plural = (count, one, many = `${one}s`) => `${number(count)} ${count === 1 ? one : many}`;

  // "3 Dec 2026".
  function dayText(time) {
    const date = new Date(time);
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  // Even steps from where the learner is to all of them, each rounded:
  // 40 of 103 known, steps of at least 20 -> 60, 80, 105... -> 60, 80, 103.
  function evenTargets(now, total, step, round) {
    const count = Math.min(MAX_STEPS, Math.ceil((total - now) / step));
    const list = [];
    for (let index = 1; index < count; index += 1) {
      const target = Math.round((now + ((total - now) * index) / count) / round) * round;
      if (target > (list[list.length - 1] ?? now) && target < total) list.push(target);
    }
    return [...list, total];
  }

  // The next few round numbers above where the learner is: 2 of 66 books
  // read, fives -> 5, 10, 15 (all of them once it is among the first few).
  function nextTargets(now, total, step) {
    const list = [];
    for (let next = (Math.floor(now / step) + 1) * step; next < total && list.length < BOOK_STEPS; next += step) list.push(next);
    if (list.length < BOOK_STEPS) list.push(total);
    return list;
  }

  function grammarItems(units) {
    const items = [];
    for (const unit of Array.isArray(units) ? units : []) {
      const left = whole(unit.lessons) - Math.min(whole(unit.lessons), whole(unit.done));
      const name = `Unit ${unit.number}`;
      if (left) {
        items.push({
          section: "grammar",
          task: `Finish ${name}: ${unit.title}`,
          left: `${plural(left, "lesson")} left`,
          ref: { type: "grammar-unit", id: unit.id, label: name }
        });
      } else if (unit.test && !unit.passed) {
        items.push({
          section: "grammar",
          task: `Pass the ${name} test`,
          left: "Lessons done, test not passed yet",
          ref: { type: "grammar-test", id: unit.id, label: `${name} test` }
        });
      }
    }
    return items;
  }

  function stepItems(section, figures, { have, task, last, left, type }) {
    const total = whole(figures?.total);
    const now = Math.min(total, whole(figures?.[have]));
    if (!total || now >= total) return [];
    const list = section === "reading" ? nextTargets(now, total, STEPS.reading) : evenTargets(now, total, STEPS[section], ROUND[section]);
    return list.map((target) => ({
      section,
      task: target === total ? last(total) : task(target),
      left: left(now),
      ref: { type, id: `${have}-${target}`, label: target === total ? `All ${number(total)}` : number(target) }
    }));
  }

  function candidates(progress) {
    const items = [];
    const kana = progress?.kana;
    if (whole(kana?.total) && whole(kana.mastered) < kana.total) {
      items.push({
        section: "kana",
        task: "Master all the kana",
        left: `${number(whole(kana.mastered))} of ${number(kana.total)} mastered`,
        ref: { type: "kana-row", id: "all", label: "All kana" }
      });
    }
    items.push(...grammarItems(progress?.grammar));
    items.push(...stepItems("kanji", progress?.kanji, {
      have: "known", type: "kanji",
      task: (target) => `Know ${number(target)} kanji`,
      last: (total) => `Know all ${number(total)} kanji`,
      left: (now) => (now ? `${number(now)} known so far` : "None known yet")
    }));
    items.push(...stepItems("vocab", progress?.vocab, {
      have: "strong", type: "word",
      task: (target) => `Get ${number(target)} words to mature`,
      last: (total) => `Get all ${number(total)} words to mature`,
      left: (now) => (now ? `${number(now)} mature so far` : "None mature yet")
    }));
    items.push(...stepItems("reading", progress?.reading, {
      have: "finished", type: "book",
      task: (target) => `Finish ${number(target)} books`,
      last: (total) => `Finish all ${number(total)} books`,
      left: (now) => (now ? `${plural(now, "book")} finished so far` : "None finished yet")
    }));
    const exam = progress?.exam;
    items.push({
      section: "exam",
      task: "Take a full practice exam",
      left: whole(exam?.taken)
        ? `Taken ${whole(exam.taken) === 1 ? "once" : `${number(exam.taken)} times`}, last on ${dayText(exam.lastAt)}`
        : "Not taken yet",
      ref: { type: "exam", id: "practice", label: "Practice exam" }
    });
    return items;
  }

  // Due dates over the days up to the exam: see the top of the file.
  function spread(items, today, examDate) {
    const span = daysBetween(today, examDate);
    const gap = Math.min(EXAM_GAP, Math.floor(span / 4));
    const end = Math.max(1, span - gap);
    const bySection = new Map();
    items.forEach((item) => bySection.set(item.section, [...(bySection.get(item.section) || []), item]));
    for (const [section, list] of bySection) {
      list.forEach((item, index) => {
        let offset;
        if (section === "exam") offset = end;
        else if (section === "kana") offset = Math.max(1, Math.ceil(end / 4));
        else offset = Math.max(1, Math.ceil(((index + 1) / list.length) * end));
        item.due = addDays(today, Math.min(offset, span));
      });
    }
  }

  function suggest(progress, { today, examDate = null, rows = [] } = {}) {
    if (!isDate(today)) throw new TypeError("Fill from my progress needs today's date.");
    const have = new Set((Array.isArray(rows) ? rows : []).filter((row) => row?.ref)
      .map((row) => `${row.ref.type}:${row.ref.id}`));
    const items = candidates(progress)
      .map((item) => ({ ...item, key: `${item.ref.type}:${item.ref.id}`, due: null }))
      .filter((item) => !have.has(item.key));
    let why = null;
    if (!isDate(examDate)) why = "no-date";
    else if (examDate <= today) why = "past";
    else spread(items, today, examDate);
    const rank = (item) => ORDER.indexOf(item.section);
    items.sort((a, b) => (why ? 0 : a.due.localeCompare(b.due)) || rank(a) - rank(b));
    return { dated: !why, why, items };
  }

  return Object.freeze({ suggest, evenTargets, nextTargets, STEPS, MAX_STEPS, EXAM_GAP });
});

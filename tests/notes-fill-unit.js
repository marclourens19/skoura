"use strict";

// "Fill from my progress": where the learner stands, read from seeded
// records (src/main/notes-study-progress.js), and the tasks suggested from
// it (src/shared/notes-fill.js): one per unfinished Grammar unit, kana,
// even steps of kanji and words, the next fives of books, one practice
// exam; spread over the days to the exam date, or undated when there is
// none or it has passed; never what the plan already has. Nothing here
// writes a record.

const assert = require("node:assert/strict");
const { studyProgress, KEYS } = require("../src/main/notes-study-progress");
const Fill = require("../src/shared/notes-fill");
const lessonsData = require("../src/shared/grammar-lessons-data");
const lessonsEngine = require("../src/shared/grammar-lessons-engine");

let checks = 0;
const check = (value, label) => { assert.ok(value, label); checks += 1; };
const same = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks += 1; };

// ---- Seeded records -------------------------------------------------------------------
const unitIds = new Set(lessonsData.UNITS.map((unit) => unit.id));
const path = lessonsEngine.loadLessons(lessonsData.LESSONS, { knownUnit: (id) => unitIds.has(id) });
const lessonsOf = (unit) => path.filter((lesson) => lesson.unit === unit).map((lesson) => lesson.id);
const [unit1, unit2, unit3] = lessonsData.UNITS.map((unit) => unit.id);
const done = (ids) => Object.fromEntries(ids.map((id) => [id, { completed: true, firstCompletedAt: 1 }]));
const lessons = {
  lessons: { ...done(lessonsOf(unit1)), ...done(lessonsOf(unit2)), ...done(lessonsOf(unit3).slice(0, 2)) },
  units: { [unit1]: { passed: true, firstPassedAt: 2 } }
};
const snapshot = {
  version: 1,
  days: {
    "2026-12-01": { levels: { N5: { kana: { total: 214, mastered: 100 }, kanji: { total: 103, known: 10 }, vocab: { total: 1261, strong: 50 } } }, account: {} },
    "2026-12-08": { levels: { N5: { kana: { total: 214, mastered: 214 }, kanji: { total: 103, known: 40 } } }, account: {} }
  }
};
const books = [
  { id: 300001, pages: 12, titlePage: true },
  { id: 300011, pages: 10 },
  { id: 300012, pages: 10 },
  { id: 100001, pages: 20 }
];
const reading = { 300001: { pagesRead: 11 }, 300011: { pagesRead: 10 }, 300012: { pagesRead: 9 }, 100001: { pagesRead: 20, titlePage: true } };
const exam = { version: 1, attempts: [{ paperId: "a", kind: "full", at: Date.UTC(2026, 11, 3, 12), rows: [] }, { paperId: "a", kind: "vocabulary", at: 5, rows: [] }] };
const data = {
  [KEYS.lessons]: JSON.stringify(lessons),
  [KEYS.snapshot]: JSON.stringify(snapshot),
  [KEYS.reading]: JSON.stringify(reading),
  [KEYS.exam]: JSON.stringify(exam),
  "some-other-record": "{}"
};
const before = JSON.stringify(data);

// ---- Where the learner stands -----------------------------------------------------------
const progress = studyProgress({ data, books });
check(progress.ok, "the progress reads");
same(progress.grammar.length, lessonsData.UNITS.length, "every Grammar unit, in order");
same(progress.grammar.slice(0, 3).map((unit) => [unit.number, unit.done === unit.lessons, unit.passed]),
  [[1, true, true], [2, true, false], [3, false, false]], "lessons and tests, unit by unit");
same(progress.grammar[2].done, 2, "a unit's lessons done");
same(progress.kana, { total: 214, mastered: 214 }, "kana from the newest snapshot row");
same(progress.kanji, { total: 103, known: 40 }, "kanji from the newest row");
same(progress.vocab, { total: 1261, strong: 50 }, "a section the newest row lacks comes from the one before");
same(progress.reading, { total: 4, finished: 3 }, "books read to the end (a remade book's old record counts its title page)");
same(progress.exam.taken, 1, "only full practice exams count");
check(JSON.stringify(data) === before, "reading changes no record");

const empty = studyProgress({});
check(empty.ok && empty.kana === null && empty.kanji === null && empty.vocab === null && empty.reading === null, "nothing recorded: those sections are null");
same(empty.exam, { taken: 0, lastAt: 0 }, "no exams taken");
same(empty.grammar.every((unit) => unit.done === 0 && !unit.passed), true, "no lessons done");
const broken = studyProgress({ data: { [KEYS.lessons]: "{not json", [KEYS.snapshot]: "[]", [KEYS.exam]: "7" }, books: "nope" });
check(broken.ok && broken.kana === null && broken.reading === null && broken.exam.taken === 0, "broken records read as nothing");

// ---- The suggestions, spread to the exam ------------------------------------------------
const today = "2026-12-09";
const exam5July = "2027-07-05";
const result = Fill.suggest(progress, { today, examDate: exam5July });
const tasks = result.items.map((item) => item.task);
check(result.dated && result.why === null, "an exam date to come: the tasks have dates");
check(!tasks.includes("Master all the kana"), "kana all mastered: nothing for kana");
check(!tasks.some((task) => /Unit 1\b/.test(task)), "a passed unit: nothing for it");
check(tasks.includes("Pass the Unit 2 test"), "lessons done but test not passed: pass the test");
check(tasks.includes(`Finish Unit 3: ${lessonsData.UNITS[2].title}`), "lessons left: finish the unit");
same(result.items.find((item) => item.task.startsWith("Finish Unit 3")).left, `${lessonsOf(unit3).length - 2} lessons left`, "how many lessons are left");
same(result.items.filter((item) => item.section === "grammar").length, lessonsData.UNITS.length - 1, "one task per unit not finished");
same(result.items.filter((item) => item.section === "kanji").map((item) => item.task), ["Know 55 kanji", "Know 70 kanji", "Know 85 kanji", "Know all 103 kanji"], "kanji in even steps to all of them");
same(result.items.find((item) => item.section === "kanji").left, "40 known so far", "what's known so far");
same(result.items.filter((item) => item.section === "vocab").map((item) => item.task), ["Get 350 words to mature", "Get 650 words to mature", "Get 950 words to mature", "Get all 1,261 words to mature"], "words in even steps");
same(result.items.filter((item) => item.section === "reading").map((item) => item.task), ["Finish all 4 books"], "books: the rest, when fewer than five are left");
const practice = result.items.find((item) => item.section === "exam");
same(practice.task, "Take a full practice exam", "one practice exam");
check(/^Taken once, last on 3 Dec 2026$/.test(practice.left), `when it was last taken (${practice.left})`);
same(practice.due, "2027-06-21", "the practice exam two weeks before the exam");
check(result.items.every((item) => item.due > today && item.due < exam5July), "every date between today and the exam");
const dues = result.items.map((item) => item.due);
same(dues, [...dues].sort(), "in date order");
same(result.items.filter((item) => item.section === "grammar").map((item) => item.due), [...result.items.filter((item) => item.section === "grammar").map((item) => item.due)].sort(), "units in course order over the weeks");
check(new Set(result.items.map((item) => item.key)).size === result.items.length, "every suggestion is different");
check(result.items.every((item) => item.ref && item.ref.type && item.ref.id && item.ref.label), "each one remembers what it stands for");

// Kana left: a task early on.
const kanaLeft = Fill.suggest({ ...progress, kana: { total: 214, mastered: 180 } }, { today, examDate: exam5July });
const kana = kanaLeft.items.find((item) => item.section === "kana");
same([kana.task, kana.left], ["Master all the kana", "180 of 214 mastered"], "kana not all mastered");
check(kana.due < "2027-02-15", `kana early on (${kana.due})`);

// A short time left: the practice exam a quarter of the way from the end.
const soon = Fill.suggest(progress, { today, examDate: "2026-12-29" });
same(soon.items.find((item) => item.section === "exam").due, "2026-12-24", "20 days left: the practice exam 5 days before");
const tomorrow = Fill.suggest(progress, { today, examDate: "2026-12-10" });
check(tomorrow.items.every((item) => item.due === "2026-12-10"), "the exam tomorrow: everything due tomorrow");

// ---- No exam date, and one that has passed ----------------------------------------------
const none = Fill.suggest(progress, { today });
check(!none.dated && none.why === "no-date", "no exam date: said so");
check(none.items.every((item) => item.due === null), "and no due dates");
same(none.items.length, result.items.length, "the same tasks");
same(none.items[0].section, "grammar", "in section order");
const past = Fill.suggest(progress, { today, examDate: "2026-11-01" });
check(!past.dated && past.why === "past" && past.items.every((item) => item.due === null), "an exam date that has passed: no due dates");
const onTheDay = Fill.suggest(progress, { today, examDate: today });
check(onTheDay.why === "past", "an exam today counts as passed");

// ---- Never what the plan already has -----------------------------------------------------
const rows = [
  { id: "a", task: "anything", ref: { type: "grammar-test", id: unit2, label: "Unit 2 test" } },
  { id: "b", task: "Practice", ref: { type: "exam", id: "practice", label: "Practice exam" } },
  { id: "c", task: "No ref", ref: null }
];
const again = Fill.suggest(progress, { today, examDate: exam5July, rows });
check(!again.items.some((item) => item.key === `grammar-test:${unit2}` || item.key === "exam:practice"), "a task already in the plan isn't suggested again");
same(again.items.length, result.items.length - 2, "the rest still are");

// Everything done: nothing but the practice exam, which can always be taken.
const finished = Fill.suggest({
  grammar: progress.grammar.map((unit) => ({ ...unit, done: unit.lessons, passed: true })),
  kana: { total: 2, mastered: 2 }, kanji: { total: 3, known: 3 }, vocab: { total: 4, strong: 4 },
  reading: { total: 5, finished: 5 }, exam: { taken: 3, lastAt: Date.UTC(2026, 10, 1, 12) }
}, { today, examDate: exam5July });
same(finished.items.map((item) => item.task), ["Take a full practice exam"], "all done: only a practice exam");
same(finished.items[0].left, "Taken 3 times, last on 1 Nov 2026", "taken three times");
same(Fill.suggest(progress, { today, examDate: exam5July, rows: [...rows, ...result.items.map((item, index) => ({ id: `x${index}`, ref: item.ref }))] }).items, [], "all suggested already: nothing");

assert.throws(() => Fill.suggest(progress, {}), /today/, "today is needed");
checks += 1;

// The steps.
same(Fill.evenTargets(0, 103, 20, 5), [25, 50, 75, 103], "kanji from none");
same(Fill.evenTargets(95, 103, 20, 5), [103], "a few left: one step");
same(Fill.nextTargets(2, 66, 5), [5, 10, 15], "books: the next three fives");
same(Fill.nextTargets(63, 66, 5), [65, 66], "near the end: the rest");

process.stdout.write(`Notes fill tests passed (${checks} checks).\n`);

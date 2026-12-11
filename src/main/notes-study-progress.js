"use strict";

// Where the learner stands in each section, for a study plan's "Fill from
// my progress". Read from Skoura's own records and never changed here:
//
//   Grammar   the lessons and unit tests (japanese-grammar-lessons-v1),
//             unit by unit, in the course's order
//   Kana, Kanji, Vocab
//             the latest row of the daily progress snapshot
//             (skoura-daily-snapshot-v1): kana mastered, kanji known, and
//             words Mature or Known in the Skoura deck
//   Reading   the books on the shelf (the reading library's catalogue) and
//             how far each was read (skoura-reading-progress-v1)
//   Exam      the full practice exams taken (skoura-n5-exam-v1)
//
// A section with nothing to read is null, never a guess.

const lessonsEngine = require("../shared/grammar-lessons-engine");
// The course without its lessons' pages (built by
// scripts/build-grammar-lessons.js), so starting Skoura doesn't load them.
const lessonsSummary = require("../shared/grammar-lessons-summary");

const KEYS = Object.freeze({
  lessons: "japanese-grammar-lessons-v1",
  snapshot: "skoura-daily-snapshot-v1",
  reading: "skoura-reading-progress-v1",
  exam: "skoura-n5-exam-v1"
});
const LEVEL = "N5";
// Books 300001 to 300010 were remade with a title page in front: a record
// saved before then counts one page fewer (as on the Reading shelf).
const REMADE_WITH_TITLE_PAGE = Object.freeze({ from: 300001, to: 300010 });

// In unlock order, as the engine's loadLessons gives them.
const path = [...lessonsSummary.LESSONS].sort((left, right) => left.order - right.order);

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const whole = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
};

// A record from the data file, whose values are kept as JSON text.
function record(data, key) {
  try {
    const raw = isObject(data) ? data[key] : null;
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

// Every unit, in order: its lessons and how many are done, and its test.
function grammar(data) {
  const progress = lessonsEngine.normaliseProgress(record(data, KEYS.lessons));
  return lessonsSummary.UNITS.map((unit, index) => {
    const lessons = path.filter((lesson) => lesson.unit === unit.id);
    return {
      id: unit.id,
      number: index + 1,
      title: unit.title,
      lessons: lessons.length,
      done: lessons.filter((lesson) => progress.lessons[lesson.id]?.completed).length,
      test: lessonsSummary.UNIT_QUESTIONS[unit.id] > 0,
      passed: Boolean(progress.units[unit.id]?.passed)
    };
  }).filter((unit) => unit.lessons > 0);
}

// The newest snapshot figures of each section at N5.
function snapshot(data) {
  const saved = record(data, KEYS.snapshot);
  const days = isObject(saved?.days) ? saved.days : {};
  const found = { kana: null, kanji: null, vocab: null };
  for (const date of Object.keys(days).sort().reverse()) {
    const row = days[date]?.levels?.[LEVEL];
    if (!isObject(row)) continue;
    for (const section of Object.keys(found)) {
      if (!found[section] && isObject(row[section]) && whole(row[section].total)) found[section] = row[section];
    }
    if (Object.values(found).every(Boolean)) break;
  }
  const total = (figures) => whole(figures.total);
  const most = (figures, value) => Math.min(total(figures), whole(value));
  return {
    kana: found.kana && { total: total(found.kana), mastered: most(found.kana, found.kana.mastered) },
    kanji: found.kanji && { total: total(found.kanji), known: most(found.kanji, found.kanji.known) },
    vocab: found.vocab && { total: total(found.vocab), strong: most(found.vocab, found.vocab.strong) }
  };
}

// The shelf's books and how many were read to the end.
function reading(data, books) {
  if (!Array.isArray(books) || !books.length) return null;
  const records = record(data, KEYS.reading) || {};
  let finished = 0;
  for (const book of books) {
    const saved = records[book.id];
    if (!isObject(saved) || !whole(book.pages)) continue;
    let pagesRead = whole(saved.pagesRead);
    const remade = book.id >= REMADE_WITH_TITLE_PAGE.from && book.id <= REMADE_WITH_TITLE_PAGE.to;
    if (pagesRead && remade && book.titlePage && saved.titlePage !== true) pagesRead += 1;
    if (pagesRead >= book.pages) finished += 1;
  }
  return { total: books.length, finished };
}

// The full practice exams taken, and when the last one was.
function exam(data) {
  const saved = record(data, KEYS.exam);
  const full = (Array.isArray(saved?.attempts) ? saved.attempts : [])
    .filter((attempt) => isObject(attempt) && attempt.kind === "full" && whole(attempt.at));
  return { taken: full.length, lastAt: full.length ? Math.max(...full.map((attempt) => whole(attempt.at))) : 0 };
}

function studyProgress({ data = null, books = null } = {}) {
  return { ok: true, grammar: grammar(data), ...snapshot(data), reading: reading(data, books), exam: exam(data) };
}

module.exports = { KEYS, studyProgress };

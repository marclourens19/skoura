"use strict";

// Today draws its Vocab and Kanji lines from src/shared/today-summary.js
// (scripts/build-today-summary.js), without loading either section. This
// checks the summary gives exactly what the full courses give: the deck's
// cards and Kanji's daily plan, for many learners at random points, and that
// the deck's settings are read as Vocab Home's cog saves them.

const assert = require("node:assert/strict");
const { spawnSync } = require("child_process");
const path = require("path");
const summary = require("../src/shared/today-summary");
const course = require("../src/shared/vocab-course");
const deckCards = require("../src/shared/vocab-deck-cards");
const vocabSrs = require("../src/shared/vocab-srs");
const kanji = require("../src/shared/kanji-foundation-data");
const kanjiSrs = require("../src/shared/kanji-srs");

const built = spawnSync(process.execPath, [path.join(__dirname, "..", "scripts", "build-today-summary.js"), "--check"], { encoding: "utf8" });
assert.equal(built.status, 0, `the committed summary is up to date: ${built.stderr}`);

// ---- The deck ------------------------------------------------------------------------
const deckWords = new Set();
course.LESSONS.forEach((lesson) => lesson.words.forEach((id) => { if (course.wordById(id)) deckWords.add(id); }));
const cardIds = [...deckWords].filter((id) => deckCards.cardFor(id));
assert.deepEqual(summary.VOCAB_CARD_IDS, cardIds, "the deck's cards, in course order");
assert.ok(cardIds.length > 1000);

// The cog's settings: each picked from its choices, or its default.
assert.deepEqual(vocabSrs.deckSettings(null), { newPerDay: 10, maxReviews: 9999, retention: 0.9, autoplay: true, cardFont: "rounded" });
assert.deepEqual(vocabSrs.deckSettings({ newPerDay: "20", maxReviews: 200, retention: 0.85, autoplay: false, cardFont: "mincho" }),
  { newPerDay: 20, maxReviews: 200, retention: 0.85, autoplay: false, cardFont: "mincho" });
assert.deepEqual(vocabSrs.deckSettings({ newPerDay: 7, maxReviews: -1, retention: 2, autoplay: "yes", cardFont: "comic" }),
  { newPerDay: 10, maxReviews: 9999, retention: 0.9, autoplay: true, cardFont: "rounded" });

// ---- Kanji's plan ---------------------------------------------------------------------
const fullCourse = kanjiSrs.courseFor(kanji.ENTRIES);
assert.deepEqual(summary.KANJI_ITEMS.map((item) => item.id), fullCourse.items.map((item) => item.id), "Kanji's course, in teaching order");

// A learner part way through: every item before a random point learned at a
// random stage, some due, some lessons done today, some opened ahead.
let seed = 20261210;
const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 10, 9);
function learner() {
  const srs = kanjiSrs.emptySrs();
  const reached = Math.floor(random() * fullCourse.items.length);
  fullCourse.items.slice(0, reached).forEach((item) => {
    if (random() < 0.1) return;
    const stage = 1 + Math.floor(random() * 9);
    srs.items[item.id] = { stage, dueAt: stage >= 9 ? 0 : now + Math.round((random() - 0.4) * 10 * DAY), learnedAt: now - 30 * DAY };
  });
  fullCourse.items.slice(reached, reached + 5).forEach((item) => { if (random() < 0.3) srs.opened[item.id] = true; });
  srs.log[kanjiSrs.dateKey(now)] = { reviews: 0, correct: 0, lessons: Math.floor(random() * 20), ms: 0 };
  if (random() < 0.05) srs.vacationSince = now - DAY;
  srs.levelReached = Math.floor(random() * 3);
  return kanjiSrs.normaliseSrs(srs);
}
const clone = (value) => JSON.parse(JSON.stringify(value));
for (let index = 0; index < 300; index += 1) {
  const srs = learner();
  const fromSummary = clone(srs);
  const fromCourse = clone(srs);
  assert.deepEqual(kanjiSrs.todaysPlan({ items: summary.KANJI_ITEMS }, fromSummary, now), kanjiSrs.todaysPlan(fullCourse, fromCourse, now), `learner ${index}: the same plan`);
  // The plan notes what it opened and how far the learner reached alike.
  assert.deepEqual(fromSummary, fromCourse, `learner ${index}: the same record after`);
}

console.log("Today summary unit tests passed.");

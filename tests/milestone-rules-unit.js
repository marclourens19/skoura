"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const catalogue = require("../src/shared/milestone-catalogue");
const achievements = require("../src/shared/achievements");
const ledger = require("../src/shared/milestone-ledger");
const kanaData = require("../src/shared/kana-data");
const kanaMastery = require("../src/shared/kana-mastery");

const { entries } = catalogue;
const expectedBySession = {
  4: 7, 5: 10, 6: 13, 7: 27, 8: 11, 10: 5,
  11: 1, 12: 1, 13: 1, 14: 1, 15: 1, 16: 1, 17: 1, 18: 1,
  19: 1, 20: 1, 21: 1, 22: 1, 23: 1, 24: 1, 25: 1, 26: 2, 27: 8
};
// 16 is the deck's eight Vocab milestones and the Unit 7
// content entry; 27 is Reading's eight.
expectedBySession[16] = 9;
assert.equal(entries.length, 106);
assert.equal(new Set(entries.map((entry) => entry.id)).size, 106);
assert.equal(new Set(entries.map((entry) => entry.reference)).size, 106);
assert.equal(new Set(entries.map(({ section, family, tier }) => `${section}:${family}:${tier}`)).size, 106);

const bySession = {};
for (const entry of entries) {
  assert.match(entry.reference, /^(KA|VO|KJ|GR|RD|N5)\d{3}$/);
  assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(entry.title && entry.family && entry.contentVersion && entry.ruleVersion > 0);
  assert.ok(Number.isInteger(entry.tier) && entry.tier > 0);
  assert.equal(achievements.GROUP_LEVELS[entry.section], "N5");
  assert.equal(achievements.levelOf(entry.id), entry.level);
  assert.equal(catalogue.find(entry.id), catalogue.forReference(entry.reference));
  bySession[entry.deliverySession] = (bySession[entry.deliverySession] || 0) + 1;
}
assert.deepEqual(bySession, expectedBySession);
assert.equal(achievements.GROUP_LEVELS.consistency, null);
assert.equal(achievements.GROUP_LEVELS.journey, "N5");
assert.equal(catalogue.forReference("N5006").section, "journey");

const active = [
  "vowel-foundation", "hiragana-core", "hiragana-complete",
  "kana-katakana-vowels", "kana-katakana-core", "katakana-complete", "kana-both-scripts",
  "kana-focus-recovery",
  "vocab-deck-first-card", "vocab-deck-week", "vocab-mature-50", "vocab-mature-100", "vocab-mature-250",
  "vocab-mature-500", "vocab-mature-1000", "vocab-deck-known-all", "kanji-first-five", "kanji-first-twenty-five",
  "kanji-first-fifty", "kanji-first-seventy-five", "kanji-foundation-complete", "kanji-course-finished",
  "kanji-first-finished", "kanji-level-1-passed", "kanji-level-2-passed", "kanji-level-3-passed",
  "kanji-level-4-passed", "kanji-level-5-passed", "kanji-first-review-session", "kanji-lapse-recovery",
  "grammar-first-lesson-passed", "grammar-one-secure", "grammar-ten-secure",
  "grammar-twenty-five-secure", "grammar-fifty-secure", "grammar-hundred-secure", "grammar-foundation-secure",
  ...Array.from({ length: 18 }, (_, index) => `grammar-unit-${index + 1}-passed`),
  "grammar-all-lessons-completed", "grammar-three-fixed-papers", "grammar-weak-points-rebuilt",
  "reading-first-book", "reading-five-books", "reading-ten-books", "reading-twenty-five-books",
  "reading-five-level-s", "reading-first-level-zero", "reading-five-level-zero", "reading-first-level-one",
  "n5-first-kana-session", "n5-first-vocab-session", "n5-first-kanji-session", "n5-first-grammar-session",
  "n5-four-sections-started", "n5-study-days-5", "n5-study-days-15", "n5-study-days-30",
  "n5-study-days-60", "n5-study-days-100", "n5-balanced-week", "n5-returned-to-study"
];
const retired = [
  "under-two-seconds", "vocab-quarter", "vocab-half", "vocab-kitchen", "vocab-genki",
  "grammar-first-round", "grammar-first-repair", "grammar-first-point",
  "grammar-five-examples", "grammar-solid-ten", "grammar-notebook-twenty-five",
  // Retired with the old Vocab lessons.
  "vocab-retained-10", "vocab-first-50", "vocab-retained-100", "vocab-retained-250",
  "vocab-retained-500", "vocab-retained-750", "vocab-retained-1000", "vocab-complete",
  "vocab-first-lesson-completed", "vocab-unit-1-completed", "vocab-delayed-recall"
];
const evaluated = achievements.evaluateAchievements({
  consistency: { studyDays: 500, totalSessions: 1500 },
  grammar: { entries: 25, secure: 9, total: 148 },
  vocab: { studied: 1261, mature: 300, known: 10, total: 1261, bestRun: 9 }
});
assert.deepEqual(evaluated.filter((row) => row.level === "N5").map((row) => row.id), active);
assert.deepEqual(entries.filter((row) => row.status === "released").map((row) => row.id).sort(), [...active].sort());
for (const kind of ["derive", "track", "content"]) {
  const pendingCount = { derive: 0, track: 0, content: 17 }[kind];
  assert.equal(entries.filter((entry) => entry.status === "planned" && entry.readiness === kind).length, pendingCount);
}
assert.equal(evaluated.find((row) => row.id === "grammar-ten-secure").unlocked, false);
assert.equal(achievements.evaluateAchievements({ grammar: { secure: 10, total: 148 } })
  .find((row) => row.id === "grammar-ten-secure").unlocked, true);
assert.equal(evaluated.find((row) => row.id === "vocab-mature-250").unlocked, true);
assert.equal(evaluated.find((row) => row.id === "vocab-mature-500").unlocked, false);
assert.equal(evaluated.find((row) => row.id === "vocab-deck-known-all").unlocked, false);

const stamps = Object.fromEntries([...retired, ...active, "unknown", "consistency-first-five"]
  .map((id, order) => [id, { at: order + 1, estimated: false, basis: "recorded" }]));
assert.deepEqual(achievements.retiredHistory(stamps, "N5").map((row) => row.id), [...retired].reverse());
assert.deepEqual(achievements.retiredHistory(stamps, "N4"), []);
assert.deepEqual(achievements.retiredHistory({}, "N5"), []);
assert.equal(achievements.retiredHistory(stamps, "N5").at(-1).stamp, stamps["under-two-seconds"]);

// Exercise the real Kana mastery rule through the award evaluator.
const readyKana = Object.freeze({
  attempts: 20, correct: 18, recent: "0111111111", totalResponseMs: 20 * 1999,
  correctDays: ["2026-10-01", "2026-10-03", "2026-10-06", "2026-10-08"]
});
const { HIRAGANA, KATAKANA, ALL_KANA, kanaKey } = kanaData;
const rowsFor = (list) => Object.fromEntries(list.map((kana) => [kanaKey(kana), readyKana]));
const evaluateKana = (kanaProgress, api = achievements) =>
  api.evaluateAchievements({ kanaProgress }).filter((row) => row.group === "kana");
const award = (id, progress, api) => evaluateKana(progress, api).find((row) => row.id === id);
const vowels = (list, forms) => list.filter((kana) => forms.includes(kana.character));
const hiraganaVowels = vowels(HIRAGANA, [..."あいうえお"]);
const katakanaVowels = vowels(KATAKANA, [..."アイウエオ"]);
const basic = (list) => list.filter((kana) => kana.category === "basic");
for (const [id, cohort, total] of [
  ["vowel-foundation", hiraganaVowels, 5],
  ["hiragana-core", basic(HIRAGANA), 46],
  ["hiragana-complete", HIRAGANA, 104],
  ["kana-katakana-vowels", katakanaVowels, 5],
  ["kana-katakana-core", basic(KATAKANA), 46],
  ["katakana-complete", KATAKANA, 104],
  ["kana-both-scripts", ALL_KANA, 208]
]) {
  assert.equal(award(id, rowsFor(cohort)).target, total, id);
  assert.equal(award(id, rowsFor(cohort)).unlocked, true, id);
  const oneMissing = award(id, rowsFor(cohort.slice(1)));
  assert.equal(oneMissing.current, total - 1, id);
  assert.equal(oneMissing.unlocked, false, id);
}
assert.equal(award("kana-katakana-vowels", rowsFor(HIRAGANA)).current, 0);
assert.equal(award("vowel-foundation", rowsFor(KATAKANA)).current, 0);
assert.equal(award("kana-both-scripts", { ...rowsFor(HIRAGANA), "hiragana:ゕ": readyKana, "a": readyKana }).current, 104);
assert.match(award("vowel-foundation", {}).description, /90%/);
assert.doesNotMatch(award("hiragana-complete", {}).description, /small kana/i);

for (const [failure, belowMastery] of [
  ["19 attempts", { attempts: 19, totalResponseMs: 19 * 1999 }],
  ["below 90% overall", { correct: 17 }],
  ["fewer than ten recent answers", { recent: "111111111" }],
  ["eight recent correct answers", { recent: "0011111111" }],
  ["three distinct days despite a duplicated date", { correctDays: ["2026-10-01", "2026-10-01", "2026-10-06", "2026-10-08"] }],
  ["six-day span", { correctDays: ["2026-10-01", "2026-10-03", "2026-10-06", "2026-10-07"] }],
  ["2,000 ms average", { totalResponseMs: 20 * 2000 }]
]) {
  const incomplete = { ...rowsFor(katakanaVowels), "katakana:ア": { ...readyKana, ...belowMastery } };
  assert.equal(award("kana-katakana-vowels", incomplete).current, 4, failure);
  assert.equal(award("kana-katakana-vowels", incomplete).unlocked, false, failure);
}

// Load the browser module with a duplicate entry and a missing script to
// verify that malformed course data cannot inflate targets or award an empty set.
const patchedCourse = { ...kanaData, ALL_KANA: [...HIRAGANA, HIRAGANA[0]] };
const context = { KanaData: patchedCourse, KanaMastery: kanaMastery, MilestoneCatalogue: catalogue };
vm.runInNewContext(fs.readFileSync(require.resolve("../src/shared/achievements"), "utf8"), context);
assert.equal(award("hiragana-complete", rowsFor(HIRAGANA), context.Achievements).current, 104);
assert.equal(award("hiragana-complete", rowsFor(HIRAGANA), context.Achievements).target, 104);
for (const id of ["kana-katakana-vowels", "kana-katakana-core", "katakana-complete", "kana-both-scripts"]) {
  const unavailable = award(id, rowsFor(HIRAGANA), context.Achievements);
  assert.equal(unavailable.target, 0, id);
  assert.equal(unavailable.unlocked, false, id);
}

const mastered = evaluateKana(rowsFor(ALL_KANA));
const firstCheck = ledger.record({ version: 1, checked: { kana: 1 }, earned: {} }, mastered, { now: 2, available: ["kana"] });
assert.equal(firstCheck.added.length, 7);
assert.equal(firstCheck.record.earned["kana-both-scripts"].estimated, true, "backfill must use On or before");
const persisted = JSON.parse(JSON.stringify(firstCheck.record));
const lapsed = ledger.record(persisted, evaluateKana({}), { now: 3, available: ["kana"] });
const restored = ledger.record(lapsed.record, mastered, { now: 4, available: ["kana"] });
assert.deepEqual(restored.added, []);
assert.deepEqual(restored.record.earned, persisted.earned);
// A Reading milestone needs enough books on the shelf. Once the shelf is
// known, too few books (none at Level 0 or 1 since Tadoku's books left in
// 0.2.3) make it unavailable: target 0, never recorded. Before the shelf has
// loaded, the plain goal stands; an award already earned is kept.
const readingRows = (reading) => Object.fromEntries(achievements.evaluateAchievements({ reading })
  .filter((row) => row.group === "reading").map((row) => [row.id, row]));
const finishedTwo = { finished: 2, finishedByLevel: { S: 2 } };
assert.equal(readingRows(finishedTwo)["reading-first-level-zero"].target, 1, "unknown shelf: the plain goal");
const smallShelf = readingRows({ ...finishedTwo, shelf: { total: 28, byLevel: { S: 10, 0: 0, 1: 0, beginner: 15, ungraded: 3 } } });
for (const id of ["reading-first-level-zero", "reading-five-level-zero", "reading-first-level-one"]) {
  assert.equal(smallShelf[id].target, 0, id);
  assert.equal(smallShelf[id].unlocked, false, id);
}
assert.equal(smallShelf["reading-five-level-s"].target, 5);
assert.equal(smallShelf["reading-twenty-five-books"].target, 25, "28 books are enough for 25");
assert.equal(smallShelf["reading-first-book"].unlocked, true);
const fewBooks = readingRows({ ...finishedTwo, shelf: { total: 20, byLevel: { S: 4, 0: 3, 1: 1 } } });
assert.equal(fewBooks["reading-twenty-five-books"].target, 0, "not 25 books on the shelf");
assert.equal(fewBooks["reading-five-level-s"].target, 0, "not 5 Starter books");
assert.equal(fewBooks["reading-first-level-zero"].target, 1);
assert.equal(fewBooks["reading-five-level-zero"].target, 0);
const earnedBefore = ledger.record({ version: 1, checked: { reading: 1 }, earned: {} },
  achievements.evaluateAchievements({ reading: { finished: 1, finishedByLevel: { 0: 1 } } }).filter((row) => row.target > 0),
  { now: 5, available: ["reading"] });
assert.ok(earnedBefore.record.earned["reading-first-level-zero"], "earned while Level 1 books existed");
const afterRemoval = ledger.record(earnedBefore.record,
  achievements.evaluateAchievements({ reading: { finished: 0, finishedByLevel: {}, shelf: { total: 28, byLevel: { S: 10 } } } })
    .filter((row) => row.target > 0), { now: 6, available: ["reading"] });
assert.deepEqual(afterRemoval.record.earned["reading-first-level-zero"], earnedBefore.record.earned["reading-first-level-zero"],
  "an award earned before the books left stays");
console.log("Milestone catalogue and rule tests passed.");

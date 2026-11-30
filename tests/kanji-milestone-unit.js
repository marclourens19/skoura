"use strict";

const assert = require("node:assert/strict");
const kanji = require("../src/shared/kanji-foundation-data");
const srs = require("../src/shared/kanji-srs");
const achievements = require("../src/shared/achievements");
const ledger = require("../src/shared/milestone-ledger");

const course = srs.courseFor(kanji.ENTRIES);
const characters = course.items.filter((item) => item.type === "kanji");
const otherItems = course.items.filter((item) => item.type !== "kanji");
const evaluate = (record, cohort = course) => achievements.evaluateAchievements({
  kanji: srs.milestoneProgress(cohort, record)
}).filter((award) => award.group === "kanji");
const award = (record, id, cohort) => evaluate(record, cohort).find((row) => row.id === id);
const mark = (record, items, stage, meta = {}) => {
  for (const item of items) record.items[item.id] = { stage, ...meta };
};
assert.equal(course.items.length, 426);
assert.equal(characters.length, 104);
assert.equal(evaluate(srs.emptySrs()).length, 14);

{
  const record = srs.emptySrs();
  mark(record, otherItems, 9);
  mark(record, characters, 4);
  assert.equal(award(record, "kanji-first-five").current, 0);
  assert.equal(award(record, "kanji-first-finished").unlocked, false);
  assert.equal(award(record, "kanji-foundation-complete").target, 104);
  for (const [id, count] of [
    ["kanji-first-five", 5], ["kanji-first-twenty-five", 25], ["kanji-first-fifty", 50],
    ["kanji-first-seventy-five", 75], ["kanji-foundation-complete", 104]
  ]) {
    mark(record, characters.slice(0, count - 1), 5);
    assert.equal(award(record, id).current, count - 1, id);
    assert.equal(award(record, id).unlocked, false, id);
    mark(record, characters.slice(count - 1, count), 5);
    assert.equal(award(record, id).unlocked, true, id);
  }
  mark(record, characters, 8);
  assert.equal(award(record, "kanji-first-finished").current, 0);
  mark(record, characters.slice(0, 1), 9);
  assert.equal(award(record, "kanji-first-finished").unlocked, true);
  assert.equal(award(record, "kanji-course-finished").unlocked, false);
  mark(record, characters, 9);
  mark(record, otherItems.slice(-1), 8);
  assert.equal(award(record, "kanji-course-finished").current, 425);
  assert.equal(award(record, "kanji-course-finished").target, 426);
  assert.equal(award(record, "kanji-course-finished").unlocked, false);
  mark(record, otherItems.slice(-1), 9);
  assert.equal(award(record, "kanji-course-finished").unlocked, true);
}

for (const [level, threshold] of [18, 18, 18, 20, 20].entries()) {
  const id = `kanji-level-${level + 1}-passed`;
  const record = srs.emptySrs();
  const levelKanji = characters.filter((item) => item.level === level + 1);
  mark(record, otherItems, 5);
  mark(record, levelKanji.slice(0, threshold - 1), 5);
  mark(record, levelKanji.slice(threshold - 1, threshold), 4);
  assert.equal(award(record, id).target, threshold, id);
  assert.equal(award(record, id).current, threshold - 1, id);
  assert.equal(award(record, id).unlocked, false, id);
  mark(record, levelKanji.slice(threshold - 1, threshold), 5);
  assert.equal(award(record, id).unlocked, true, id);
  mark(record, levelKanji.slice(threshold - 1, threshold), 3, { knownAt: 100 });
  assert.equal(award(record, id).unlocked, true, `${id} uses the course's lifetime pass evidence`);
  assert.equal(srs.milestoneProgress(course, record).known, threshold - 1);
}
for (const id of ["kanji-foundation-complete", "kanji-first-finished", "kanji-course-finished",
  "kanji-first-review-session", "kanji-first-seventy-five", ...[1, 2, 3, 4, 5].map((n) => `kanji-level-${n}-passed`)]) {
  assert.equal(award(srs.emptySrs(), id, { items: [] }).target, 0, id);
  assert.equal(award(srs.emptySrs(), id, { items: [] }).unlocked, false, id);
}

{
  const record = srs.emptySrs();
  const [first, second] = characters;
  record.log["2026-11-20"] = { reviews: 12, correct: 12, lessons: 0 };
  assert.equal(award(record, "kanji-first-review-session").unlocked, false, "The old daily count cannot prove a finished session");
  assert.equal(srs.recordCompletedReview(record, { kind: "extra", items: [first], results: [first] }, 100), false);
  assert.equal(srs.recordCompletedReview(record, { kind: "review", items: [], results: [] }, 100), false);
  assert.equal(srs.recordCompletedReview(record, { kind: "review", items: [first, second], results: [first, first] }, 100), false);
  assert.equal(srs.recordCompletedReview(record, { kind: "review", items: [first, second], results: [first, second] }, 120), true);
  assert.equal(srs.recordCompletedReview(record, { kind: "review", items: [first], results: [first] }, 140), false);
  const reopened = srs.normaliseSrs(JSON.parse(JSON.stringify(record)));
  assert.equal(reopened.firstReviewCompletedAt, 120);
  assert.equal(award(reopened, "kanji-first-review-session").unlocked, true);
  const firstRead = ledger.record(null, evaluate(reopened), {
    now: 160, available: ["kanji"], estimate: () => ledger.estimates({ kanjiReviewCompletedAt: reopened.firstReviewCompletedAt })
  });
  assert.deepEqual(firstRead.record.earned["kanji-first-review-session"], { at: 120, estimated: true, basis: "kanji-review-completed" });
}

{
  const record = srs.emptySrs();
  mark(record, characters.slice(0, 75), 5);
  const first = ledger.record(null, evaluate(record), { now: 200, available: ["kanji"] });
  assert.ok(first.added.includes("kanji-first-seventy-five"));
  mark(record, characters, 4);
  const reopened = JSON.parse(JSON.stringify(first.record));
  const afterLapse = ledger.record(reopened, evaluate(srs.normaliseSrs(record)), { now: 300, available: ["kanji"] });
  assert.deepEqual(afterLapse.added, []);
  assert.deepEqual(afterLapse.record.earned["kanji-first-seventy-five"], first.record.earned["kanji-first-seventy-five"]);
}
console.log("Kanji milestone tests passed.");

"use strict";

const assert = require("node:assert/strict");
const achievements = require("../src/shared/achievements");
const grammar = require("../src/shared/n5-grammar-data");
const practice = require("../src/shared/grammar-practice-engine");
const lessons = require("../src/shared/grammar-lessons-engine");
const { LESSONS, UNITS } = require("../src/shared/grammar-lessons-data");
const exams = require("../src/shared/grammar-exam-engine");
const examData = require("../src/shared/grammar-exam-data");
const { measure } = require("../src/shared/grammar-milestone-progress");
const ledger = require("../src/shared/milestone-ledger");

const dayOne = "2026-10-01";
const dayTwo = "2026-10-02";
const firstLesson = LESSONS[0];
const score = (correct, total) => ({ correct, total, missedQuestionIds: [], missedPointIds: [] });
const award = (suffix, facts) => achievements.evaluateAchievements({ grammar: facts })
  .find((row) => row.id === `grammar-${suffix}`);

assert.equal(firstLesson.id, "wa-topic");
assert.equal(LESSONS.length, 115);
assert.equal(UNITS.length, 18);
const pointIds = grammar.POINTS.map((point) => point.id);
assert.equal(pointIds.length, 149);
assert.equal(new Set(pointIds).size, pointIds.length);
assert.ok(measure().units.every((unit) => unit.target === 1 && unit.current === 0));
assert.equal(award("first-lesson-passed", {}).unlocked, false);

let lessonProgress = lessons.recordPractice(null, firstLesson.id, score(10, 10), { now: 10 });
lessonProgress = lessons.recordAttempt(lessonProgress, firstLesson.id, score(3, 3), { kind: "missed", now: 11 });
assert.equal(award("first-lesson-passed", measure({ lessonProgress })).unlocked, false);
assert.equal(measure({ lessonProgress }).everyLesson.current, 0);
lessonProgress = lessons.recordAttempt(lessonProgress, firstLesson.id, score(7, 10), { now: 12 });
assert.equal(award("first-lesson-passed", measure({ lessonProgress })).unlocked, false);
lessonProgress = lessons.recordAttempt(lessonProgress, firstLesson.id, score(8, 10), { now: 13 });
assert.equal(award("first-lesson-passed", measure({ lessonProgress })).unlocked, true);
lessonProgress = lessons.recordAttempt(lessonProgress, firstLesson.id, score(5, 10), { now: 14 });
assert.equal(measure({ lessonProgress }).firstLesson.completedAt, 13);

for (const [index, unit] of UNITS.entries()) {
  const suffix = `unit-${index + 1}-passed`;
  lessonProgress = lessons.recordUnitTest(lessonProgress, unit.id, score(29, 50), { now: 20 + index });
  assert.equal(award(suffix, measure({ lessonProgress })).unlocked, false, unit.id);
  lessonProgress = lessons.recordUnitTest(lessonProgress, unit.id, score(30, 50), { now: 40 + index });
  assert.equal(award(suffix, measure({ lessonProgress })).unlocked, true, unit.id);
}
for (const lesson of LESSONS.slice(1, -1)) {
  lessonProgress = lessons.recordAttempt(lessonProgress, lesson.id, score(8, 10), { now: 60 });
}
lessonProgress = lessons.recordAttempt(lessonProgress, "unknown-lesson", score(10, 10), { now: 61 });
lessonProgress = lessons.recordPractice(lessonProgress, LESSONS.at(-1).id, score(10, 10), { now: 62 });
assert.deepEqual(measure({ lessonProgress }).everyLesson, { current: 114, target: 115, completedAt: 0 });
lessonProgress = lessons.recordAttempt(lessonProgress, LESSONS.at(-1).id, score(8, 10), { now: 63 });
assert.equal(award("all-lessons-completed", measure({ lessonProgress })).unlocked, true);
assert.equal(measure({ lessonProgress }).everyLesson.completedAt, 63);

const secure = { shown: 6, correct: 8, incorrect: 2, firstPassCorrect: 5, correctDays: [dayOne, dayTwo] };
for (const change of [
  { shown: 5 }, { firstPassCorrect: 4 }, { shown: 7 }, { correct: 7 },
  { correctDays: [dayOne, dayOne] }, { confidence: "solid", shown: 0 }
]) {
  assert.equal(practice.masteryCounts({ [pointIds[0]]: { ...secure, ...change } }).secure, 0);
}
const secureFacts = (count) => {
  const progress = Object.fromEntries(pointIds.slice(0, count).map((id) => [id, secure]));
  progress["not-a-course-point"] = secure;
  progress.notebook = { ...secure, markedSolid: true };
  return { secure: practice.masteryCounts(progress).secure, total: pointIds.length };
};
for (const [suffix, count] of [
  ["one-secure", 1], ["ten-secure", 10], ["twenty-five-secure", 25],
  ["fifty-secure", 50], ["hundred-secure", 100], ["foundation-secure", 149]
]) {
  assert.equal(award(suffix, secureFacts(count - 1)).unlocked, false);
  assert.equal(award(suffix, secureFacts(count)).unlocked, true);
}

const [paperOne, paperTwo, paperThree] = exams.loadExams(examData).papers.map(({ id }) => id);
assert.equal(exams.passMark(17), 12);
let examProgress = exams.recordAttempt(null, paperOne, score(11, 17), { now: 70 });
assert.equal(measure({ examProgress }).fixedPapers.current, 0);
examProgress = exams.recordAttempt(examProgress, paperOne, score(12, 17), { now: 71 });
for (const at of [72, 73, 74]) {
  examProgress = exams.recordAttempt(examProgress, paperOne, score(17, 17), { now: at });
}
examProgress = exams.recordAttempt(examProgress, exams.RANDOM_ID, score(17, 17), { now: 75 });
examProgress.papers[exams.RANDOM_ID].passed = true; // A restored score cannot make random a fixed paper.
examProgress = exams.recordAttempt(examProgress, "unknown-paper", score(17, 17), { now: 76 });
assert.equal(measure({ examProgress }).fixedPapers.current, 1);
examProgress = exams.recordAttempt(examProgress, paperTwo, score(12, 17), { now: 77 });
assert.equal(award("three-fixed-papers", measure({ examProgress })).unlocked, false);
examProgress = exams.recordAttempt(examProgress, paperThree, score(12, 17), { now: 78 });
const facts = measure({ lessonProgress, examProgress });
assert.equal(award("three-fixed-papers", facts).unlocked, true);
assert.deepEqual(facts.fixedPapers, { current: 3, target: 3, completedAt: 78 });
assert.deepEqual(ledger.estimates({ grammar: facts })["grammar-first-lesson-passed"], { at: 13, basis: "grammar-pass-dates" });
assert.equal(ledger.estimates({ grammar: facts })["grammar-unit-18-passed"].at, 57);
assert.equal(ledger.estimates({ grammar: facts })["grammar-all-lessons-completed"].at, 63);
assert.equal(ledger.estimates({ grammar: facts })["grammar-three-fixed-papers"].at, 78);
examProgress.papers[paperOne].firstPassedAt = 0;
assert.deepEqual(measure({ examProgress }).fixedPapers, { current: 3, target: 3, completedAt: 0 });

// Profile's next step: the next open lesson, then each unit's test.
{
  const progress = require("../src/shared/grammar-milestone-progress");
  const data = require("../src/shared/grammar-lessons-data");
  const fresh = progress.nextStep(null);
  assert.equal(fresh.type, "lesson");
  assert.equal(fresh.lesson.number, 1);
  assert.equal(fresh.unit.number, 1);
  assert.equal(fresh.total, data.LESSONS.length);
  const lessons = Object.fromEntries(data.LESSONS.slice(0, 3).map(({ id }) => [id, { completed: true, firstCompletedAt: 1 }]));
  const later = progress.nextStep({ lessons });
  assert.deepEqual([later.type, later.lesson.number, later.done], ["lesson", 4, 3]);
  const unitOne = data.LESSONS.filter((lesson) => lesson.unit === data.UNITS[0].id);
  const unitDone = progress.nextStep({ lessons: Object.fromEntries(unitOne.map(({ id }) => [id, { completed: true, firstCompletedAt: 1 }])) });
  assert.deepEqual([unitDone.type, unitDone.unit.number], ["test", 1], "a finished unit suggests its test before the next unit");
}

console.log("Grammar milestone tests passed.");
